const prisma = require("../prisma");
const { sendTriggeredTemplateEmail } = require("./emailService");
const { notifySuperAdmins } = require("./platformNotifications");

// Sends subscription lifecycle emails (expiry reminder + ended notice) once per
// subscription per event. Delivery is deduplicated through AuditLog markers so
// the daily job is safe to re-run and safe across restarts.
const REMINDER_WINDOW_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const subscriptionInclude = {
  organisation: { select: { name: true, email: true } },
  plan: { select: { name: true } },
};

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString("en-IN") : "";

const markerExists = (action, subscriptionId) =>
  prisma.auditLog.findFirst({
    where: {
      action,
      resourceType: "OrganisationSubscription",
      resourceId: subscriptionId,
    },
    select: { id: true },
  });

const recordMarker = (action, subscription, extra = {}) =>
  prisma.auditLog.create({
    data: {
      action,
      resourceType: "OrganisationSubscription",
      resourceId: subscription.id,
      organisationId: subscription.organisationId,
      after: {
        endsAt: subscription.endsAt ? new Date(subscription.endsAt).toISOString() : null,
        ...extra,
      },
    },
  });

const runSubscriptionLifecycleEmails = async () => {
  const now = new Date();
  const reminderHorizon = new Date(now.getTime() + REMINDER_WINDOW_DAYS * DAY_MS);

  const candidates = await prisma.organisationSubscription.findMany({
    where: {
      status: "ACTIVE",
      endsAt: { not: null },
      organisation: { email: { not: null } },
    },
    include: subscriptionInclude,
  });

  for (const subscription of candidates) {
    const endsAt = new Date(subscription.endsAt);
    const variables = {
      organisationName: subscription.organisation?.name || "your organisation",
      planName: subscription.plan?.name || "your plan",
      endsAt: formatDate(subscription.endsAt),
    };

    try {
      if (endsAt > now && endsAt <= reminderHorizon) {
        if (!(await markerExists("SUBSCRIPTION_EXPIRY_REMINDER_SENT", subscription.id))) {
          const result = await sendTriggeredTemplateEmail({
            trigger: "ORGANISATION_SUBSCRIPTION_EXPIRY_REMINDER",
            recipientEmail: subscription.organisation.email,
            variables,
          });
          if (result.sent) {
            await recordMarker("SUBSCRIPTION_EXPIRY_REMINDER_SENT", subscription);
          }
        }
      } else if (endsAt <= now) {
        if (!(await markerExists("SUBSCRIPTION_EXPIRED_NOTICE_SENT", subscription.id))) {
          const result = await sendTriggeredTemplateEmail({
            trigger: "ORGANISATION_SUBSCRIPTION_EXPIRED",
            recipientEmail: subscription.organisation.email,
            variables,
          });
          if (result.sent) {
            await recordMarker("SUBSCRIPTION_EXPIRED_NOTICE_SENT", subscription);
            await notifySuperAdmins({
              title: "Organisation subscription ended",
              message: `${subscription.organisation?.name || "An organisation"} reached the end of its ${subscription.plan?.name || "selected"} subscription period.`,
              category: "SUBSCRIPTION",
              organisationId: subscription.organisationId,
            });
          }
        }
      }
    } catch (error) {
      console.error(`Subscription lifecycle email failed for ${subscription.id}:`, error.message);
    }
  }
};

// Runs once shortly after boot, then every 24 hours. Intervals are unref'd so
// they never keep the process alive during shutdown/tests.
const startSubscriptionLifecycleScheduler = () => {
  const bootTimer = setTimeout(() => {
    runSubscriptionLifecycleEmails().catch((error) =>
      console.error("Subscription lifecycle email run failed:", error.message)
    );
  }, 60 * 1000);
  bootTimer.unref?.();

  const interval = setInterval(() => {
    runSubscriptionLifecycleEmails().catch((error) =>
      console.error("Subscription lifecycle email run failed:", error.message)
    );
  }, DAY_MS);
  interval.unref?.();
};

module.exports = { runSubscriptionLifecycleEmails, startSubscriptionLifecycleScheduler };
