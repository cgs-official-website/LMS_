
const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");
const { test } = require("node:test");

const database = {
  activeStudents: 125,
  organisation: { id: "org-1", status: "ACTIVE" },
  plan: { id: "plan-basic", status: "ACTIVE", maxSeats: 500, storageLimitGb: 25 },
  createdSubscription: null,
  updateCalled: false,
  beforeSubscription: null,
  courseCount: 0,
  planCreateInput: null,
  planUpdateInput: null,
  existingPlan: null,
};

const transaction = {
  organisationSubscription: {
    create: async ({ data }) => {
      database.createdSubscription = { id: "subscription-1", ...data };
      return database.createdSubscription;
    },
    findUnique: async () => database.beforeSubscription,
    update: async ({ data }) => {
      database.updateCalled = true;
      return { ...database.beforeSubscription, ...data };
    },
  },
  subscriptionPlan: {
    create: async ({ data }) => {
      database.planCreateInput = data;
      return { id: "plan-new", ...data, courses: [] };
    },
    findUnique: async () => database.existingPlan,
    update: async ({ data }) => {
      database.planUpdateInput = data;
      return { ...database.existingPlan, ...data };
    },
  },
  subscriptionStatusHistory: { create: async () => ({}) },
  auditLog: { create: async () => ({}) },
};

const prismaMock = {
  organisation: { findUnique: async () => database.organisation },
  subscriptionPlan: { findUnique: async () => database.plan },
  organisationMembership: { count: async () => database.activeStudents },
  userRoleAssignment: { findMany: async () => [] },
  course: { count: async () => database.courseCount },
  $transaction: async (callback) => callback(transaction),
};

const originalLoad = Module._load;
const backendRoot = path.resolve(__dirname, "..");

Module._load = function loadWithPrismaMock(request, parent, isMain) {
  if (
    request === "../prisma"
    && parent?.filename
    && parent.filename.startsWith(backendRoot)
  ) {
    return prismaMock;
  }

  return originalLoad.call(this, request, parent, isMain);
};

const commerce = require("../controllers/commerceController");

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

test("organisation assignment creates a PENDING subscription with finite seats", async () => {
  database.activeStudents = 125;
  database.createdSubscription = null;
  const res = response();

  await commerce.createSubscription({
    body: {
      organisationId: "org-1",
      planId: "plan-basic",
      startsAt: "2026-01-01T00:00:00.000Z",
      endsAt: "2027-01-01T00:00:00.000Z",
      seatsAllocated: 150,
    },
    user: { userId: "super-admin-1" },
    ip: "127.0.0.1",
  }, res);

  assert.equal(res.statusCode, 201);
  assert.equal(database.createdSubscription.status, "PENDING");
  assert.equal(database.createdSubscription.seatsAllocated, 150);
});

test("plan creation does not require course IDs", async () => {
  database.courseCount = 0;
  database.planCreateInput = null;
  const res = response();

  await commerce.createPlan({
    body: {
      name: "Basic Institution",
      description: "For smaller institutions",
      price: 10000,
      currency: "INR",
      billingPeriod: "YEAR",
      maxSeats: 500,
      storageLimitGb: 25,
      includedPanels: ["student"],
      features: ["Core LMS"],
      aiFeatures: [],
      status: "ACTIVE",
    },
    user: { userId: "super-admin-1" },
    ip: "127.0.0.1",
  }, res);

  assert.equal(res.statusCode, 201);
  assert.equal(database.planCreateInput.maxSeats, 500);
  assert.equal(Object.hasOwn(database.planCreateInput, "courses"), false);
});

test("plan updates preserve existing legacy course links when course IDs are omitted", async () => {
  database.existingPlan = {
    id: "plan-basic",
    name: "Basic Institution",
    description: "For smaller institutions",
    price: 10000,
    currency: "INR",
    billingPeriod: "YEAR",
    customQuote: false,
    maxSeats: 500,
    storageLimitGb: 25,
    includedPanels: ["student"],
    features: ["Core LMS"],
    aiFeatures: [],
    aiEnabled: false,
    status: "ACTIVE",
    courses: [{ courseId: "legacy-course" }],
    subscriptions: [],
  };

  database.planUpdateInput = null;
  const res = response();

  await commerce.updatePlan({
    params: { id: "plan-basic" },
    body: {
      name: "Basic Institution",
      description: "For smaller institutions",
      price: 10000,
      currency: "INR",
      billingPeriod: "YEAR",
      maxSeats: 500,
      storageLimitGb: 25,
      includedPanels: ["student"],
      features: ["Core LMS"],
      aiFeatures: [],
      status: "ACTIVE",
    },
    user: { userId: "super-admin-1" },
    ip: "127.0.0.1",
  }, res);

  assert.equal(res.statusCode, 200);
  assert.equal(Object.hasOwn(database.planUpdateInput, "courses"), false);
  assert.deepEqual(database.existingPlan.courses, [{ courseId: "legacy-course" }]);
});

test("organisation assignment rejects a plan when student count exceeds its capacity", async () => {
  database.activeStudents = 501;
  database.createdSubscription = null;
  const res = response();

  await commerce.createSubscription({
    body: {
      organisationId: "org-1",
      planId: "plan-basic",
      startsAt: "2026-01-01T00:00:00.000Z",
      endsAt: "2027-01-01T00:00:00.000Z",
      seatsAllocated: 500,
    },
    user: { userId: "super-admin-1" },
    ip: "127.0.0.1",
  }, res);

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /supports 500 students/i);
  assert.equal(database.createdSubscription, null);
});

test("a PENDING subscription cannot be activated without verified payment", async () => {
  database.updateCalled = false;
  database.beforeSubscription = {
    id: "subscription-1",
    status: "PENDING",
    startsAt: new Date("2026-01-01T00:00:00.000Z"),
    endsAt: new Date("2027-01-01T00:00:00.000Z"),
    seatsAllocated: 150,
    organisationId: "org-1",
    plan: { maxSeats: 500 },
    organisation: { status: "ACTIVE" },
    payments: [],
  };

  const res = response();

  await commerce.updateSubscription({
    params: { id: "subscription-1" },
    body: { status: "ACTIVE" },
    user: { userId: "super-admin-1" },
    ip: "127.0.0.1",
  }, res);

  assert.equal(res.statusCode, 409);
  assert.match(res.body.message, /payment is verified/i);
  assert.equal(database.updateCalled, false);
});
