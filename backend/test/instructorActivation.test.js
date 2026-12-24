const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");
const { test } = require("node:test");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";

const APPLICATION_ID = "app-1";
const INSTRUCTOR_ID = "user-1";

const database = {
  application: null,
  user: null,
  issuedLinks: [], // nonces recorded via INSTRUCTOR_ACTIVATION_LINK_ISSUED audits
  activatedAudit: false,
  emailSent: true,
  auditLog: [],
};

function resetDatabase() {
  database.application = {
    id: APPLICATION_ID,
    name: "Test Instructor",
    email: "instructor@example.com",
    status: "PAYMENT_VERIFIED",
    createdInstructorId: INSTRUCTOR_ID,
    createdInstructor: {
      id: INSTRUCTOR_ID,
      name: "Test Instructor",
      email: "instructor@example.com",
      isActive: false,
      roles: [{ role: "INSTRUCTOR" }],
    },
  };
  database.user = {
    id: INSTRUCTOR_ID,
    name: "Test Instructor",
    email: "instructor@example.com",
    isActive: false,
    roles: [{ role: "INSTRUCTOR" }],
  };
  database.issuedLinks = [];
  database.activatedAudit = false;
  database.emailSent = true;
  database.auditLog = [];
}

const auditLogCreate = async ({ data }) => {
  database.auditLog.push(data);
  if (data.action === "INSTRUCTOR_ACTIVATION_LINK_ISSUED") {
    database.issuedLinks.push(data.after?.nonce);
  }
  if (data.action === "INSTRUCTOR_ACCOUNT_ACTIVATED") {
    database.activatedAudit = true;
  }
  return data;
};

const txMock = {
  user: {
    update: async ({ data }) => {
      database.user.isActive = data.isActive;
      return database.user;
    },
  },
  auditLog: { create: auditLogCreate },
};

const prismaMock = {
  user: {
    findUnique: async () => database.user,
    update: txMock.user.update,
  },
  instructorApplication: {
    findUnique: async () => database.application,
    update: async ({ data }) => ({ ...database.application, ...data }),
  },
  auditLog: {
    create: auditLogCreate,
    findFirst: async ({ where }) => {
      if (where.action === "INSTRUCTOR_ACTIVATION_LINK_ISSUED") {
        const nonce = database.issuedLinks.at(-1);
        return nonce ? { after: { nonce } } : null;
      }
      if (where.action === "INSTRUCTOR_ACCOUNT_ACTIVATED") {
        return database.activatedAudit ? { id: "audit-activated" } : null;
      }
      return null;
    },
  },
  userRoleAssignment: {
    findMany: async () => [{ userId: "admin-1" }],
    upsert: async () => ({}),
  },
  notification: { create: async () => ({ id: "notif-1" }) },
  $transaction: async (callback) => callback(txMock),
};

const emailServiceMock = {
  sendTemplateEmail: async () => ({ success: true, delivery: { id: "d-1" } }),
  sendTriggeredTemplateEmail: async () =>
    database.emailSent
      ? { sent: true, delivery: { id: "d-1" } }
      : { sent: false, message: "Email provider unavailable" },
};

const originalLoad = Module._load;
const backendRoot = path.resolve(__dirname, "..");

Module._load = function loadWithMocks(request, parent, isMain) {
  if (
    request === "../prisma" &&
    parent?.filename &&
    parent.filename.startsWith(backendRoot)
  ) {
    return prismaMock;
  }
  if (
    request === "../services/emailService" &&
    parent?.filename &&
    parent.filename.startsWith(backendRoot)
  ) {
    return emailServiceMock;
  }
  return originalLoad.call(this, request, parent, isMain);
};

const { activateInstructorAccount } = require("../controllers/authController");
const instructorApplication = require("../controllers/instructorApplicationController");

function response() {
  return {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

const reqFor = (body = {}, params = {}) => ({
  body,
  params,
  user: { userId: "admin-1" },
  ip: "127.0.0.1",
});

const activationToken = (nonce, userId = INSTRUCTOR_ID, applicationId = APPLICATION_ID) =>
  jwt.sign(
    { purpose: "instructor_activation", userId, applicationId, nonce },
    process.env.JWT_SECRET,
    { expiresIn: "72h" }
  );

test("old activation token is rejected after a new link is issued", async () => {
  resetDatabase();
  database.issuedLinks.push("nonce-old"); // previously emailed link
  database.emailSent = true;

  const resendRes = response();
  await instructorApplication.resendActivation(
    reqFor({}, { id: APPLICATION_ID }),
    resendRes
  );
  assert.equal(resendRes.statusCode, 200);

  const newNonce = database.issuedLinks.at(-1);
  assert.notEqual(newNonce, "nonce-old");

  const oldRes = response();
  await activateInstructorAccount(
    reqFor({ token: activationToken("nonce-old"), password: "NewPass123!" }),
    oldRes
  );
  assert.equal(oldRes.statusCode, 400);
  assert.match(oldRes.body.message, /superseded/i);
  assert.equal(database.user.isActive, false);

  const newRes = response();
  await activateInstructorAccount(
    reqFor({ token: activationToken(newNonce), password: "NewPass123!" }),
    newRes
  );
  assert.equal(newRes.statusCode, 200);
  assert.equal(database.user.isActive, true);
});

test("activation token cannot reactivate a deactivated instructor", async () => {
  resetDatabase();
  database.issuedLinks.push("nonce-current");
  database.activatedAudit = true; // account was activated, then deactivated by admin

  const res = response();
  await activateInstructorAccount(
    reqFor({ token: activationToken("nonce-current"), password: "NewPass123!" }),
    res
  );

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /already been activated/i);
  assert.equal(database.user.isActive, false);
});

test("resend activation is rejected for unpaid applications", async () => {
  resetDatabase();
  database.application.status = "PAYMENT_PENDING";
  database.application.createdInstructor.isActive = false;

  const res = response();
  await instructorApplication.resendActivation(
    reqFor({}, { id: APPLICATION_ID }),
    res
  );

  assert.equal(res.statusCode, 409);
  assert.equal(database.issuedLinks.length, 0);
});

test("resend activation is rejected for already-active instructor accounts", async () => {
  resetDatabase();
  database.application.createdInstructor.isActive = true;
  database.user.isActive = true;

  const res = response();
  await instructorApplication.resendActivation(
    reqFor({}, { id: APPLICATION_ID }),
    res
  );

  assert.equal(res.statusCode, 409);
  assert.equal(database.issuedLinks.length, 0);
});

test("failed activation email leaves the current link valid", async () => {
  resetDatabase();
  database.issuedLinks.push("nonce-current");
  database.emailSent = false; // provider/template failure

  const resendRes = response();
  await instructorApplication.resendActivation(
    reqFor({}, { id: APPLICATION_ID }),
    resendRes
  );

  assert.equal(resendRes.statusCode, 503);
  // No new nonce was recorded, so the previously issued link is still latest.
  assert.deepEqual(database.issuedLinks, ["nonce-current"]);

  const activateRes = response();
  await activateInstructorAccount(
    reqFor({ token: activationToken("nonce-current"), password: "NewPass123!" }),
    activateRes
  );
  assert.equal(activateRes.statusCode, 200);
  assert.equal(database.user.isActive, true);
});
