-- CreateTable
CREATE TABLE "RolePermission" (
    "id" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "permissionKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RolePermission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RolePermission_role_permissionKey_key" ON "RolePermission"("role", "permissionKey");

-- Seed the initial grants idempotently; later updates remain authoritative.
INSERT INTO "RolePermission" ("id", "role", "permissionKey")
SELECT md5(seed.role || ':' || seed.permission_key), seed.role::"Role", seed.permission_key
FROM (VALUES
    ('ORGANISATION_ADMIN', 'organisation.dashboard.view'),
    ('ORGANISATION_ADMIN', 'organisation.profile.view'),
    ('ORGANISATION_ADMIN', 'organisation.profile.edit'),
    ('ORGANISATION_ADMIN', 'organisation.students.view'),
    ('ORGANISATION_ADMIN', 'organisation.students.create'),
    ('ORGANISATION_ADMIN', 'organisation.students.edit'),
    ('ORGANISATION_ADMIN', 'organisation.students.manage'),
    ('ORGANISATION_ADMIN', 'organisation.teachers.view'),
    ('ORGANISATION_ADMIN', 'organisation.teachers.create'),
    ('ORGANISATION_ADMIN', 'organisation.teachers.edit'),
    ('ORGANISATION_ADMIN', 'organisation.teachers.manage'),
    ('ORGANISATION_ADMIN', 'organisation.courses.view'),
    ('ORGANISATION_ADMIN', 'organisation.learning_activity.view'),
    ('ORGANISATION_ADMIN', 'organisation.reports.view'),
    ('ORGANISATION_ADMIN', 'organisation.reports.export'),
    ('ORGANISATION_ADMIN', 'organisation.settings.manage'),
    ('LEARNER', 'learner.dashboard.view'),
    ('LEARNER', 'learner.courses.view'),
    ('LEARNER', 'learner.courses.access'),
    ('LEARNER', 'learner.courses.enrol'),
    ('LEARNER', 'learner.courses.purchase'),
    ('LEARNER', 'learner.materials.access'),
    ('LEARNER', 'learner.assessments.take'),
    ('LEARNER', 'learner.results.view'),
    ('LEARNER', 'learner.progress.view'),
    ('LEARNER', 'learner.profile.manage'),
    ('INSTRUCTOR', 'instructor.dashboard.view'),
    ('INSTRUCTOR', 'instructor.courses.create'),
    ('INSTRUCTOR', 'instructor.courses.edit'),
    ('INSTRUCTOR', 'instructor.content.manage'),
    ('INSTRUCTOR', 'instructor.courses.submit_for_approval'),
    ('INSTRUCTOR', 'instructor.courses.status.view'),
    ('INSTRUCTOR', 'instructor.analytics.view'),
    ('INSTRUCTOR', 'instructor.earnings.view'),
    ('INSTRUCTOR', 'instructor.profile.manage')
) AS seed(role, permission_key)
ON CONFLICT ("role", "permissionKey") DO NOTHING;
