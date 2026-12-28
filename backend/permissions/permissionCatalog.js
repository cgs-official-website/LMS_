const ROLE_PERMISSION_CATALOG = {
  ORGANISATION_ADMIN: {
    label: "Organisation Admin",
    permissions: [
      {
        key: "organisation.dashboard.view",
        label: "View organisation dashboard",
        description: "View dashboard information for an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.profile.view",
        label: "View organisation information",
        description: "View information for an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.profile.edit",
        label: "Edit organisation information",
        description: "Edit information for an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.students.view",
        label: "View students",
        description: "View students belonging to an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.students.create",
        label: "Create students",
        description: "Create students belonging to an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.students.edit",
        label: "Edit students",
        description: "Edit students belonging to an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.students.manage",
        label: "Manage students",
        description: "Perform permitted student-management actions within an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.teachers.view",
        label: "View teachers",
        description: "View teachers belonging to an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.teachers.create",
        label: "Create teachers",
        description: "Create teachers belonging to an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.teachers.edit",
        label: "Edit teachers",
        description: "Edit teachers belonging to an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.teachers.manage",
        label: "Manage teachers",
        description: "Perform permitted teacher-management actions within an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.courses.view",
        label: "View organisation courses",
        description: "View courses associated with an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.learning_activity.view",
        label: "View learning activity",
        description: "View learning activity for an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.reports.view",
        label: "View organisation reports",
        description: "View reports for an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.reports.export",
        label: "Export organisation reports",
        description: "Export reports for an assigned organisation.",
        scope: "organisation",
      },
      {
        key: "organisation.settings.manage",
        label: "Manage organisation settings",
        description: "Manage permitted settings for an assigned organisation.",
        scope: "organisation",
      },
    ],
  },
  LEARNER: {
    label: "Individual Learner",
    permissions: [
      {
        key: "learner.dashboard.view",
        label: "View personal dashboard",
        description: "View the authenticated learner's own dashboard.",
        scope: "own",
      },
      {
        key: "learner.courses.view",
        label: "View enrolled courses",
        description: "View courses in the authenticated learner's own enrolments.",
        scope: "own",
      },
      {
        key: "learner.courses.access",
        label: "Access enrolled courses",
        description: "Access course content for the authenticated learner's own enrolments.",
        scope: "own",
      },
      {
        key: "learner.courses.enrol",
        label: "Enrol in available courses",
        description: "Enrol the authenticated learner in an available individual course.",
        scope: "own",
      },
      {
        key: "learner.courses.purchase",
        label: "Purchase available courses",
        description: "Purchase an available individual course for the authenticated learner.",
        scope: "own",
      },
      {
        key: "learner.materials.access",
        label: "Access learning materials",
        description: "Access materials associated with the authenticated learner's courses.",
        scope: "own",
      },
      {
        key: "learner.assessments.take",
        label: "Take assigned assessments",
        description: "Take assessments assigned to the authenticated learner.",
        scope: "own",
      },
      {
        key: "learner.results.view",
        label: "View personal results",
        description: "View the authenticated learner's own assessment results.",
        scope: "own",
      },
      {
        key: "learner.progress.view",
        label: "View learning progress",
        description: "View the authenticated learner's own learning progress.",
        scope: "own",
      },
      {
        key: "learner.profile.manage",
        label: "Manage own profile",
        description: "View and update the authenticated learner's own profile.",
        scope: "own",
      },
    ],
  },
  INSTRUCTOR: {
    label: "Independent Instructor",
    permissions: [
      {
        key: "instructor.dashboard.view",
        label: "View instructor dashboard",
        description: "View the authenticated instructor's own dashboard.",
        scope: "own",
      },
      {
        key: "instructor.courses.create",
        label: "Create own courses",
        description: "Create courses owned by the authenticated instructor.",
        scope: "own",
      },
      {
        key: "instructor.courses.edit",
        label: "Edit own courses",
        description: "Edit courses owned by the authenticated instructor.",
        scope: "own",
      },
      {
        key: "instructor.content.manage",
        label: "Manage own course content",
        description: "Manage content belonging to the authenticated instructor's courses.",
        scope: "own",
      },
      {
        key: "instructor.courses.submit_for_approval",
        label: "Submit own courses for approval",
        description: "Submit courses owned by the authenticated instructor for approval.",
        scope: "own",
      },
      {
        key: "instructor.courses.status.view",
        label: "View own course status",
        description: "View approval and publication status for the authenticated instructor's courses.",
        scope: "own",
      },
      {
        key: "instructor.analytics.view",
        label: "View own course analytics",
        description: "View analytics for courses owned by the authenticated instructor.",
        scope: "own",
      },
      {
        key: "instructor.earnings.view",
        label: "View own earnings",
        description: "View earnings belonging to the authenticated instructor.",
        scope: "own",
      },
      {
        key: "instructor.profile.manage",
        label: "Manage own profile",
        description: "View and update the authenticated instructor's own profile.",
        scope: "own",
      },
    ],
  },
};

const MANAGED_PERMISSION_ROLES = Object.keys(ROLE_PERMISSION_CATALOG);
const PERMISSION_DEFINITIONS = Object.entries(ROLE_PERMISSION_CATALOG)
  .flatMap(([role, definition]) => definition.permissions.map((permission) => ({
    ...permission,
    role,
  })));
const PERMISSION_BY_KEY = new Map(
  PERMISSION_DEFINITIONS.map((permission) => [permission.key, permission]),
);
const DEFAULT_PERMISSION_KEYS = Object.fromEntries(
  Object.entries(ROLE_PERMISSION_CATALOG).map(([role, definition]) => [
    role,
    definition.permissions.map((permission) => permission.key),
  ]),
);

module.exports = {
  DEFAULT_PERMISSION_KEYS,
  MANAGED_PERMISSION_ROLES,
  PERMISSION_BY_KEY,
  ROLE_PERMISSION_CATALOG,
};
