const assert = require("node:assert/strict");
const http = require("node:http");
const Module = require("node:module");
const path = require("node:path");
const { after, before, test } = require("node:test");
const express = require("express");
const jwt = require("jsonwebtoken");
const {
  DEFAULT_PERMISSION_KEYS,
} = require("../permissions/permissionCatalog");

let database = {
  roleAssignments: [
    { userId: "super-admin", role: "SUPER_ADMIN" },
    { userId: "learner", role: "LEARNER" },
    { userId: "instructor", role: "INSTRUCTOR" },
    { userId: "organisation-admin", role: "ORGANISATION_ADMIN" },
  ],
  rolePermissions: Object.entries(DEFAULT_PERMISSION_KEYS).flatMap(([role, keys]) => (
    keys.map((permissionKey) => ({ id: `${role}:${permissionKey}`, role, permissionKey }))
  )),
  memberships: [{
    id: "membership-1",
    userId: "organisation-admin",
    organisationId: "organisation-1",
    status: "ACTIVE",
    roleAssignments: [{ role: "ORGANISATION_ADMIN" }],
  }],
  organisations: [{
    id: "organisation-1",
    status: "ACTIVE",
    enabledPanels: ["student", "learner", "teacher", "instructor", "organisation_admin"],
  }],
  subscriptions: [{
    id: "subscription-1",
    organisationId: "organisation-1",
    planId: "plan-1",
    status: "ACTIVE",
    startsAt: new Date(Date.now() - 86400000),
    endsAt: new Date(Date.now() + 86400000),
    plan: { status: "ACTIVE", includedPanels: ["organisation_admin"] },
  }],
  auditLogs: [],
  inactiveUsers: [],
};

function createPrismaMock(getDatabase) {
  return {
    user: {
      findFirst: async ({ where }) => getDatabase().inactiveUsers.includes(where.id)
        ? null
        : getDatabase().roleAssignments.some((assignment) => assignment.userId === where.id)
          ? { id: where.id }
          : null,
    },
    userRoleAssignment: {
      findMany: async ({ where }) => getDatabase().roleAssignments
        .filter((assignment) => assignment.userId === where.userId)
        .map(({ role }) => ({ role })),
      findUnique: async ({ where }) => getDatabase().roleAssignments.find((assignment) => (
        assignment.userId === where.userId_role.userId
        && assignment.role === where.userId_role.role
      )) || null,
    },
    rolePermission: {
      findMany: async ({ where }) => getDatabase().rolePermissions
        .filter((grant) => {
          if (typeof where.role === "string") return grant.role === where.role;
          return where.role.in.includes(grant.role);
        })
        .map(({ role, permissionKey }) => ({ role, permissionKey })),
      findUnique: async ({ where }) => getDatabase().rolePermissions.find((grant) => (
        grant.role === where.role_permissionKey.role
        && grant.permissionKey === where.role_permissionKey.permissionKey
      )) || null,
      deleteMany: async ({ where }) => {
        const target = getDatabase();
        const beforeCount = target.rolePermissions.length;
        target.rolePermissions = target.rolePermissions.filter((grant) => grant.role !== where.role);
        return { count: beforeCount - target.rolePermissions.length };
      },
      createMany: async ({ data }) => {
        const target = getDatabase();
        data.forEach((newGrant) => {
          if (!target.rolePermissions.some((grant) => (
            grant.role === newGrant.role && grant.permissionKey === newGrant.permissionKey
          ))) {
            target.rolePermissions.push({
              id: `${newGrant.role}:${newGrant.permissionKey}`,
              ...newGrant,
            });
          }
        });
        return { count: data.length };
      },
    },
    organisationMembership: {
      findFirst: async ({ where }) => getDatabase().memberships.find((membership) => (
        membership.userId === where.userId
        && membership.organisationId === where.organisationId
        && membership.status === where.status
        && membership.roleAssignments.some((assignment) => (
          assignment.role === where.roleAssignments.some.role
        ))
      )) || null,
    },
    organisation: {
      findFirst: async ({ where }) => getDatabase().organisations.find((organisation) => (
        organisation.id === where.id
        && (!where.status || organisation.status === where.status)
      )) || null,
    },
    organisationSubscription: {
      findFirst: async ({ where }) => {
        const now = new Date();
        return getDatabase().subscriptions.find((subscription) => (
          subscription.organisationId === where.organisationId
          && subscription.status === where.status
          && subscription.startsAt <= now
          && subscription.endsAt > now
          && subscription.plan.status === where.plan.status
          && subscription.plan.includedPanels.includes(where.plan.includedPanels.has)
        )) || null;
      },
    },
    auditLog: {
      create: async ({ data }) => {
        const entry = { id: `audit-${getDatabase().auditLogs.length + 1}`, ...data };
        getDatabase().auditLogs.push(entry);
        return entry;
      },
    },
  };
}

const prismaMock = createPrismaMock(() => database);
prismaMock.$transaction = async (callback) => {
  const draft = structuredClone(database);
  const transaction = createPrismaMock(() => draft);
  const result = await callback(transaction);
  database = draft;
  return result;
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

const originalJwtSecret = process.env.JWT_SECRET;
process.env.JWT_SECRET = "role-permission-test-secret";

const authenticateToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");
const requirePermission = require("../middleware/permissionMiddleware");
const permissionRoutes = require("../routes/permissionRoutes");

const app = express();
app.use(express.json());
app.use("/api/permissions", permissionRoutes);
app.get(
  "/test/organisation/:organisationId/students",
  authenticateToken,
  authorizeRoles("ORGANISATION_ADMIN"),
  requirePermission(
    "organisation.students.view",
    async (req) => ({ organisationId: req.params.organisationId }),
  ),
  (req, res) => res.sendStatus(204),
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
    server.close((error) => error ? reject(error) : resolve());
  });
  Module._load = originalLoad;
  if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalJwtSecret;
});

function tokenFor(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET);
}

async function request(pathname, { userId, method = "GET", body } = {}) {
  const headers = {};
  if (userId) headers.Authorization = `Bearer ${tokenFor(userId)}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  return fetch(`${baseUrl}${pathname}`, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

test("permission management, persistence and organisation scoping", async (t) => {
  await t.test("permission endpoints require a Super Admin", async () => {
    const anonymous = await request("/api/permissions/roles");
    const learnerRead = await request("/api/permissions/roles", { userId: "learner" });
    const instructorUpdate = await request("/api/permissions/roles/LEARNER", {
      userId: "instructor",
      method: "PUT",
      body: { permissionKeys: ["learner.dashboard.view"] },
    });

    assert.equal(anonymous.status, 401);
    assert.equal(learnerRead.status, 403);
    assert.equal(instructorUpdate.status, 403);
  });

  await t.test("only managed roles and role-specific permission keys are accepted", async () => {
    const invalidRole = await request("/api/permissions/roles/SUPER_ADMIN", {
      userId: "super-admin",
      method: "PUT",
      body: { permissionKeys: [] },
    });
    const invalidPermission = await request("/api/permissions/roles/LEARNER", {
      userId: "super-admin",
      method: "PUT",
      body: { permissionKeys: ["organisation.students.view"] },
    });

    assert.equal(invalidRole.status, 400);
    assert.equal(invalidPermission.status, 400);
  });

  await t.test("permission updates persist and are returned by a later read", async () => {
    const permissionKeys = ["learner.dashboard.view"];
    const update = await request("/api/permissions/roles/LEARNER", {
      userId: "super-admin",
      method: "PUT",
      body: { permissionKeys },
    });
    const updatedBody = await update.json();
    const read = await request("/api/permissions/roles", { userId: "super-admin" });
    const readBody = await read.json();
    const learnerRole = readBody.roles.find((item) => item.role === "LEARNER");

    assert.equal(update.status, 200);
    assert.deepEqual(
      readBody.roles.map((item) => item.role),
      ["ORGANISATION_ADMIN", "LEARNER", "INSTRUCTOR"],
    );
    assert.deepEqual(
      learnerRole.permissions.filter((permission) => permission.granted).map((permission) => permission.key),
      permissionKeys,
    );
    assert.equal(updatedBody.role.role, "LEARNER");
    assert.equal(database.auditLogs.length, 1);
    assert.equal(database.auditLogs[0].actorId, "super-admin");
  });

  await t.test("Organisation Admin access requires active scoped membership", async () => {
    const assignedOrganisation = await request("/test/organisation/organisation-1/students", {
      userId: "organisation-admin",
    });
    const otherOrganisation = await request("/test/organisation/organisation-2/students", {
      userId: "organisation-admin",
    });

    assert.equal(assignedOrganisation.status, 204, await assignedOrganisation.text());
    assert.equal(otherOrganisation.status, 403);

    database.memberships[0].roleAssignments = [{ role: "TEACHER" }];
    const wrongScopedRole = await request("/test/organisation/organisation-1/students", {
      userId: "organisation-admin",
    });
    assert.equal(wrongScopedRole.status, 403);
    database.memberships[0].roleAssignments = [{ role: "ORGANISATION_ADMIN" }];

    database.memberships[0].status = "INACTIVE";
    const inactiveMembership = await request("/test/organisation/organisation-1/students", {
      userId: "organisation-admin",
    });
    assert.equal(inactiveMembership.status, 403);
    database.memberships[0].status = "ACTIVE";

    database.inactiveUsers.push("organisation-admin");
    const inactiveUser = await request("/test/organisation/organisation-1/students", {
      userId: "organisation-admin",
    });
    assert.equal(inactiveUser.status, 403);
    database.inactiveUsers = database.inactiveUsers.filter((id) => id !== "organisation-admin");
  });

  await t.test("organisation panel access is independent of subscription plans", async () => {
    const grantedBefore = database.rolePermissions.length;

    // Subscription state must not gate panel access: cancelled, panel-less and
    // expired subscriptions all leave Organisation Admin access intact.
    database.subscriptions[0].status = "CANCELLED";
    const cancelled = await request("/test/organisation/organisation-1/students", {
      userId: "organisation-admin",
    });
    assert.equal(cancelled.status, 204);

    database.subscriptions[0].status = "ACTIVE";
    database.subscriptions[0].plan.includedPanels = ["student"];
    const panelExcluded = await request("/test/organisation/organisation-1/students", {
      userId: "organisation-admin",
    });
    assert.equal(panelExcluded.status, 204);
    database.subscriptions[0].plan.includedPanels = ["organisation_admin"];

    database.subscriptions[0].endsAt = new Date(Date.now() - 1000);
    const expired = await request("/test/organisation/organisation-1/students", {
      userId: "organisation-admin",
    });
    assert.equal(expired.status, 204);
    database.subscriptions[0].endsAt = new Date(Date.now() + 86400000);

    // Organisation status still gates access: a non-ACTIVE organisation is denied.
    database.organisations[0].status = "SUSPENDED";
    const suspended = await request("/test/organisation/organisation-1/students", {
      userId: "organisation-admin",
    });
    assert.equal(suspended.status, 403);
    database.organisations[0].status = "ACTIVE";
    const restored = await request("/test/organisation/organisation-1/students", {
      userId: "organisation-admin",
    });
    assert.equal(restored.status, 204);

    // RolePermission records are never modified by these checks.
    assert.equal(database.rolePermissions.length, grantedBefore);
  });

  await t.test("authenticated users can read their own effective permissions", async () => {
    const anonymous = await request("/api/permissions/me");
    assert.equal(anonymous.status, 401);

    // After the earlier subtests, LEARNER has only learner.dashboard.view.
    const learner = await request("/api/permissions/me", { userId: "learner" });
    const learnerBody = await learner.json();
    assert.equal(learner.status, 200);
    assert.deepEqual(learnerBody.roles, ["LEARNER"]);
    assert.deepEqual(learnerBody.permissions, ["learner.dashboard.view"]);
    assert.deepEqual(learnerBody.permissionsByRole.LEARNER, ["learner.dashboard.view"]);

    // SUPER_ADMIN is not a managed role -> empty permission set.
    const admin = await request("/api/permissions/me", { userId: "super-admin" });
    const adminBody = await admin.json();
    assert.equal(admin.status, 200);
    assert.deepEqual(adminBody.roles, []);
    assert.deepEqual(adminBody.permissions, []);
  });

  await t.test("disabled role permission denies access even with entitlement", async () => {
    const permissionKeys = database.rolePermissions
      .filter((grant) => grant.role === "ORGANISATION_ADMIN")
      .map((grant) => grant.permissionKey);
    await request("/api/permissions/roles/ORGANISATION_ADMIN", {
      userId: "super-admin",
      method: "PUT",
      body: { permissionKeys: permissionKeys.filter((key) => key !== "organisation.students.view") },
    });

    const denied = await request("/test/organisation/organisation-1/students", {
      userId: "organisation-admin",
    });
    assert.equal(denied.status, 403);

    await request("/api/permissions/roles/ORGANISATION_ADMIN", {
      userId: "super-admin",
      method: "PUT",
      body: { permissionKeys },
    });
    const restored = await request("/test/organisation/organisation-1/students", {
      userId: "organisation-admin",
    });
    assert.equal(restored.status, 204);
  });
});
