const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const database = {
  tickets: new Map(),
  replies: [],
  notifications: [],
  audits: [],
};

let emailResult = { sent: true, delivery: { id: "del-1" } };
let emailCalls = [];

const prismaMock = {
  $transaction: async (callback) => callback(prismaMock),
  auditLog: {
    create: async ({ data }) => {
      database.audits.push(data);
      return { id: `audit-${database.audits.length}`, ...data };
    },
  },
  supportTicket: {
    findUnique: async ({ where }) => database.tickets.get(where.id) || null,
    findFirst: async ({ where }) =>
      [...database.tickets.values()].find(
        (ticket) => ticket.id === where.id && ticket.requesterId === where.requesterId
      ) || null,
    findMany: async ({ where } = {}) =>
      [...database.tickets.values()].filter(
        (ticket) => !where?.requesterId || ticket.requesterId === where.requesterId
      ),
    update: async ({ where, data }) => {
      const ticket = database.tickets.get(where.id);
      Object.assign(ticket, data);
      return ticket;
    },
    create: async ({ data }) => {
      const ticket = { id: `ticket-${database.tickets.size + 1}`, replies: [], statusHistory: [], ...data };
      database.tickets.set(ticket.id, ticket);
      return ticket;
    },
  },
  supportReply: {
    create: async ({ data }) => {
      const reply = { id: `reply-${database.replies.length + 1}`, createdAt: new Date(), ...data };
      database.replies.push(reply);
      return reply;
    },
    findUnique: async ({ where }) =>
      database.replies.find((reply) => reply.id === where.id) || null,
    update: async ({ where, data }) => {
      const reply = database.replies.find((item) => item.id === where.id);
      Object.assign(reply, data);
      return reply;
    },
  },
  supportTicketStatusHistory: {
    create: async ({ data }) => ({ id: "sh-1", ...data }),
  },
  notification: {
    create: async ({ data }) => {
      const recipients = data.recipients?.create
        ? [data.recipients.create]
        : data.recipients?.createMany?.data || [];
      database.notifications.push({ id: `notif-${database.notifications.length + 1}`, ...data, _recipients: recipients });
      return { id: "notif-x" };
    },
  },
  user: {
    findFirst: async () => null,
  },
};

const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "../prisma" && parent?.filename.includes(`${require("node:path").sep}backend${require("node:path").sep}`)) {
    return prismaMock;
  }
  if (request === "../services/emailService") {
    return {
      sendTemplateEmail: async () => ({ sent: true }),
      sendTriggeredTemplateEmail: async (args) => {
        emailCalls.push(args);
        return emailResult;
      },
    };
  }
  return originalLoad.apply(this, arguments);
};

const communicationsController = require("../controllers/communicationsController");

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
  database.tickets.clear();
  database.replies.length = 0;
  database.notifications.length = 0;
  database.audits.length = 0;
  emailCalls = [];
  emailResult = { sent: true, delivery: { id: "del-1" } };
}

const adminReq = { user: { userId: "admin-1" }, ip: "127.0.0.1", body: {} };

test("visitor enquiry reply emails the visitor's submitted address and records status", async () => {
  reset();
  database.tickets.set("t-visitor", {
    id: "t-visitor",
    ticketNumber: "NX-1",
    requesterId: null,
    visitorName: "Asha Rao",
    visitorEmail: "asha@example.com",
    subject: "Website enquiry",
    description: "...",
    status: "OPEN",
    replies: [],
  });

  const res = response();
  await communicationsController.updateSupportTicket(
    { ...adminReq, params: { id: "t-visitor" }, body: { reply: "Thanks for reaching out!" } },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(database.replies.length, 1);
  assert.equal(emailCalls.length, 1);
  assert.equal(emailCalls[0].trigger, "SUPPORT_TICKET_REPLY");
  assert.equal(emailCalls[0].recipientEmail, "asha@example.com");
  assert.equal(emailCalls[0].variables.ticketNumber, "NX-1");
  assert.equal(database.replies[0].emailStatus, "SENT");
  assert.equal(database.notifications.length, 0);
});

test("authenticated ticket reply notifies owner in-app and emails registered address", async () => {
  reset();
  database.tickets.set("t-user", {
    id: "t-user",
    ticketNumber: "NX-2",
    requesterId: "user-9",
    organisationId: "org-1",
    visitorEmail: null,
    requester: { id: "user-9", name: "Ravi Kumar", email: "ravi@example.com" },
    subject: "Cannot upload certificate",
    status: "OPEN",
    replies: [],
  });

  const res = response();
  await communicationsController.replyToSupportTicket(
    { ...adminReq, params: { id: "t-user" }, body: { message: "We are looking into it." } },
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(emailCalls[0].recipientEmail, "ravi@example.com");
  assert.equal(database.replies[0].emailStatus, "SENT");
  assert.equal(database.notifications.length, 1);
  assert.equal(database.notifications[0]._recipients[0].userId, "user-9");
  assert.match(database.notifications[0].title, /NX-2/);
});

test("email failure retains the reply and records FAILED status", async () => {
  reset();
  emailResult = { sent: false, error: "Resend API key or sender email is not configured" };
  database.tickets.set("t-fail", {
    id: "t-fail",
    ticketNumber: "NX-3",
    requesterId: null,
    visitorEmail: "visitor@example.com",
    subject: "Question",
    status: "OPEN",
    replies: [],
  });

  const res = response();
  await communicationsController.updateSupportTicket(
    { ...adminReq, params: { id: "t-fail" }, body: { reply: "Following up." } },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(database.replies.length, 1);
  assert.equal(database.replies[0].emailStatus, "FAILED");
  assert.match(database.replies[0].emailError, /not configured/);
  assert.equal(res.body.emailDelivery.emailStatus, "FAILED");
});

test("users only access their own tickets and replies", async () => {
  reset();
  database.tickets.set("t-mine", {
    id: "t-mine", ticketNumber: "NX-4", requesterId: "user-9", subject: "Mine", status: "OPEN", replies: [],
  });
  database.tickets.set("t-other", {
    id: "t-other", ticketNumber: "NX-5", requesterId: "user-8", subject: "Theirs", status: "OPEN", replies: [],
  });

  const listRes = response();
  await communicationsController.listOwnSupportTickets({ user: { userId: "user-9" } }, listRes);
  assert.equal(listRes.body.tickets.length, 1);
  assert.equal(listRes.body.tickets[0].id, "t-mine");

  const ownRes = response();
  await communicationsController.getOwnSupportTicket(
    { user: { userId: "user-9" }, params: { id: "t-mine" } },
    ownRes
  );
  assert.equal(ownRes.statusCode, 200);

  const otherRes = response();
  await communicationsController.getOwnSupportTicket(
    { user: { userId: "user-9" }, params: { id: "t-other" } },
    otherRes
  );
  assert.equal(otherRes.statusCode, 404);
});
