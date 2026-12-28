const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");

const database = {
  courses: [],
  purchases: [],
  payments: [],
  allocations: [],
};

const prismaMock = {
  course: {
    findMany: async ({ where } = {}) =>
      database.courses.filter((course) => !where || course.status === where.status),
    findFirst: async ({ where }) =>
      database.courses.find((course) =>
        course.id === where.id
        && (!where.status || course.status === where.status)
        && (!where.individualPurchaseEnabled || course.individualPurchaseEnabled === where.individualPurchaseEnabled)
      ) || null,
    findUnique: async ({ where }) =>
      database.courses.find((course) => course.id === where.id) || null,
  },
  coursePurchase: {
    findFirst: async ({ where }) =>
      database.purchases.find((purchase) =>
        purchase.learnerId === where.learnerId
        && purchase.courseId === where.courseId
        && where.status.in.includes(purchase.status)
      ) || null,
    findUnique: async ({ where }) =>
      database.purchases.find((purchase) => purchase.id === where.id) || null,
    findMany: async ({ where } = {}) =>
      database.purchases.filter((purchase) => !where?.learnerId || purchase.learnerId === where.learnerId),
    create: async ({ data }) => {
      const purchase = { id: `purchase-${database.purchases.length + 1}`, payments: [], ...data };
      database.purchases.push(purchase);
      return purchase;
    },
    update: async ({ where, data }) => {
      const purchase = database.purchases.find((item) => item.id === where.id);
      Object.assign(purchase, data);
      return purchase;
    },
  },
  paymentTransaction: {
    findFirst: async ({ where }) =>
      database.payments.find((payment) =>
        (!where.coursePurchaseId || payment.coursePurchaseId === where.coursePurchaseId)
        && (!where.type || payment.type === where.type)
        && (!where.status || payment.status === where.status)
      ) || null,
    findUnique: async ({ where }) =>
      database.payments.find((payment) =>
        (where.id && payment.id === where.id)
        || (where.providerReference && payment.providerReference === where.providerReference)
      ) || null,
    create: async ({ data }) => {
      if (data.providerReference && database.payments.some((payment) => payment.providerReference === data.providerReference)) {
        const error = new Error("unique");
        error.code = "P2002";
        throw error;
      }
      const payment = { id: `payment-${database.payments.length + 1}`, ...data };
      database.payments.push(payment);
      return payment;
    },
  },
  courseRevenueAllocation: {
    create: async ({ data }) => {
      database.allocations.push(data);
      return data;
    },
  },
  userRoleAssignment: { findMany: async () => [{ userId: "admin-1" }] },
  notification: { create: async () => ({ id: "notif-x" }) },
  auditLog: { create: async () => ({ id: "audit-x" }) },
  $transaction: async (callback) => callback(prismaMock),
};

const originalLoad = Module._load;
const backendRoot = path.resolve(__dirname, "..");
Module._load = function (request, parent, isMain) {
  if (request === "../prisma" && parent?.filename?.startsWith(backendRoot)) return prismaMock;
  return originalLoad.call(this, request, parent, isMain);
};

const {
  listPublicCourses,
  purchaseCourse,
  listMyPurchases,
} = require("../controllers/learningController");
const { recordPayment } = require("../controllers/commerceController");

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
}

function reset() {
  database.courses = [
    { id: "course-1", title: "Paid Course", status: "PUBLISHED", price: 500, currency: "INR", individualPurchaseEnabled: true, category: "Tech", instructorId: "inst-1", instructor: { id: "inst-1", name: "Ada" } },
    { id: "course-2", title: "Draft Course", status: "DRAFT", price: 100, individualPurchaseEnabled: true, instructorId: "inst-1" },
    { id: "course-3", title: "Org Course", status: "PUBLISHED", price: null, individualPurchaseEnabled: false, instructorId: "inst-1" },
  ];
  database.purchases = [];
  database.payments = [];
  database.allocations = [];
}

test("public catalogue only exposes PUBLISHED courses", async () => {
  reset();
  const res = response();
  await listPublicCourses({}, res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.courses.map((course) => course.id), ["course-1", "course-3"]);
});

test("learner purchase creates pending purchase and payment, idempotent on retry", async () => {
  reset();
  const req = { params: { id: "course-1" }, user: { userId: "learner-1" }, ip: "127.0.0.1" };

  const first = response();
  await purchaseCourse(req, first);
  assert.equal(first.statusCode, 201);
  assert.equal(database.purchases.length, 1);
  assert.equal(database.purchases[0].status, "PENDING");
  assert.equal(database.payments.length, 1);
  assert.equal(database.payments[0].type, "INDIVIDUAL_COURSE_PURCHASE");
  assert.equal(database.payments[0].status, "PENDING");

  const second = response();
  await purchaseCourse(req, second);
  assert.equal(second.statusCode, 200);
  assert.equal(database.purchases.length, 1);
  assert.equal(database.payments.length, 1);
});

test("purchase rejected for unpublished or non-purchasable courses", async () => {
  reset();
  const draft = response();
  await purchaseCourse({ params: { id: "course-2" }, user: { userId: "learner-1" } }, draft);
  assert.equal(draft.statusCode, 404);

  const orgCourse = response();
  await purchaseCourse({ params: { id: "course-3" }, user: { userId: "learner-1" } }, orgCourse);
  assert.equal(orgCourse.statusCode, 400);
});

test("verified course purchase payment marks purchase PAID and allocates 20/80 revenue", async () => {
  reset();
  await purchaseCourse({ params: { id: "course-1" }, user: { userId: "learner-1" }, ip: "127.0.0.1" }, response());
  const purchaseId = database.purchases[0].id;

  const res = response();
  await recordPayment({
    body: {
      type: "INDIVIDUAL_COURSE_PURCHASE",
      amount: 500,
      providerReference: "UTR-123",
      coursePurchaseId: purchaseId,
    },
    user: { userId: "admin-1" },
    ip: "127.0.0.1",
  }, res);

  assert.equal(res.statusCode, 201);
  assert.equal(database.purchases[0].status, "PAID");
  const succeeded = database.payments.find((payment) => payment.status === "SUCCEEDED");
  assert.ok(succeeded);
  assert.equal(succeeded.coursePurchaseId, purchaseId);
  assert.equal(database.allocations.length, 1);
  assert.equal(Number(database.allocations[0].instructorAmount), 100);
  assert.equal(Number(database.allocations[0].platformAmount), 400);
  assert.equal(database.allocations[0].instructorId, "inst-1");
});

test("duplicate verified payment for same purchase is rejected", async () => {
  reset();
  await purchaseCourse({ params: { id: "course-1" }, user: { userId: "learner-1" }, ip: "127.0.0.1" }, response());
  const purchaseId = database.purchases[0].id;
  const body = { type: "INDIVIDUAL_COURSE_PURCHASE", amount: 500, providerReference: "UTR-1", coursePurchaseId: purchaseId };
  const req = { body, user: { userId: "admin-1" }, ip: "127.0.0.1" };

  assert.equal((await recordPayment(req, response())).statusCode, 201);
  const second = response();
  await recordPayment({ ...req, body: { ...body, providerReference: "UTR-2" } }, second);
  assert.equal(second.statusCode, 409);
});

test("publishing fee payment requires the course instructor", async () => {
  reset();
  const res = response();
  await recordPayment({
    body: {
      type: "INSTRUCTOR_PUBLISHING_FEE",
      amount: 1000,
      providerReference: "FEE-1",
      publishingCourseId: "course-1",
      userId: "someone-else",
    },
    user: { userId: "admin-1" },
    ip: "127.0.0.1",
  }, res);
  assert.equal(res.statusCode, 400);

  const ok = response();
  await recordPayment({
    body: {
      type: "INSTRUCTOR_PUBLISHING_FEE",
      amount: 1000,
      providerReference: "FEE-2",
      publishingCourseId: "course-1",
    },
    user: { userId: "admin-1" },
    ip: "127.0.0.1",
  }, ok);
  assert.equal(ok.statusCode, 201);
  assert.equal(database.payments.at(-1).userId, "inst-1");
});

test("learner purchase list only returns own purchases", async () => {
  reset();
  await purchaseCourse({ params: { id: "course-1" }, user: { userId: "learner-1" }, ip: "127.0.0.1" }, response());

  const mine = response();
  await listMyPurchases({ user: { userId: "learner-1" } }, mine);
  assert.equal(mine.body.purchases.length, 1);

  const other = response();
  await listMyPurchases({ user: { userId: "learner-2" } }, other);
  assert.equal(other.body.purchases.length, 0);
});
