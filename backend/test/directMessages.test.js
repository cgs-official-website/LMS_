const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");

const database = {
  recipients: [],
  notifications: [],
  replies: [],
  adminNotifications: [],
};

const directNotification = {
  id: "notif-1",
  createdById: "admin-1",
  targetType: "USER",
  category: "SUPPORT",
  title: "Hello learner",
  message: "Please confirm your enrolment.",
  createdAt: new Date("2026-01-01"),
  createdBy: { id: "admin-1", name: "Admin" },
  replies: [],
};

const prismaMock = {
  notificationRecipient: {
    findMany: async ({ where }) =>
      database.recipients
        .filter((entry) => entry.userId === where.userId)
        .map((entry) => ({
          ...entry,
          notification: database.notifications.find((item) => item.id === entry.notificationId) || null,
        })),
    findUnique: async ({ where }) => {
      const key = where.notificationId_userId;
      return database.recipients.find(
        (entry) => entry.notificationId === key.notificationId && entry.userId === key.userId
      ) || null;
    },
    updateMany: async ({ where, data }) => {
      let count = 0;
      for (const entry of database.recipients) {
        if (entry.notificationId === where.notificationId && entry.readAt !== null) {
          entry.readAt = data.readAt;
          count += 1;
        }
      }
      return { count };
    },
  },
  notification: {
    findUnique: async ({ where }) =>
      database.notifications.find((item) => item.id === where.id) || null,
    findMany: async ({ where }) => {
      if (where?.OR) {
        return database.notifications.filter((item) =>
          item.recipients?.some((recipient) => recipient.userId === where.OR[0].recipients.some.userId) ||
          item.createdById === where.OR[1].createdById
        );
      }
      return database.notifications;
    },
    create: async ({ data }) => {
      const created = { id: `notif-${database.notifications.length + database.adminNotifications.length + 1}`, ...data };
      database.adminNotifications.push(created);
      return created;
    },
  },
  notificationReply: {
    create: async ({ data }) => {
      const reply = { id: `reply-${database.replies.length + 1}`, createdAt: new Date(), ...data };
      database.replies.push(reply);
      return reply;
    },
  },
  userRoleAssignment: {
    findUnique: async ({ where }) => {
      const key = where.userId_role;
      return key.userId === "admin-1" && key.role === "SUPER_ADMIN" ? { id: "ura-1" } : null;
    },
    findMany: async () => [{ userId: "admin-1" }],
  },
  user: {
    findUnique: async ({ where, select }) => {
      if (where.id === "admin-1") return { id: "admin-1", name: "Admin One", email: "admin@nexora.test" };
      if (where.id === "learner-1") return { id: "learner-1", name: "Learner One", email: "learner@example.com" };
      if (where.email) return null;
      return null;
    },
  },
  auditLog: { create: async () => ({ id: "audit-1" }) },
  $transaction: async (callback) => callback(prismaMock),
};

const originalLoad = Module._load;
const backendRoot = path.resolve(__dirname, "..");
Module._load = function (request, parent, isMain) {
  if (request === "../prisma" && parent?.filename?.startsWith(backendRoot)) return prismaMock;
  return originalLoad.call(this, request, parent, isMain);
};

const {
  listMyNotifications,
  replyToNotification,
  getUserCommunication,
} = require("../controllers/communicationsController");

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
}

function reset() {
  database.recipients = [
    { id: "rec-1", notificationId: "notif-1", userId: "learner-1", readAt: null },
    { id: "rec-2", notificationId: "notif-1", userId: "other-1", readAt: new Date() },
  ];
  database.notifications = [
    { ...directNotification, recipients: [{ userId: "learner-1" }, { userId: "other-1" }] },
    {
      id: "notif-2",
      createdById: "admin-1",
      targetType: "ROLE",
      targetRole: "LEARNER",
      category: "PLATFORM",
      title: "Broadcast",
      message: "Hello everyone",
      createdAt: new Date("2026-01-02"),
      replies: [],
    },
  ];
  database.replies = [];
  database.adminNotifications = [];
}

test("inbox returns only the authenticated user's notifications with unread count", async () => {
  reset();
  const res = response();
  await listMyNotifications({ user: { userId: "learner-1" } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.notifications.length, 1);
  assert.equal(res.body.notifications[0].id, "notif-1");
  assert.equal(res.body.notifications[0].isRead, false);
  assert.equal(res.body.unreadCount, 1);
});

test("inbox is empty for a user with no recipient rows", async () => {
  reset();
  const res = response();
  await listMyNotifications({ user: { userId: "stranger" } }, res);
  assert.equal(res.body.notifications.length, 0);
  assert.equal(res.body.unreadCount, 0);
});

test("learner reply on a direct message alerts super admins", async () => {
  reset();
  const res = response();
  await replyToNotification(
    { params: { id: "notif-1" }, body: { message: "Yes, confirmed." }, user: { userId: "learner-1" }, ip: "127.0.0.1" },
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(database.replies.length, 1);
  assert.equal(database.replies[0].senderId, "learner-1");
  assert.equal(database.adminNotifications.length, 1);
  assert.equal(database.adminNotifications[0].title, "New reply from a user");
  assert.equal(database.adminNotifications[0].targetType, "ROLE");
  assert.equal(database.adminNotifications[0].targetRole, "SUPER_ADMIN");
});

test("admin reply resets recipient read markers so the thread shows unread", async () => {
  reset();
  database.recipients[0].readAt = new Date(); // learner already read it
  const res = response();
  await replyToNotification(
    { params: { id: "notif-1" }, body: { message: "Thanks, all set." }, user: { userId: "admin-1" }, ip: "127.0.0.1" },
    res
  );

  assert.equal(res.statusCode, 201);
  const learnerRecipient = database.recipients.find((entry) => entry.userId === "learner-1");
  assert.equal(learnerRecipient.readAt, null);
  // Admin replies do not spawn extra admin notifications.
  assert.equal(database.adminNotifications.length, 0);
});

test("non-participant cannot reply to someone else's direct message", async () => {
  reset();
  const res = response();
  await replyToNotification(
    { params: { id: "notif-1" }, body: { message: "let me in" }, user: { userId: "stranger" }, ip: "127.0.0.1" },
    res
  );
  assert.equal(res.statusCode, 403);
});

test("super admin can view a user's communication history", async () => {
  reset();
  const res = response();
  await getUserCommunication({ params: { id: "learner-1" } }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.email, "learner@example.com");
  assert.equal(res.body.notifications.length, 1);
  assert.equal(res.body.notifications[0].id, "notif-1");
});
