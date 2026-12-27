const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");

const database = {
  notifications: [],
  orgApplications: [],
  instructorApplications: [],
};

const prismaMock = {
  notification: {
    findUnique: async ({ where }) =>
      database.notifications.find((item) => item.id === where.id) || null,
  },
  organisationApplication: {
    findUnique: async ({ where }) =>
      database.orgApplications.find((app) =>
        app.applicationNumber === where.applicationNumber || app.id === where.id
      ) || null,
  },
  instructorApplication: {
    findFirst: async ({ where, orderBy } = {}) => {
      const matches = database.instructorApplications
        .filter((app) => app.email === where.email)
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return matches[0] || null;
    },
  },
};

const originalLoad = Module._load;
const backendRoot = path.resolve(__dirname, "..");
Module._load = function (request, parent, isMain) {
  if (request === "../prisma" && parent?.filename?.startsWith(backendRoot)) return prismaMock;
  if (request.endsWith("services/emailService") && parent?.filename?.startsWith(backendRoot)) {
    return { sendTemplateEmail: async () => ({}), sendTriggeredTemplateEmail: async () => ({ sent: false }) };
  }
  if (request.endsWith("services/platformNotifications") && parent?.filename?.startsWith(backendRoot)) {
    return { notifySuperAdmins: async () => null };
  }
  return originalLoad.call(this, request, parent, isMain);
};

const { getNotificationApplication } = require("../controllers/communicationsController");

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
}

function reset() {
  database.notifications = [
    {
      id: "n-org", category: "ORGANISATION",
      title: "New organisation application",
      message: "City College (Priya, priya@city.edu) submitted organisation application OA-1-200.",
      createdAt: new Date(),
    },
    {
      id: "n-inst", category: "INSTRUCTOR",
      title: "New instructor application",
      message: "Ravi Kumar (ravi@example.com) applied to become an instructor in Mathematics.",
      createdAt: new Date(),
    },
    {
      id: "n-other", category: "PAYMENT",
      title: "Payment recorded",
      message: "A verified INR 10,000 payment was recorded (REF-1).",
      createdAt: new Date(),
    },
    {
      id: "n-org-done", category: "ORGANISATION",
      title: "Organisation application approved",
      message: "City College (OA-1-200) was approved.",
      createdAt: new Date(),
    },
  ];
  database.orgApplications = [
    {
      id: "oa-1", applicationNumber: "OA-1-200", organisationName: "City College",
      contactName: "Priya", email: "priya@city.edu", organisationType: "College",
      status: "PENDING", rejectionReason: null,
      createdAt: new Date("2026-01-01"), reviewedAt: null, plan: { id: "p1", name: "NEXORA Standard" },
    },
  ];
  database.instructorApplications = [
    {
      id: "ia-1", name: "Ravi Kumar", email: "ravi@example.com",
      areaOfExpertise: "Mathematics", status: "PENDING", rejectionReason: null,
      createdAt: new Date("2026-01-02"), reviewedAt: null,
    },
  ];
}

test("resolves the organisation application behind an application notification", async () => {
  reset();
  const res = response();
  await getNotificationApplication({ params: { id: "n-org" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.application.kind, "ORGANISATION");
  assert.equal(res.body.application.id, "oa-1");
  assert.equal(res.body.application.reference, "OA-1-200");
  assert.equal(res.body.application.name, "City College");
  assert.equal(res.body.application.status, "PENDING");
  assert.equal(res.body.application.planName, "NEXORA Standard");
});

test("resolves the instructor application behind an application notification", async () => {
  reset();
  const res = response();
  await getNotificationApplication({ params: { id: "n-inst" } }, res);
  assert.equal(res.body.application.kind, "INSTRUCTOR");
  assert.equal(res.body.application.id, "ia-1");
  assert.equal(res.body.application.name, "Ravi Kumar");
  assert.equal(res.body.application.status, "PENDING");
});

test("decision notifications still resolve so processed status is shown", async () => {
  reset();
  database.orgApplications[0].status = "APPROVED";
  const res = response();
  await getNotificationApplication({ params: { id: "n-org-done" } }, res);
  assert.equal(res.body.application.status, "APPROVED");
});

test("non-application notifications resolve to null", async () => {
  reset();
  const res = response();
  await getNotificationApplication({ params: { id: "n-other" } }, res);
  assert.equal(res.body.application, null);
});

test("unknown notification returns 404", async () => {
  reset();
  const res = response();
  await getNotificationApplication({ params: { id: "missing" } }, res);
  assert.equal(res.statusCode, 404);
});
