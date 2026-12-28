const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = process.env.JWT_SECRET || "password-reset-test-secret";

const database = {
  users: [],
  auditLogs: [],
  emails: [],
};

const prismaMock = {
  user: {
    findUnique: async ({ where }) => {
      if (where.email) {
        return database.users.find((user) => user.email === where.email) || null;
      }
      return database.users.find((user) => user.id === where.id) || null;
    },
    update: async ({ where, data }) => {
      const user = database.users.find((item) => item.id === where.id);
      Object.assign(user, data);
      return user;
    },
  },
  auditLog: {
    create: async ({ data }) => {
      const row = {
        id: `audit-${database.auditLogs.length + 1}`,
        createdAt: new Date(1700000000000 + database.auditLogs.length * 1000),
        ...data,
      };
      database.auditLogs.push(row);
      return row;
    },
    findFirst: async ({ where, orderBy } = {}) => {
      let rows = database.auditLogs.filter((row) => {
        if (where.action && row.action !== where.action) return false;
        if (where.resourceType && row.resourceType !== where.resourceType) return false;
        if (where.resourceId && row.resourceId !== where.resourceId) return false;
        if (where.createdAt?.gt && !(row.createdAt > where.createdAt.gt)) return false;
        return true;
      });
      if (orderBy?.createdAt === "desc") {
        rows = rows.sort((a, b) => b.createdAt - a.createdAt);
      }
      return rows[0] || null;
    },
  },
  emailTemplate: {
    findFirst: async () => null,
  },
  emailDelivery: { create: async ({ data }) => data },
  $transaction: async (callback) => callback(prismaMock),
};

const emailServiceMock = {
  sendTriggeredTemplateEmail: async ({ trigger, recipientEmail, variables }) => {
    database.emails.push({ trigger, recipientEmail, variables });
    return { sent: true };
  },
  sendTemplateEmail: async () => ({ sent: true }),
};

const originalLoad = Module._load;
const backendRoot = path.resolve(__dirname, "..");
Module._load = function (request, parent, isMain) {
  if (request === "../prisma" && parent?.filename?.startsWith(backendRoot)) return prismaMock;
  if (request.endsWith("services/emailService") && parent?.filename?.startsWith(backendRoot)) return emailServiceMock;
  return originalLoad.call(this, request, parent, isMain);
};

const { forgotPassword, resetPassword } = require("../controllers/authController");

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
}

function reset() {
  database.users = [
    { id: "user-1", name: "Learner One", email: "learner@example.com", password: "old-hash", isActive: true },
    { id: "user-2", name: "Inactive User", email: "inactive@example.com", password: "x", isActive: false },
  ];
  database.auditLogs = [];
  database.emails = [];
}

test("forgot-password returns a generic response and emails an active user", async () => {
  reset();
  const res = response();
  await forgotPassword({ body: { email: "learner@example.com" }, ip: "127.0.0.1" }, res);
  assert.equal(res.statusCode, 200);
  assert.match(res.body.message, /If an account exists/);
  assert.equal(database.emails.length, 1);
  assert.equal(database.emails[0].trigger, "PASSWORD_RESET");
  assert.equal(database.emails[0].recipientEmail, "learner@example.com");
  assert.match(database.emails[0].variables.resetLink, /\/reset-password\?token=/);
  assert.equal(database.auditLogs.filter((row) => row.action === "PASSWORD_RESET_LINK_ISSUED").length, 1);
});

test("forgot-password does not reveal whether an email exists", async () => {
  reset();
  const known = response();
  const unknown = response();
  await forgotPassword({ body: { email: "learner@example.com" }, ip: "127.0.0.1" }, known);
  await forgotPassword({ body: { email: "nobody@example.com" }, ip: "127.0.0.1" }, unknown);
  assert.deepEqual(known.body, unknown.body);
  assert.equal(database.emails.length, 1);
});

test("forgot-password skips inactive accounts", async () => {
  reset();
  const res = response();
  await forgotPassword({ body: { email: "inactive@example.com" }, ip: "127.0.0.1" }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(database.emails.length, 0);
});

test("reset-password updates the password once and rejects reuse", async () => {
  reset();
  const req = { body: { email: "learner@example.com" }, ip: "127.0.0.1" };
  await forgotPassword(req, response());
  const token = new URLSearchParams(database.emails[0].variables.resetLink.split("?")[1]).get("token");

  const first = response();
  await resetPassword({ body: { token, password: "new-secure-password" }, ip: "127.0.0.1" }, first);
  assert.equal(first.statusCode, 200);
  assert.match(first.body.message, /Password updated/);
  assert.notEqual(database.users[0].password, "old-hash");
  assert.equal(database.emails.at(-1).trigger, "ACCOUNT_PASSWORD_CHANGED");

  const reuse = response();
  await resetPassword({ body: { token, password: "another-password" }, ip: "127.0.0.1" }, reuse);
  assert.equal(reuse.statusCode, 400);
});

test("reset-password rejects expired or foreign tokens", async () => {
  reset();
  const bad = jwt.sign({ purpose: "password_reset", userId: "user-1", nonce: "x" }, process.env.JWT_SECRET, { expiresIn: "-1s" });
  const res = response();
  await resetPassword({ body: { token: bad, password: "whatever-pass" }, ip: "127.0.0.1" }, res);
  assert.equal(res.statusCode, 400);
});

test("a newer reset request supersedes an older link", async () => {
  reset();
  await forgotPassword({ body: { email: "learner@example.com" }, ip: "127.0.0.1" }, response());
  const firstToken = new URLSearchParams(database.emails[0].variables.resetLink.split("?")[1]).get("token");
  await forgotPassword({ body: { email: "learner@example.com" }, ip: "127.0.0.1" }, response());

  const res = response();
  await resetPassword({ body: { token: firstToken, password: "whatever-pass" }, ip: "127.0.0.1" }, res);
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /superseded/);
});
