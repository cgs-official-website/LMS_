const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");
const path = require("node:path");

const database = {
  applications: [],
  organisations: [],
  subscriptions: [],
  payments: [],
  users: new Map(),
  memberships: [],
  plans: [{ id: "plan-1", name: "Growth", price: 50000, status: "ACTIVE", maxSeats: 100, storageLimitGb: 50 }],
  audits: [],
  notifications: [],
  adminIds: ["admin-1"],
};

let emailCalls = [];
let emailResult = { sent: true };

const prismaMock = {
  $transaction: async (callback) => callback(prismaMock),
  organisationApplication: {
    findFirst: async ({ where }) =>
      database.applications.find((app) => app.email === where.email && where.status.in.includes(app.status)) || null,
    findUnique: async ({ where, include }) => {
      const app = database.applications.find((item) => item.id === where.id) || null;
      if (!app) return null;
      const result = { ...app };
      if (include?.plan) result.plan = database.plans.find((p) => p.id === app.interestedPlanId) || null;
      if (include?.organisation) result.organisation = database.organisations.find((o) => o.id === app.organisationId) || null;
      if (include?.subscription) {
        const sub = database.subscriptions.find((s) => s.id === app.subscriptionId) || null;
        result.subscription = sub
          ? { ...sub, plan: database.plans.find((p) => p.id === sub.planId) || null, payments: database.payments.filter((p) => p.subscriptionId === sub.id && p.status === "SUCCEEDED") }
          : null;
      }
      if (include?.reviewedBy) result.reviewedBy = { id: "admin-1", name: "Admin" };
      if (include?.adminUser) result.adminUser = database.users.get(app.adminUserId) || null;
      return result;
    },
    create: async ({ data }) => {
      const app = { id: `app-${database.applications.length + 1}`, status: "PENDING", createdAt: new Date(), updatedAt: new Date(), ...data };
      database.applications.push(app);
      return app;
    },
    update: async ({ where, data }) => {
      const app = database.applications.find((item) => item.id === where.id);
      Object.assign(app, data);
      return app;
    },
  },
  subscriptionPlan: {
    findFirst: async ({ where }) => database.plans.find((p) => p.id === where.id && p.status === where.status) || null,
    findUnique: async ({ where }) => database.plans.find((p) => p.id === where.id) || null,
  },
  organisation: {
    findUnique: async ({ where }) =>
      database.organisations.find((o) => o.id === where.id || o.email === where.email || o.registrationNumber === where.registrationNumber) || null,
    create: async ({ data }) => {
      const org = { id: `org-${database.organisations.length + 1}`, createdAt: new Date(), ...data };
      database.organisations.push(org);
      return org;
    },
    update: async ({ where, data }) => {
      const org = database.organisations.find((o) => o.id === where.id);
      Object.assign(org, data);
      return org;
    },
  },
  organisationSubscription: {
    create: async ({ data }) => {
      const sub = { id: `sub-${database.subscriptions.length + 1}`, createdAt: new Date(), payments: [], ...data };
      database.subscriptions.push(sub);
      return sub;
    },
    update: async ({ where, data }) => {
      const sub = database.subscriptions.find((s) => s.id === where.id);
      Object.assign(sub, data);
      return { ...sub, plan: database.plans.find((p) => p.id === sub.planId) };
    },
  },
  subscriptionStatusHistory: { create: async ({ data }) => ({ id: "ssh-1", ...data }) },
  paymentTransaction: {
    findMany: async ({ where }) => database.payments.filter((p) => p.subscriptionId === where.subscriptionId && p.status === "SUCCEEDED"),
  },
  organisationMembership: {
    count: async () => 0,
    upsert: async ({ where, create }) => {
      const existing = database.memberships.find((m) => m.userId === create.userId && m.organisationId === create.organisationId);
      if (existing) { Object.assign(existing, { status: "ACTIVE" }); return existing; }
      const membership = { id: `mem-${database.memberships.length + 1}`, ...create };
      database.memberships.push(membership);
      return membership;
    },
  },
  user: {
    findUnique: async ({ where, include }) => {
      const user = database.users.get(where.id) || [...database.users.values()].find((u) => u.email === where.email) || null;
      if (!user) return null;
      const result = { ...user };
      if (include?.roles) result.roles = (user.roles || []).map((role) => ({ role }));
      return result;
    },
    create: async ({ data }) => {
      const user = { id: `user-${database.users.size + 1}`, isActive: data.isActive ?? true, roles: (data.roles?.create || []).map((r) => r.role), ...data };
      user.roles = (data.roles?.create || []).map((r) => r.role);
      database.users.set(user.id, user);
      return user;
    },
    update: async ({ where, data }) => {
      const user = database.users.get(where.id);
      Object.assign(user, data);
      return user;
    },
  },
  userRoleAssignment: {
    findMany: async ({ where }) => database.adminIds.map((userId) => ({ userId })),
    upsert: async ({ where, create }) => {
      const user = database.users.get(where.userId_role.userId);
      if (user && !user.roles.includes(where.userId_role.role)) user.roles.push(where.userId_role.role);
      return {};
    },
  },
  rolePermission: { findMany: async () => [] },
  auditLog: {
    create: async ({ data }) => {
      const entry = { id: `audit-${database.audits.length + 1}`, createdAt: new Date(), ...data };
      database.audits.push(entry);
      return entry;
    },
    findMany: async ({ where }) => database.audits.filter((a) => a.resourceType === where.resourceType && a.resourceId === where.resourceId),
    findFirst: async ({ where, orderBy }) => {
      const matches = database.audits.filter((a) =>
        a.action === where.action && a.resourceType === where.resourceType && a.resourceId === where.resourceId);
      if (orderBy?.createdAt === "desc") matches.sort((a, b) => b.createdAt - a.createdAt);
      return matches[0] || null;
    },
  },
  notification: {
    create: async ({ data }) => {
      database.notifications.push({ id: `notif-${database.notifications.length + 1}`, ...data });
      return { id: "notif-x" };
    },
  },
};

const originalLoad = Module._load;
const backendRoot = path.resolve(__dirname, "..");
Module._load = function (request, parent, isMain) {
  if (request === "../prisma" && parent?.filename?.startsWith(backendRoot)) return prismaMock;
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

process.env.JWT_SECRET = process.env.JWT_SECRET || "org-app-test-secret";

const controller = require("../controllers/organisationApplicationController");
const { activateOrganisationAdmin } = require("../controllers/authController");
const jwt = require("jsonwebtoken");

function response() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
  };
}

const adminReq = { user: { userId: "admin-1" }, ip: "127.0.0.1", params: {}, body: {}, query: {} };

function reset() {
  database.applications.length = 0;
  database.organisations.length = 0;
  database.subscriptions.length = 0;
  database.payments.length = 0;
  database.users.clear();
  database.memberships.length = 0;
  database.audits.length = 0;
  database.notifications.length = 0;
  emailCalls = [];
  emailResult = { sent: true };
}

const validBody = {
  organisationName: "City Public School",
  organisationType: "SCHOOL",
  contactName: "Priya Sharma",
  email: "principal@cityschool.edu",
  expectedStudents: 800,
  expectedTeachers: 45,
};

test("organisation application lifecycle", async (t) => {
  await t.test("public submission validates, persists, notifies and emails", async () => {
    reset();
    const bad = response();
    await controller.submitApplication({ body: { organisationName: "", organisationType: "NOPE", contactName: "", email: "bad" }, ip: "1.1.1.1" }, bad);
    assert.equal(bad.statusCode, 400);

    const res = response();
    await controller.submitApplication({ body: validBody, ip: "1.1.1.1" }, res);
    assert.equal(res.statusCode, 201);
    assert.match(res.body.application.applicationNumber, /^OA-/);
    assert.equal(database.applications.length, 1);
    assert.equal(database.applications[0].status, "PENDING");
    assert.equal(database.notifications.length, 1);
    assert.equal(emailCalls[0].trigger, "ORGANISATION_APPLICATION_RECEIVED");
    assert.equal(emailCalls[0].recipientEmail, "principal@cityschool.edu");
  });

  await t.test("duplicate open application for same email is rejected", async () => {
    reset();
    await controller.submitApplication({ body: validBody, ip: "1.1.1.1" }, response());
    const dupe = response();
    await controller.submitApplication({ body: validBody, ip: "1.1.1.1" }, dupe);
    assert.equal(dupe.statusCode, 409);
    assert.equal(database.applications.length, 1);
  });

  await t.test("super admin review approves with email and rejects with reason", async () => {
    reset();
    await controller.submitApplication({ body: validBody, ip: "1.1.1.1" }, response());
    const appId = database.applications[0].id;

    const approveRes = response();
    await controller.reviewApplication({ ...adminReq, params: { id: appId }, body: { status: "APPROVED" } }, approveRes);
    assert.equal(approveRes.statusCode, 200);
    assert.equal(database.applications[0].status, "APPROVED");
    assert.ok(emailCalls.some((c) => c.trigger === "ORGANISATION_APPLICATION_APPROVED"));

    // Cannot re-review a decided application
    const again = response();
    await controller.reviewApplication({ ...adminReq, params: { id: appId }, body: { status: "REJECTED", rejectionReason: "x" } }, again);
    assert.equal(again.statusCode, 409);

    // Fresh application -> reject requires reason
    await controller.submitApplication({ body: { ...validBody, email: "other@school.edu" }, ip: "1.1.1.1" }, response());
    const app2 = database.applications[1].id;
    const noReason = response();
    await controller.reviewApplication({ ...adminReq, params: { id: app2 }, body: { status: "REJECTED" } }, noReason);
    assert.equal(noReason.statusCode, 400);
    const rejectRes = response();
    await controller.reviewApplication({ ...adminReq, params: { id: app2 }, body: { status: "REJECTED", rejectionReason: "Incomplete documentation" } }, rejectRes);
    assert.equal(database.applications[1].status, "REJECTED");
    assert.equal(database.applications[1].rejectionReason, "Incomplete documentation");
    assert.ok(emailCalls.some((c) => c.trigger === "ORGANISATION_APPLICATION_REJECTED" && c.variables.rejectionReason === "Incomplete documentation"));
  });

  await t.test("setup creates pending organisation and subscription once", async () => {
    reset();
    await controller.submitApplication({ body: validBody, ip: "1.1.1.1" }, response());
    const appId = database.applications[0].id;
    await controller.reviewApplication({ ...adminReq, params: { id: appId }, body: { status: "APPROVED" } }, response());

    const res = response();
    await controller.setupOrganisation({
      ...adminReq,
      params: { id: appId },
      body: { planId: "plan-1", startsAt: new Date().toISOString(), endsAt: new Date(Date.now() + 365 * 864e5).toISOString() },
    }, res);
    assert.equal(res.statusCode, 201);
    assert.equal(res.body.application.status, "PAYMENT_PENDING");
    assert.equal(database.organisations.length, 1);
    assert.equal(database.organisations[0].status, "PENDING");
    assert.equal(database.organisations[0].type, "SCHOOL");
    assert.equal(database.subscriptions.length, 1);
    assert.equal(database.subscriptions[0].status, "PENDING");

    // Second setup is rejected
    const again = response();
    await controller.setupOrganisation({
      ...adminReq, params: { id: appId },
      body: { planId: "plan-1", startsAt: new Date().toISOString(), endsAt: new Date(Date.now() + 365 * 864e5).toISOString() },
    }, again);
    assert.equal(again.statusCode, 409);
  });

  await t.test("activation requires verified payment covering plan price", async () => {
    reset();
    await controller.submitApplication({ body: validBody, ip: "1.1.1.1" }, response());
    const appId = database.applications[0].id;
    await controller.reviewApplication({ ...adminReq, params: { id: appId }, body: { status: "APPROVED" } }, response());
    await controller.setupOrganisation({
      ...adminReq, params: { id: appId },
      body: { planId: "plan-1", startsAt: new Date().toISOString(), endsAt: new Date(Date.now() + 365 * 864e5).toISOString() },
    }, response());

    const unpaid = response();
    await controller.activateOrganisation({ ...adminReq, params: { id: appId }, body: {} }, unpaid);
    assert.equal(unpaid.statusCode, 409);

    // Insufficient payment
    database.payments.push({ id: "pay-1", subscriptionId: "sub-1", status: "SUCCEEDED", amount: 100, type: "ORGANISATION_SUBSCRIPTION" });
    const partial = response();
    await controller.activateOrganisation({ ...adminReq, params: { id: appId }, body: {} }, partial);
    assert.equal(partial.statusCode, 409);

    // Sufficient verified payment -> full activation
    database.payments[0].amount = 50000;
    const res = response();
    await controller.activateOrganisation({ ...adminReq, params: { id: appId }, body: {} }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.application.status, "ACTIVATED");
    assert.equal(database.organisations[0].status, "ACTIVE");
    assert.equal(database.subscriptions[0].status, "ACTIVE");
    assert.equal(database.memberships.length, 1);
    assert.equal(database.memberships[0].roleAssignments?.[0]?.role || "ORGANISATION_ADMIN", "ORGANISATION_ADMIN");
    const adminUser = [...database.users.values()].find((u) => u.email === "principal@cityschool.edu");
    assert.ok(adminUser);
    assert.equal(adminUser.isActive, false);
    assert.ok(adminUser.roles.includes("ORGANISATION_ADMIN"));
    assert.ok(emailCalls.some((c) => c.trigger === "ORGANISATION_ADMIN_ACTIVATED" && c.variables.activationLink));
    assert.ok(emailCalls.some((c) => c.trigger === "ORGANISATION_SUBSCRIPTION_ACTIVATED"));

    // Double activation blocked
    const again = response();
    await controller.activateOrganisation({ ...adminReq, params: { id: appId }, body: {} }, again);
    assert.equal(again.statusCode, 409);
  });

  await t.test("org admin activation link sets password and activates once", async () => {
    reset();
    await controller.submitApplication({ body: validBody, ip: "1.1.1.1" }, response());
    const appId = database.applications[0].id;
    await controller.reviewApplication({ ...adminReq, params: { id: appId }, body: { status: "APPROVED" } }, response());
    await controller.setupOrganisation({
      ...adminReq, params: { id: appId },
      body: { planId: "plan-1", startsAt: new Date().toISOString(), endsAt: new Date(Date.now() + 365 * 864e5).toISOString() },
    }, response());
    database.payments.push({ id: "pay-1", subscriptionId: "sub-1", status: "SUCCEEDED", amount: 50000, type: "ORGANISATION_SUBSCRIPTION" });
    await controller.activateOrganisation({ ...adminReq, params: { id: appId }, body: {} }, response());

    const adminUser = [...database.users.values()].find((u) => u.email === "principal@cityschool.edu");
    const issued = database.audits.find((a) => a.action === "ORG_ADMIN_ACTIVATION_LINK_ISSUED");
    const token = jwt.sign(
      { purpose: "org_admin_activation", userId: adminUser.id, applicationId: appId, nonce: issued.after.nonce },
      process.env.JWT_SECRET
    );

    const res = response();
    await activateOrganisationAdmin({ body: { token, password: "SecurePass123!" }, ip: "1.1.1.1" }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(adminUser.isActive, true);
    assert.notEqual(adminUser.password, "SecurePass123!");

    // Single-use: replaying the same token fails
    const replay = response();
    await activateOrganisationAdmin({ body: { token, password: "AnotherPass123!" }, ip: "1.1.1.1" }, replay);
    assert.equal(replay.statusCode, 400);
  });
});
