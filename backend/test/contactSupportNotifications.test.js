const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const database = {
  tickets: [],
  notifications: [],
  audits: [],
  users: new Map(),
};

let roleAssignments = [
  { userId: "admin-1" },
  { userId: "admin-2" },
];

const prismaMock = {
  $transaction: async (callback) => callback(prismaMock),
  userRoleAssignment: {
    findMany: async () => roleAssignments,
  },
  user: {
    findUnique: async ({ where }) => database.users.get(where.id) || null,
    findFirst: async ({ where }) =>
      [...database.users.values()].find((user) => user.id === where.id) || null,
  },
  supportTicket: {
    create: async ({ data, include }) => {
      const ticket = {
        id: `ticket-${database.tickets.length + 1}`,
        createdAt: new Date(),
        replies: [],
        statusHistory: [],
        ...data,
        organisation: data.organisationId
          ? { id: data.organisationId, name: "Org" }
          : null,
      };
      delete ticket.statusHistory;
      database.tickets.push(ticket);
      return ticket;
    },
    findMany: async () => database.tickets,
  },
  supportTicketStatusHistory: {
    create: async ({ data }) => ({ id: "sh-1", ...data }),
  },
  auditLog: {
    create: async ({ data }) => {
      database.audits.push(data);
      return { id: `audit-${database.audits.length}`, ...data };
    },
    findMany: async () => [],
  },
  notification: {
    create: async ({ data }) => {
      const notification = {
        id: `notif-${database.notifications.length + 1}`,
        createdAt: new Date(),
        recipients: (data.recipients?.createMany?.data || []).map((r) => ({
          ...r,
          readAt: null,
        })),
        ...data,
      };
      delete notification.recipients;
      database.notifications.push({ ...notification, _recipients: data.recipients?.createMany?.data || [] });
      return notification;
    },
    findMany: async () =>
      database.notifications.map((n) => ({
        ...n,
        recipients: n._recipients,
      })),
  },
};

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "../prisma" && parent?.filename.includes(`${require("node:path").sep}backend${require("node:path").sep}`)) {
    return prismaMock;
  }
  if (request === "../services/emailService") {
    return { sendTemplateEmail: async () => ({ sent: true }), sendTriggeredTemplateEmail: async () => ({ sent: true }) };
  }
  return originalLoad.apply(this, arguments);
};

const contactController = require("../controllers/contactController");
const communicationsController = require("../controllers/communicationsController");
const authorizeRoles = require("../middleware/roleMiddleware");

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

function reset() {
  database.tickets.length = 0;
  database.notifications.length = 0;
  database.audits.length = 0;
  database.users.clear();
  roleAssignments = [
    { userId: "admin-1" },
    { userId: "admin-2" },
  ];
}

test("contact submission persists enquiry and notifies super admins once", async () => {
  reset();
  const res = response();
  await contactController.submitContactEnquiry(
    {
      body: {
        name: "Asha Rao",
        email: "asha@example.com",
        interest: "Institution or school",
        message: "We want a pilot for 200 learners.",
      },
      ip: "127.0.0.1",
    },
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(database.tickets.length, 1);
  const ticket = database.tickets[0];
  assert.equal(ticket.category, "OTHER");
  assert.match(ticket.description, /asha@example\.com/);
  assert.match(ticket.description, /200 learners/);

  assert.equal(database.notifications.length, 1);
  const notification = database.notifications[0];
  assert.match(notification.title, /enquiry/i);
  assert.match(notification.message, /Asha Rao/);
  assert.match(notification.message, /asha@example\.com/);
  assert.match(notification.message, /200 learners/);
  assert.deepEqual(notification._recipients.map((r) => r.userId).sort(), ["admin-1", "admin-2"]);
});

test("support request creation notifies super admins with ticket details", async () => {
  reset();
  database.users.set("user-9", { id: "user-9", name: "Ravi Kumar", email: "ravi@example.com" });

  const res = response();
  await communicationsController.submitOwnSupportTicket(
    {
      user: { userId: "user-9" },
      body: {
        subject: "Cannot upload certificate",
        description: "The PDF upload fails on my dashboard.",
        category: "TECHNICAL",
        priority: "HIGH",
        requesterId: "spoofed-user",
        organisationId: "spoofed-org",
      },
      ip: "127.0.0.1",
    },
    res
  );

  assert.equal(res.statusCode, 201);
  const ticket = database.tickets[0];
  assert.equal(ticket.requesterId, "user-9");
  assert.equal(ticket.organisationId, null);

  assert.equal(database.notifications.length, 1);
  const notification = database.notifications[0];
  assert.match(notification.title, /support request/i);
  assert.ok(notification.message.includes(ticket.ticketNumber));
  assert.match(notification.message, /Ravi Kumar/);
  assert.match(notification.message, /TECHNICAL \/ HIGH/);
  assert.match(notification.message, /PDF upload/);
});

test("notifications persist and remain fetchable", async () => {
  reset();
  const res = response();
  await contactController.submitContactEnquiry(
    {
      body: { name: "Meera", email: "meera@example.com", message: "Hello there" },
      ip: "127.0.0.1",
    },
    res
  );

  const fetched = await prismaMock.notification.findMany({});
  assert.equal(fetched.length, 1);
  assert.match(fetched[0].message, /meera@example\.com/);
});

test("a single event creates exactly one notification for all admins", async () => {
  reset();
  roleAssignments = [
    { userId: "admin-1" },
    { userId: "admin-2" },
    { userId: "admin-1" },
  ];
  const res = response();
  await contactController.submitContactEnquiry(
    {
      body: { name: "Test", email: "t@example.com", message: "Ping" },
      ip: "127.0.0.1",
    },
    res
  );

  assert.equal(database.notifications.length, 1);
  assert.deepEqual(database.notifications[0]._recipients.map((r) => r.userId).sort(), ["admin-1", "admin-2"]);
});

test("super admin role check rejects non-admin users", async () => {
  reset();
  roleAssignments = [{ userId: "learner-1" }];
  const middleware = authorizeRoles("SUPER_ADMIN");
  const req = { user: { userId: "learner-1" } };
  const res = response();
  let called = false;
  await middleware(req, res, () => {
    called = true;
  });
  assert.equal(res.statusCode, 403);
  assert.equal(called, false);

  const anonymousRes = response();
  let anonCalled = false;
  await middleware({}, anonymousRes, () => {
    anonCalled = true;
  });
  assert.equal(anonymousRes.statusCode, 401);
  assert.equal(anonCalled, false);
});

test("contact submission validates required fields", async () => {
  reset();
  const res = response();
  await contactController.submitContactEnquiry({ body: { name: "", email: "bad", message: "" } }, res);
  assert.equal(res.statusCode, 400);
  assert.equal(database.tickets.length, 0);
  assert.equal(database.notifications.length, 0);
});
