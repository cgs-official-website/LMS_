const assert = require("node:assert/strict");
const http = require("node:http");
const Module = require("node:module");
const path = require("node:path");
const { after, before, test } = require("node:test");
const express = require("express");
const jwt = require("jsonwebtoken");

let database = {
  plans: [
    {
      id: "plan-active",
      name: "Growth",
      description: "For growing teams",
      price: 4999,
      currency: "INR",
      billingPeriod: "YEAR",
      customQuote: false,
      maxSeats: 100,
      storageLimitGb: 50,
      includedPanels: ["student", "organisation_admin"],
      features: ["Core courses"],
      aiFeatures: ["AI tutor"],
      aiEnabled: true,
      status: "ACTIVE",
      courses: [
        { courseId: "c1", course: { id: "c1", title: "Leadership", status: "PUBLISHED" } },
        { courseId: "c2", course: { id: "c2", title: "Draft Course", status: "DRAFT" } },
      ],
      createdAt: new Date(),
    },
    {
      id: "plan-inactive",
      name: "Legacy",
      description: "Retired plan",
      price: 1999,
      currency: "INR",
      billingPeriod: "MONTH",
      customQuote: false,
      maxSeats: 10,
      storageLimitGb: 5,
      includedPanels: ["student"],
      features: [],
      aiFeatures: [],
      aiEnabled: false,
      status: "INACTIVE",
      courses: [],
      createdAt: new Date(),
    },
    {
      id: "plan-quote",
      name: "Enterprise",
      description: "Tailored",
      price: null,
      currency: "INR",
      billingPeriod: "YEAR",
      customQuote: true,
      maxSeats: null,
      storageLimitGb: null,
      includedPanels: ["student", "teacher", "instructor"],
      features: ["Everything"],
      aiFeatures: [],
      aiEnabled: false,
      status: "ACTIVE",
      courses: [],
      createdAt: new Date(),
    },
  ],
  subscriptions: [{
    id: "sub-1",
    organisationId: "org-1",
    planId: "plan-active",
    pendingPlanId: null,
    status: "ACTIVE",
    startsAt: new Date(Date.now() - 86400000),
    endsAt: new Date(Date.now() + 86400000),
    seatsAllocated: 50,
    organisation: { id: "org-1", name: "Acme", status: "ACTIVE", email: "org@example.com" },
    plan: null, // resolved below
    payments: [{ id: "pay-1", amount: 4999 }],
    history: [],
  }],
  payments: [{
    id: "pay-upgrade-1",
    subscriptionId: "sub-1",
    status: "SUCCEEDED",
    type: "ORGANISATION_SUBSCRIPTION",
    amount: 2000,
  }],
  memberships: [{ userId: "student-1", organisationId: "org-1", status: "ACTIVE", roleAssignments: [{ role: "STUDENT" }] }],
  rolePermissions: [
    { id: "rp-1", role: "ORGANISATION_ADMIN", permissionKey: "organisation.students.view" },
    { id: "rp-2", role: "LEARNER", permissionKey: "learner.dashboard.view" },
  ],
  statusHistory: [],
  auditLogs: [],
  notifications: [],
};
database.subscriptions[0].plan = database.plans[0];

function resolvePlan(subscription) {
  return database.plans.find((plan) => plan.id === subscription.planId) || null;
}

function createModel(getDatabase) {
  const db = () => getDatabase();
  return {
    subscriptionPlan: {
      findMany: async ({ where, orderBy } = {}) => {
        let rows = db().plans;
        if (where?.status) rows = rows.filter((plan) => plan.status === where.status);
        const sort = orderBy?.[0];
        if (sort?.price) {
          rows = [...rows].sort((a, b) => {
            const av = a.price === null ? Infinity : Number(a.price);
            const bv = b.price === null ? Infinity : Number(b.price);
            return sort.price === "asc" ? av - bv : bv - av;
          });
        }
        return rows.map((plan) => ({
          ...plan,
          courses: (plan.courses || []).map((item) => ({
            ...item,
            course: item.course ? { ...item.course } : null,
          })),
        }));
      },
      findUnique: async ({ where }) => {
        const plan = db().plans.find((item) => item.id === where.id) || null;
        return plan ? { ...plan } : null;
      },
      create: async ({ data }) => {
        const plan = { id: `plan-${db().plans.length + 1}`, createdAt: new Date(), courses: [], ...data };
        db().plans.push(plan);
        return { ...plan };
      },
      update: async ({ where, data }) => {
        const plan = db().plans.find((item) => item.id === where.id);
        if (!plan) { const e = new Error("Not found"); e.code = "P2025"; throw e; }
        Object.assign(plan, data);
        return { ...plan };
      },
    },
    organisationSubscription: {
      findUnique: async ({ where }) => {
        const sub = db().subscriptions.find((item) => item.id === where.id) || null;
        if (!sub) return null;
        return { ...sub, plan: resolvePlan(sub) };
      },
      findMany: async () => db().subscriptions,
      update: async ({ where, data }) => {
        const sub = db().subscriptions.find((item) => item.id === where.id);
        if (!sub) { const e = new Error("Not found"); e.code = "P2025"; throw e; }
        Object.assign(sub, data);
        return { ...sub, plan: resolvePlan(sub) };
      },
    },
    subscriptionStatusHistory: {
      create: async ({ data }) => {
        db().statusHistory.push(data);
        return { id: `hist-${db().statusHistory.length}`, ...data };
      },
    },
    subscriptionPlanCourse: {
      deleteMany: async () => ({ count: 0 }),
      createMany: async () => ({ count: 0 }),
    },
    organisationMembership: {
      count: async () => db().memberships.length,
    },
    organisation: {
      findUnique: async () => null,
    },
    user: {
      findFirst: async ({ where }) => (where.id === "super-admin" ? { id: "super-admin" } : null),
    },
    userRoleAssignment: {
      findMany: async ({ where } = {}) => {
        if (where?.userId === "super-admin") return [{ role: "SUPER_ADMIN" }];
        return [{ userId: "admin-1" }];
      },
    },
    notification: {
      create: async ({ data }) => {
        db().notifications.push(data);
        return { id: `n-${db().notifications.length}`, ...data };
      },
    },
    rolePermission: {
      findMany: async () => db().rolePermissions.map(({ role, permissionKey }) => ({ role, permissionKey })),
    },
    auditLog: {
      create: async ({ data }) => {
        db().auditLogs.push(data);
        return { id: `audit-${db().auditLogs.length}`, ...data };
      },
      findFirst: async ({ where } = {}) =>
        db().auditLogs.find((entry) =>
          entry.action === where?.action && entry.resourceId === where?.resourceId
        ) || null,
    },
    paymentTransaction: {
      create: async ({ data }) => ({ id: "pay-new", ...data }),
      findUnique: async ({ where }) =>
        db().payments.find((payment) => payment.id === where.id) || null,
    },
  };
}

const prismaMock = {
  ...createModel(() => database),
  $transaction: async (callback) => {
    const draft = structuredClone(database);
    // restore plan object references inside cloned subscriptions
    draft.subscriptions.forEach((sub) => {
      sub.plan = draft.plans.find((plan) => plan.id === sub.planId) || null;
    });
    const tx = createModel(() => draft);
    const result = await callback(tx);
    database = draft;
    return result;
  },
};

const originalLoad = Module._load;
const backendRoot = path.resolve(__dirname, "..");
Module._load = function loadWithMocks(request, parent, isMain) {
  if (request === "../prisma" && parent?.filename?.startsWith(backendRoot)) {
    return prismaMock;
  }
  if (request === "../services/emailService") {
    return { sendTemplateEmail: async () => ({ sent: true }), sendTriggeredTemplateEmail: async () => ({ sent: true }) };
  }
  return originalLoad.call(this, request, parent, isMain);
};

process.env.JWT_SECRET = process.env.JWT_SECRET || "plans-test-secret";

const planRoutes = require("../routes/planRoutes");
const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const commerce = require("../controllers/commerceController");

const app = express();
app.use(express.json());
app.use("/api/plans", planRoutes);
app.put(
  "/api/super-admin/subscriptions/:id",
  authenticateToken,
  authorizeRoles("SUPER_ADMIN"),
  commerce.updateSubscription,
);

let server;
let baseUrl;

before(async () => {
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
  Module._load = originalLoad;
});

function adminToken() {
  return jwt.sign({ userId: "super-admin" }, process.env.JWT_SECRET);
}

test("public plans endpoint returns only ACTIVE plans with public fields", async () => {
  const response = await fetch(`${baseUrl}/api/plans`);
  assert.equal(response.status, 200);
  const body = await response.json();

  assert.equal(body.plans.length, 2);
  const names = body.plans.map((plan) => plan.name);
  assert.ok(names.includes("Growth"));
  assert.ok(names.includes("Enterprise"));
  assert.ok(!names.includes("Legacy"));

  const growth = body.plans.find((plan) => plan.name === "Growth");
  assert.equal(growth.price, 4999);
  assert.equal(growth.billingPeriod, "YEAR");
  assert.deepEqual(growth.features, ["Core courses"]);
  assert.deepEqual(growth.aiFeatures, ["AI tutor"]);
  assert.deepEqual(growth.includedPanels, ["student", "organisation_admin"]);
  assert.equal(growth.maxSeats, 100);
  assert.equal(growth.storageLimitGb, 50);
  // Only PUBLISHED courses are exposed
  assert.deepEqual(growth.courses, [{ id: "c1", title: "Leadership" }]);

  // Internal/admin fields are stripped
  assert.equal(growth.status, undefined);
  assert.equal(growth._count, undefined);
  assert.equal(growth.createdAt, undefined);

  const enterprise = body.plans.find((plan) => plan.name === "Enterprise");
  assert.equal(enterprise.customQuote, true);
  assert.equal(enterprise.price, null);
});

test("public plans reflect Super Admin plan status changes", async () => {
  // Simulate a Super Admin deactivating a plan: the same store the admin API
  // writes to is what the public endpoint reads.
  database.plans.find((plan) => plan.id === "plan-active").status = "INACTIVE";

  const response = await fetch(`${baseUrl}/api/plans`);
  const body = await response.json();
  assert.deepEqual(body.plans.map((plan) => plan.name), ["Enterprise"]);

  database.plans.find((plan) => plan.id === "plan-active").status = "ACTIVE";
  const restored = await fetch(`${baseUrl}/api/plans`);
  const restoredBody = await restored.json();
  assert.equal(restoredBody.plans.length, 2);
});

const premiumPlan = {
  id: "plan-premium",
  name: "Premium",
  description: "Everything",
  price: 9999,
  currency: "INR",
  billingPeriod: "YEAR",
  customQuote: false,
  maxSeats: 200,
  storageLimitGb: 100,
  includedPanels: ["student", "organisation_admin", "instructor"],
  features: ["All courses"],
  aiFeatures: [],
  aiEnabled: false,
  status: "ACTIVE",
  courses: [],
  createdAt: new Date(),
};
const smallPlan = {
  id: "plan-small",
  name: "Starter",
  description: "Small teams",
  price: 999,
  currency: "INR",
  billingPeriod: "MONTH",
  customQuote: false,
  maxSeats: 20,
  storageLimitGb: 10,
  includedPanels: ["student"], // no organisation_admin panel -> entitlement lost
  features: [],
  aiFeatures: [],
  aiEnabled: false,
  status: "ACTIVE",
  courses: [],
  createdAt: new Date(),
};

function putSubscription(id, body) {
  return fetch(`${baseUrl}/api/super-admin/subscriptions/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminToken()}`,
    },
    body: JSON.stringify(body),
  });
}

test("downgrade during an active period is scheduled, not applied", async () => {
  const rolePermissionCount = database.rolePermissions.length;
  database.plans.push(smallPlan);
  database.subscriptions[0].seatsAllocated = 20;

  const res = await putSubscription("sub-1", { planId: "plan-small" });
  assert.equal(res.status, 200);

  let sub = database.subscriptions[0];
  // Current plan and entitlements are retained until renewal.
  assert.equal(sub.planId, "plan-active");
  assert.equal(sub.pendingPlanId, "plan-small");
  assert.ok(database.statusHistory.some((entry) => /scheduled for next renewal/i.test(entry.note || "")));

  // RolePermission grants and payment history are untouched.
  assert.equal(database.rolePermissions.length, rolePermissionCount);
  assert.equal(database.payments.length, 1);
  assert.equal(database.subscriptions[0].payments.length, 1);
});

test("scheduled downgrade takes effect at renewal; entitlements stay until then", async () => {
  let sub = database.subscriptions[0];
  assert.equal(sub.planId, "plan-active");
  assert.equal(sub.pendingPlanId, "plan-small");

  // Renewal = extending endsAt on the ACTIVE subscription.
  const newEnd = new Date(Date.now() + 400 * 86400000).toISOString();
  const res = await putSubscription("sub-1", { endsAt: newEnd });
  assert.equal(res.status, 200);
  sub = database.subscriptions[0];

  assert.equal(sub.planId, "plan-small");
  assert.equal(sub.pendingPlanId, null);
  assert.ok(database.statusHistory.some((entry) => /applied at renewal/i.test(entry.note || "")));
});

test("renewal with an explicit different plan works", async () => {
  database.plans.push(premiumPlan);
  let sub = database.subscriptions[0];
  sub.planId = "plan-active";
  sub.pendingPlanId = null;

  const newEnd = new Date(Date.now() + 500 * 86400000).toISOString();

  // Costlier plan at renewal without payment -> rejected.
  const unpaid = await putSubscription("sub-1", { endsAt: newEnd, planId: "plan-premium" });
  assert.equal(unpaid.status, 409);
  sub = database.subscriptions[0];
  assert.equal(sub.planId, "plan-active");

  // With a verified payment covering the difference (9999-4999=5000) -> applied.
  database.payments.push({
    id: "pay-renewal-upgrade",
    subscriptionId: "sub-1",
    status: "SUCCEEDED",
    type: "ORGANISATION_SUBSCRIPTION",
    amount: 5000,
  });
  const res = await putSubscription("sub-1", {
    endsAt: newEnd,
    planId: "plan-premium",
    upgradePaymentId: "pay-renewal-upgrade",
  });
  assert.equal(res.status, 200);
  sub = database.subscriptions[0];
  assert.equal(sub.planId, "plan-premium");
  assert.equal(sub.pendingPlanId, null);
});

test("custom-quote plan change requires an agreed amount and successful payment", async () => {
  const quotePlan = {
    id: "plan-quote",
    name: "Enterprise",
    description: "Tailored",
    price: null,
    currency: "INR",
    billingPeriod: "YEAR",
    customQuote: true,
    maxSeats: null,
    storageLimitGb: null,
    includedPanels: ["student"],
    features: [],
    aiFeatures: [],
    aiEnabled: false,
    status: "ACTIVE",
    courses: [],
    createdAt: new Date(),
  };
  database.plans.push(quotePlan);
  let sub = database.subscriptions[0];
  sub.planId = "plan-active";
  sub.pendingPlanId = null;

  // No agreed amount -> cannot verify payment -> rejected.
  const noAmount = await putSubscription("sub-1", { planId: "plan-quote" });
  assert.equal(noAmount.status, 409);

  // Agreed amount + sufficient payment -> applied.
  database.payments.push({
    id: "pay-quote",
    subscriptionId: "sub-1",
    status: "SUCCEEDED",
    type: "ORGANISATION_SUBSCRIPTION",
    amount: 25000,
  });
  const res = await putSubscription("sub-1", {
    planId: "plan-quote",
    upgradePaymentId: "pay-quote",
    upgradePaymentAmount: 25000,
  });
  assert.equal(res.status, 200);
  sub = database.subscriptions[0];
  assert.equal(sub.planId, "plan-quote");

  // Insufficient agreed amount coverage is rejected.
  sub.planId = "plan-active";
  database.payments.push({
    id: "pay-quote-small",
    subscriptionId: "sub-1",
    status: "SUCCEEDED",
    type: "ORGANISATION_SUBSCRIPTION",
    amount: 100,
  });
  const insufficient = await putSubscription("sub-1", {
    planId: "plan-quote",
    upgradePaymentId: "pay-quote-small",
    upgradePaymentAmount: 25000,
  });
  assert.equal(insufficient.status, 409);
});

test("re-selecting the current plan cancels a scheduled downgrade", async () => {
  let sub = database.subscriptions[0];
  sub.planId = "plan-active";
  sub.pendingPlanId = "plan-small";

  const res = await putSubscription("sub-1", { planId: "plan-active" });
  assert.equal(res.status, 200);
  sub = database.subscriptions[0];
  assert.equal(sub.pendingPlanId, null);
  assert.equal(sub.planId, "plan-active");
});

test("upgrade during an active period requires a verified upgrade payment", async () => {
  let sub = database.subscriptions[0];
  sub.planId = "plan-active"; // price 4999
  sub.pendingPlanId = null;
  database.plans.push(premiumPlan); // price 9999 -> amountDue 5000

  // No payment reference at all -> rejected.
  const noPayment = await putSubscription("sub-1", { planId: "plan-premium" });
  assert.equal(noPayment.status, 409);
  assert.equal(sub.planId, "plan-active");

  // Payment below the difference (2000 < 5000) -> rejected.
  const insufficient = await putSubscription("sub-1", { planId: "plan-premium", upgradePaymentId: "pay-upgrade-1" });
  assert.equal(insufficient.status, 409);
  assert.equal(sub.planId, "plan-active");

  // Sufficient unconsumed payment -> applied.
  database.payments.push({
    id: "pay-upgrade-2",
    subscriptionId: "sub-1",
    status: "SUCCEEDED",
    type: "ORGANISATION_SUBSCRIPTION",
    amount: 5000,
  });
  const upgraded = await putSubscription("sub-1", { planId: "plan-premium", upgradePaymentId: "pay-upgrade-2" });
  assert.equal(upgraded.status, 200);
  sub = database.subscriptions[0];
  assert.equal(sub.planId, "plan-premium");
  assert.ok(database.auditLogs.some((entry) =>
    entry.action === "SUBSCRIPTION_PLAN_UPGRADED" && entry.resourceId === "pay-upgrade-2"));
});

test("complimentary upgrade requires a reason and is audited", async () => {
  let sub = database.subscriptions[0];
  sub.planId = "plan-active";
  sub.pendingPlanId = null;

  const noReason = await putSubscription("sub-1", { planId: "plan-premium", complimentary: true });
  assert.equal(noReason.status, 400);
  assert.equal(sub.planId, "plan-active");

  const res = await putSubscription("sub-1", {
    planId: "plan-premium",
    complimentary: true,
    reason: "Strategic partner",
  });
  assert.equal(res.status, 200);
  sub = database.subscriptions[0];
  assert.equal(sub.planId, "plan-premium");
  const audit = database.auditLogs.find((entry) =>
    entry.action === "SUBSCRIPTION_PLAN_UPGRADED" && entry.after?.reason === "Strategic partner");
  assert.equal(audit.after.reason, "Strategic partner");
  assert.equal(audit.after.complimentary, true);
});

test("activation cannot use a cheaper plan's payment for a costlier plan", async () => {
  database.subscriptions.push({
    id: "sub-pending",
    organisationId: "org-2",
    planId: "plan-premium",
    pendingPlanId: null,
    status: "PENDING",
    startsAt: new Date(Date.now() - 86400000),
    endsAt: new Date(Date.now() + 86400000),
    seatsAllocated: 10,
    organisation: { id: "org-2", name: "Beta", status: "ACTIVE", email: "b@example.com" },
    plan: premiumPlan,
    payments: [{ id: "pay-cheap", amount: 100 }],
    history: [],
  });

  const res = await putSubscription("sub-pending", { status: "ACTIVE" });
  assert.equal(res.status, 409);
  assert.equal(database.subscriptions[1].status, "PENDING");

  // Plan change on a non-active subscription remains free (renewal selection).
  const change = await putSubscription("sub-pending", { planId: "plan-active" });
  assert.equal(change.status, 200);
  assert.equal(database.subscriptions[1].planId, "plan-active");
});

test("subscription plan change rejects inactive or unknown plans", async () => {
  const response = await putSubscription("sub-1", { planId: "plan-inactive" });
  assert.equal(response.status, 409);
});
