# Role permission contract & portal integration guide

Permission keys are stable, namespaced action identifiers defined in
`permissionCatalog.js`. Add new keys deliberately and keep existing keys when
future panel APIs adopt them. The `RolePermission` table stores granted keys;
missing rows mean denied.

The managed roles and initial scopes are:

- `ORGANISATION_ADMIN` (`organisation` scope):
  `organisation.dashboard.view`, `organisation.profile.view`,
  `organisation.profile.edit`, `organisation.students.view`,
  `organisation.students.create`, `organisation.students.edit`,
  `organisation.students.manage`, `organisation.teachers.view`,
  `organisation.teachers.create`, `organisation.teachers.edit`,
  `organisation.teachers.manage`, `organisation.courses.view`,
  `organisation.learning_activity.view`, `organisation.reports.view`,
  `organisation.reports.export`, `organisation.settings.manage`.
- `LEARNER` (`own` scope):
  `learner.dashboard.view`, `learner.courses.view`, `learner.courses.access`,
  `learner.courses.enrol`, `learner.courses.purchase`,
  `learner.materials.access`, `learner.assessments.take`,
  `learner.results.view`, `learner.progress.view`, `learner.profile.manage`.
- `INSTRUCTOR` (`own` scope):
  `instructor.dashboard.view`, `instructor.courses.create`,
  `instructor.courses.edit`, `instructor.content.manage`,
  `instructor.courses.submit_for_approval`,
  `instructor.courses.status.view`, `instructor.analytics.view`,
  `instructor.earnings.view`, `instructor.profile.manage`.

`permissionCatalog.js` is the source of truth for labels, descriptions, scopes,
validation and defaults. The key strings above form the integration contract.

Permission management is intentionally limited to the three managed roles.
`STUDENT`, `TEACHER`, and `SUPER_ADMIN` remain outside this permission editor;
Super Admin access continues to be enforced by the existing role middleware.
Subscription entitlements are a separate authorization input and are not
stored as role permissions.

---

## 1. Fetching effective permissions after login

Any authenticated user can read their own effective permissions:

```
GET /api/permissions/me
Authorization: Bearer <nexora_token>
```

Response:

```json
{
  "roles": ["LEARNER"],
  "permissions": ["learner.dashboard.view", "learner.courses.view"],
  "permissionsByRole": {
    "LEARNER": ["learner.dashboard.view", "learner.courses.view"]
  }
}
```

- `roles` contains only managed roles (`ORGANISATION_ADMIN`, `LEARNER`,
  `INSTRUCTOR`). `SUPER_ADMIN` and unmanaged roles return empty arrays.
- `permissions` is the flat union of granted keys across all the user's
  managed role assignments — use this for UI checks.
- `permissionsByRole` is available when a screen needs per-role detail.
- Call this **after login** and store the result in your portal's auth state
  (e.g. beside the user/roles you already keep). Re-fetch on app start and
  whenever the user re-logs in. There is no caching layer on the backend —
  every call and every `requirePermission` check reads the current
  `RolePermission` rows, so revocations take effect immediately on the next
  request.

Frontend permission checks are **advisory only**. The backend re-validates
every request, so a stale or tampered frontend state can never grant access.

## 2. Using permission keys in portal UI

Use the returned `permissions` array (or a `Set`/`includes` helper) to gate:

- **Sidebar / navigation items** — render an item only if its required key is
  present, e.g. show "My Courses" only when `learner.courses.view` is granted.
- **Routes** — wrap each portal route in a guard component that checks the
  required key; on failure render an access-denied message or redirect to the
  portal home. Direct URL navigation must hit this same check.
- **Action buttons** — hide or disable create/edit/delete/submit/export
  buttons unless the matching key (`*.create`, `*.edit`, `*.manage`,
  `*.export`, `*.submit_for_approval`, …) is granted.

Example helper:

```js
const can = (key) => permissions.includes(key)

// route guard
{can('learner.courses.enrol') && <Route path="/enrol" element={<EnrolPage />} />}

// button
{can('instructor.courses.create') && <button onClick={openCreate}>New course</button>}
```

Do not hardcode role-name checks (`role === 'LEARNER'`) for feature gating —
permissions can be revoked per role at any time by Super Admin.

## 3. Protecting backend routes with `requirePermission`

Pattern (see `backend/routes/instructorRoutes.js` for the reference
implementation):

```js
const requirePermission = require("../middleware/permissionMiddleware");

router.get(
  "/courses",
  requirePermission("learner.courses.view", ownScope),
  controller.listMyCourses,
);
```

Rules:

- Keep the existing `authenticateToken` and `authorizeRoles(...)` guards —
  `requirePermission` runs **after** them.
- Apply the permission to **each relevant route individually** (read, create,
  update, delete get their own key). Do not wrap a whole router in one
  permission unless every route genuinely shares it.
- Deny-by-default is built in: a missing `RolePermission` row, missing role
  assignment, inactive account, or failed scope check all return `403`;
  missing authentication returns `401`.
- Never trust permission or ownership values from the request body — the
  scope resolver must derive them from the authenticated user and persisted
  data (see section 4).

## 4. Organisation scope

Permissions with `scope: "organisation"` require the resolver to return the
**target organisation's ID**, and the middleware then verifies all of:

1. the authenticated user has an `ACTIVE` `OrganisationMembership` in that
   organisation,
2. the membership carries an `ORGANISATION_ADMIN` role assignment,
3. the organisation has an `ACTIVE` subscription whose plan is `ACTIVE` and
   whose `includedPanels` contains `organisation_admin`,
4. the role permission grant exists.

Correct resolver — resolve the org from the resource being accessed, not
from client input alone:

```js
// Route param identifying the resource -> look up its organisationId server-side
const courseScope = async (req) => {
  const course = await prisma.course.findUnique({
    where: { id: req.params.id },
    select: { organisationId: true },
  });
  return { organisationId: course?.organisationId };
};

router.get("/org-courses/:id", requirePermission("organisation.courses.view", courseScope), handler);
```

If the resource doesn't exist or has no organisation, return
`{ organisationId: undefined }` — the middleware denies with `403`. A user can
therefore never reach another organisation's data by guessing an ID.

`scope: "own"` permissions compare the resolved owner against
`req.user.userId`:

```js
const ownScope = async (req) => ({ ownerUserId: req.user.userId });
// or resolve the real owner of the target record:
const ownCourseScope = async (req) => {
  const course = await prisma.course.findUnique({ where: { id: req.params.id }, select: { instructorId: true } });
  return { ownerUserId: course?.instructorId };
};
```

## 5. Role permissions vs subscription entitlements

These are two independent layers. Effective access is:

```
Authentication + Role Permission grant + Subscription Entitlement + Membership/Ownership
```

- A granted permission does **not** bypass a missing subscription — for
  `organisation`-scoped permissions the middleware denies when the
  subscription is expired/cancelled, the plan lacks the
  `organisation_admin` panel, or the plan itself is inactive.
- An active subscription does **not** grant permissions — the
  `RolePermission` row must still exist.
- Scheduled downgrades (`pendingPlanId`) keep current entitlements until
  renewal; upgrades apply after the existing verified-payment flow.
- `LEARNER` and `INSTRUCTOR` permissions are `own`-scope and are **never**
  subscription-gated — do not add organisation subscription checks to
  individual learner/instructor routes.
- Super Admin changing subscription plans must never modify
  `RolePermission` rows; the two systems stay separate by design.

## 6. Testing permission denial and revocation

Backend tests mock Prisma via `Module._load` interception — follow the
pattern in `backend/test/rolePermissions.test.js`, which spins up a real
Express app with the actual middleware and JWT auth.

Cover at minimum:

- **Enabled permission allows access** → expect `2xx`.
- **Disabled permission denies access** → revoke via
  `PUT /api/permissions/roles/:role` as SUPER_ADMIN, then expect `403`;
  restore afterwards.
- **Missing permission denies access** → fresh role/user with no grant → `403`.
- **Unauthenticated** → no token → `401`; non-admin on admin endpoints → `403`.
- **Organisation isolation** → user with membership in org A requesting org B
  resources → `403`.
- **Ownership isolation** → learner/instructor accessing another user's
  record → `403`.
- **Entitlement interaction** → cancel/expire the subscription or remove the
  plan panel → `403` even with the grant present; `RolePermission` rows must
  remain unchanged.
- **Revocation propagation** → after a permission update, the very next
  request must reflect it (no caching exists; if you add caching, invalidate
  on `ROLE_PERMISSIONS_UPDATED`).

Run the suite with `npm test` in `backend/` (`node --test`).
