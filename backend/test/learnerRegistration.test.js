const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");

const database = {
  users: new Map(),
  notifications: [],
  nextId: 1,
};

const prismaMock = {
  user: {
    findUnique: async ({ where }) => database.users.get(where.email) || null,
    create: async ({ data }) => {
      const user = {
        id: `user-${database.nextId++}`,
        isActive: true,
        ...data,
        roles: (data.roles?.create || []).map((role) => ({ role: role.role })),
      };
      database.users.set(user.email, user);
      return user;
    },
  },
  userRoleAssignment: {
    findMany: async () => [{ userId: "admin-1" }],
  },
  notification: {
    create: async ({ data }) => {
      database.notifications.push({ id: `notif-${database.notifications.length + 1}`, ...data });
      return { id: "notif-x" };
    },
  },
};

const emailCalls = [];
const originalLoad = Module._load;
const backendRoot = path.resolve(__dirname, "..");
Module._load = function (request, parent, isMain) {
  if (request === "../prisma" && parent?.filename?.startsWith(backendRoot)) return prismaMock;
  if (request === "../services/emailService") {
    return {
      sendTemplateEmail: async () => ({ sent: true }),
      sendTriggeredTemplateEmail: async (args) => {
        emailCalls.push(args);
        return { sent: true };
      },
    };
  }
  return originalLoad.apply(this, arguments);
};

const { register } = require("../controllers/authController");

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
}

test("learner registration assigns LEARNER role and notifies super admins once", async () => {
  database.users.clear();
  database.notifications.length = 0;
  emailCalls.length = 0;

  const res = response();
  await register({
    body: { name: "New Learner", email: "Learner@Example.com", password: "password123" },
    ip: "127.0.0.1",
  }, res);

  assert.equal(res.statusCode, 201);
  const user = database.users.get("learner@example.com");
  assert.ok(user);
  assert.deepEqual(user.roles.map((role) => role.role), ["LEARNER"]);

  assert.equal(database.notifications.length, 1);
  const notification = database.notifications[0];
  assert.equal(notification.title, "New Learner Registered");
  assert.match(notification.message, /New Learner/);
  assert.match(notification.message, /learner@example\.com/);
  assert.equal(notification.category, "LEARNER");

  // Welcome email still sent; no approval step involved.
  assert.ok(emailCalls.some((call) => call.trigger === "LEARNER_WELCOME"));
});
