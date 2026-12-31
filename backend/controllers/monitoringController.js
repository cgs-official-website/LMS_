const prisma = require("../prisma");

const DAY_MS = 24 * 60 * 60 * 1000;
const EXPIRY_WARNING_DAYS = 30;
const PENDING_ORG_WARNING_DAYS = 14;
const CAPACITY_WARNING_RATIO = 0.8;

const daysUntil = (date) => Math.ceil((new Date(date).getTime() - Date.now()) / DAY_MS);
const daysSince = (date) => Math.floor((Date.now() - new Date(date).getTime()) / DAY_MS);

function subscriptionMetrics(subscription, plan) {
  if (!subscription) {
    return { hasSubscription: false };
  }
  const endsAt = subscription.endsAt ? new Date(subscription.endsAt) : null;
  const daysToExpiry = endsAt ? daysUntil(endsAt) : null;
  return {
    hasSubscription: true,
    id: subscription.id,
    status: subscription.status,
    planName: plan?.name || "Unknown plan",
    planId: subscription.planId,
    startsAt: subscription.startsAt,
    endsAt: subscription.endsAt,
    daysToExpiry,
    expired: subscription.status === "EXPIRED" || (endsAt && endsAt.getTime() < Date.now()),
    expiringSoon: daysToExpiry !== null && daysToExpiry >= 0 && daysToExpiry <= EXPIRY_WARNING_DAYS,
    seatsAllocated: subscription.seatsAllocated ?? plan?.maxSeats ?? null,
    planMaxSeats: plan?.maxSeats ?? null,
    storageLimitGb: plan?.storageLimitGb ?? null,
    pendingPlanName: subscription.pendingPlan?.name || null,
    customQuote: plan?.customQuote ?? null,
    price: plan && !plan.customQuote ? Number(plan.price) : null,
    currency: plan?.currency || "INR",
    billingPeriod: plan?.billingPeriod || null,
  };
}

function buildAlerts({ org, sub, capacityUsed, recentPayments, auditLast30 }) {
  const alerts = [];
  const push = (severity, code, message, recommendation) =>
    alerts.push({ severity, code, message, recommendation });

  if (org.status === "PENDING" && daysSince(org.createdAt) > PENDING_ORG_WARNING_DAYS) {
    push("warning", "ORG_PENDING_REVIEW", `Organisation has been pending for ${daysSince(org.createdAt)} days without activation.`, "Review the organisation application and subscription payment status.");
  }
  if (org.status === "SUSPENDED" || org.status === "INACTIVE") {
    push("critical", "ORG_NOT_ACTIVE", `Organisation status is ${org.status}.`, "Verify the reason for suspension and resolve any outstanding issues before reactivation.");
  }

  if (!sub.hasSubscription) {
    push("warning", "NO_SUBSCRIPTION", "No subscription record exists for this organisation.", "Confirm whether a subscription should be created or the organisation is still onboarding.");
  } else {
    if (sub.expired || sub.status === "EXPIRED") {
      push("critical", "SUBSCRIPTION_EXPIRED", `Subscription (${sub.planName}) has expired.`, "Contact the organisation about renewal before access is disrupted.");
    } else if (sub.expiringSoon) {
      push("warning", "SUBSCRIPTION_EXPIRING", `Subscription (${sub.planName}) expires in ${sub.daysToExpiry} days.`, "Reach out about renewal and confirm the payment is scheduled.");
    }
    if (sub.status === "PENDING") {
      push("warning", "SUBSCRIPTION_PENDING", `Subscription (${sub.planName}) is awaiting activation/payment verification.`, "Verify the subscription payment to activate the organisation.");
    }
    if (sub.status === "SUSPENDED") {
      push("critical", "SUBSCRIPTION_SUSPENDED", `Subscription (${sub.planName}) is suspended.`, "Investigate the suspension reason and resolve billing or policy issues.");
    }
    if (capacityUsed !== null && sub.seatsAllocated && capacityUsed > sub.seatsAllocated) {
      push("critical", "CAPACITY_EXCEEDED", `Student count (${capacityUsed}) exceeds the allocated capacity (${sub.seatsAllocated}).`, "Review the subscription capacity — an upgrade may be required at renewal.");
    } else if (capacityUsed !== null && sub.seatsAllocated && capacityUsed / sub.seatsAllocated >= CAPACITY_WARNING_RATIO) {
      push("warning", "CAPACITY_NEAR_LIMIT", `Student count (${capacityUsed}) is at ${Math.round((capacityUsed / sub.seatsAllocated) * 100)}% of allocated capacity (${sub.seatsAllocated}).`, "Plan for a capacity upgrade before the limit is reached.");
    }
  }

  const failedPayment = recentPayments.find((p) => p.status === "FAILED");
  if (failedPayment) {
    push("warning", "PAYMENT_FAILED", `Latest subscription payment of ₹${Number(failedPayment.amount).toLocaleString("en-IN")} failed.`, "Follow up with the organisation to complete payment verification.");
  }
  const pendingPayment = recentPayments.find((p) => p.status === "PENDING" && daysSince(p.createdAt) > 3);
  if (pendingPayment && !failedPayment) {
    push("information", "PAYMENT_PENDING", "A subscription payment has been pending for more than 3 days.", "Check payment verification status with the finance process.");
  }

  if (auditLast30 > 50) {
    push("information", "HIGH_AUDIT_ACTIVITY", `${auditLast30} audit events recorded in the last 30 days.`, "Review recent administrative activity for unusual changes.");
  }

  return alerts;
}

function healthFrom(alerts) {
  if (alerts.some((a) => a.severity === "critical")) return "critical";
  if (alerts.some((a) => a.severity === "warning")) return "warning";
  if (alerts.some((a) => a.severity === "information")) return "information";
  return "healthy";
}

async function loadMonitoringData() {
  const organisations = await prisma.organisation.findMany({
    include: {
      memberships: {
        include: {
          user: { select: { id: true, name: true, email: true, isActive: true, createdAt: true } },
          roleAssignments: { select: { role: true } },
        },
      },
      subscriptions: {
        orderBy: { createdAt: "desc" },
        include: {
          plan: true,
          pendingPlan: { select: { id: true, name: true } },
          payments: { orderBy: { createdAt: "desc" }, take: 5, select: { id: true, status: true, amount: true, currency: true, createdAt: true, type: true } },
          history: { orderBy: { createdAt: "desc" }, take: 10 },
        },
      },
      _count: { select: { memberships: true, courses: true, payments: true, supportTickets: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const orgIds = organisations.map((org) => org.id);

  const [purchases, attempts, auditLogs, tickets] = await Promise.all([
    prisma.coursePurchase.findMany({
      where: { course: { organisationId: { in: orgIds } } },
      select: { status: true, amount: true, createdAt: true, course: { select: { organisationId: true } } },
    }),
    prisma.assessmentAttempt.findMany({
      where: { assessment: { course: { organisationId: { in: orgIds } } } },
      select: {
        status: true, score: true, submittedAt: true,
        assessment: { select: { course: { select: { organisationId: true } } } },
      },
    }),
    prisma.auditLog.findMany({
      where: { organisationId: { in: orgIds } },
      select: { organisationId: true, action: true, createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 2000,
    }),
    prisma.supportTicket.findMany({
      where: { organisationId: { in: orgIds } },
      select: { organisationId: true, status: true },
    }),
  ]);

  const purchasesByOrg = {};
  for (const purchase of purchases) {
    const id = purchase.course?.organisationId;
    if (!id) continue;
    const bucket = (purchasesByOrg[id] ||= { total: 0, succeeded: 0, revenue: 0, pending: 0 });
    bucket.total += 1;
    if (purchase.status === "SUCCEEDED") {
      bucket.succeeded += 1;
      bucket.revenue += Number(purchase.amount) || 0;
    } else if (purchase.status === "PENDING") {
      bucket.pending += 1;
    }
  }

  const attemptsByOrg = {};
  for (const attempt of attempts) {
    const id = attempt.assessment?.course?.organisationId;
    if (!id) continue;
    const bucket = (attemptsByOrg[id] ||= { total: 0, submitted: 0, graded: 0, scoreSum: 0, scoreCount: 0 });
    bucket.total += 1;
    if (attempt.status === "SUBMITTED" || attempt.status === "GRADED") bucket.submitted += 1;
    if (attempt.status === "GRADED" && attempt.score !== null) {
      bucket.graded += 1;
      bucket.scoreSum += Number(attempt.score) || 0;
      bucket.scoreCount += 1;
    }
  }

  const auditByOrg = {};
  for (const log of auditLogs) {
    const id = log.organisationId;
    if (!id) continue;
    const bucket = (auditByOrg[id] ||= { last30: 0, latest: null });
    if (daysSince(log.createdAt) <= 30) bucket.last30 += 1;
    if (!bucket.latest) bucket.latest = log;
  }

  const ticketsByOrg = {};
  for (const ticket of tickets) {
    const bucket = (ticketsByOrg[ticket.organisationId] ||= { total: 0, open: 0 });
    bucket.total += 1;
    if (["OPEN", "IN_PROGRESS", "REOPENED"].includes(ticket.status)) bucket.open += 1;
  }

  const thirtyDaysAgo = new Date(Date.now() - 30 * DAY_MS);

  return organisations.map((org) => {
    const subscription = org.subscriptions[0] || null;
    const sub = subscriptionMetrics(subscription, subscription?.plan);
    const memberships = org.memberships || [];

    const roleCounts = { ORGANISATION_ADMIN: 0, TEACHER: 0, STUDENT: 0 };
    let activeMembers = 0;
    let recentJoiners = 0;
    for (const membership of memberships) {
      if (membership.status === "ACTIVE") activeMembers += 1;
      if (membership.joinedAt && new Date(membership.joinedAt) >= thirtyDaysAgo) recentJoiners += 1;
      for (const assignment of membership.roleAssignments || []) {
        if (roleCounts[assignment.role] !== undefined) roleCounts[assignment.role] += 1;
      }
    }

    const students = roleCounts.STUDENT;
    const capacityUsed = students;
    const capacityRatio = sub.seatsAllocated ? students / sub.seatsAllocated : null;

    const purchaseStats = purchasesByOrg[org.id] || { total: 0, succeeded: 0, revenue: 0, pending: 0 };
    const attemptStats = attemptsByOrg[org.id] || { total: 0, submitted: 0, graded: 0, scoreSum: 0, scoreCount: 0 };
    const auditStats = auditByOrg[org.id] || { last30: 0, latest: null };
    const ticketStats = ticketsByOrg[org.id] || { total: 0, open: 0 };

    const admins = memberships
      .filter((m) => (m.roleAssignments || []).some((r) => r.role === "ORGANISATION_ADMIN"))
      .map((m) => ({ id: m.user?.id, name: m.user?.name, email: m.user?.email }))
      .slice(0, 5);

    const recentPayments = (subscription?.payments || []).map((p) => ({
      id: p.id, status: p.status, amount: Number(p.amount), currency: p.currency, createdAt: p.createdAt, type: p.type,
    }));

    const alerts = buildAlerts({
      org,
      sub,
      capacityUsed,
      recentPayments,
      auditLast30: auditStats.last30,
    });
    const health = healthFrom(alerts);

    return {
      id: org.id,
      name: org.name,
      type: org.type,
      email: org.email,
      phone: org.phone,
      registrationNumber: org.registrationNumber,
      address: org.address,
      status: org.status,
      enabledPanels: org.enabledPanels || [],
      createdAt: org.createdAt,
      ageDays: daysSince(org.createdAt),
      admins,
      subscription: sub,
      users: {
        total: memberships.length,
        active: activeMembers,
        byRole: roleCounts,
        joinedLast30Days: recentJoiners,
        storageTracked: false,
      },
      capacity: {
        students,
        allocated: sub.seatsAllocated,
        usageRatio: capacityRatio,
        remaining: sub.seatsAllocated !== null ? Math.max(0, sub.seatsAllocated - students) : null,
        storageLimitGb: sub.storageLimitGb,
        storageUsedGb: null,
        storageAvailable: false,
      },
      learning: {
        courses: org._count?.courses ?? 0,
        coursePurchases: purchaseStats,
        assessmentAttempts: {
          total: attemptStats.total,
          submitted: attemptStats.submitted,
          avgScore: attemptStats.scoreCount ? Math.round((attemptStats.scoreSum / attemptStats.scoreCount) * 10) / 10 : null,
        },
      },
      activity: {
        auditEventsLast30Days: auditStats.last30,
        latestAuditAction: auditStats.latest?.action || null,
        latestAuditAt: auditStats.latest?.createdAt || null,
        openSupportTickets: ticketStats.open,
        totalSupportTickets: ticketStats.total,
        note: "Per-user login tracking is not recorded; activity is derived from audit events, support tickets and learning records.",
      },
      alerts,
      health,
    };
  });
}

const summarise = (monitoring) => {
  const summary = {
    total: monitoring.length,
    active: 0,
    pending: 0,
    inactive: 0,
    suspended: 0,
    healthy: 0,
    warning: 0,
    critical: 0,
    information: 0,
    expiringSoon: 0,
    expiredSubscriptions: 0,
    totalStudents: 0,
    totalCourses: 0,
    openTickets: 0,
  };
  for (const org of monitoring) {
    if (org.status === "ACTIVE") summary.active += 1;
    if (org.status === "PENDING") summary.pending += 1;
    if (org.status === "INACTIVE") summary.inactive += 1;
    if (org.status === "SUSPENDED") summary.suspended += 1;
    summary[org.health] = (summary[org.health] || 0) + 1;
    if (org.subscription?.expiringSoon) summary.expiringSoon += 1;
    if (org.subscription?.expired) summary.expiredSubscriptions += 1;
    summary.totalStudents += org.users.byRole.STUDENT || 0;
    summary.totalCourses += org.learning.courses || 0;
    summary.openTickets += org.activity.openSupportTickets || 0;
  }
  return summary;
};

const listMonitoring = async (req, res) => {
  try {
    const monitoring = await loadMonitoringData();
    return res.json({ summary: summarise(monitoring), organisations: monitoring });
  } catch (error) {
    console.error("Organisation monitoring failed:", error);
    return res.status(500).json({ message: "Failed to load organisation monitoring data" });
  }
};

const ORG_INCLUDE_DETAIL = {
  memberships: {
    include: {
      user: { select: { id: true, name: true, email: true, isActive: true, createdAt: true, phone: true } },
      roleAssignments: { select: { role: true } },
    },
  },
  subscriptions: {
    orderBy: { createdAt: "desc" },
    include: {
      plan: { include: { courses: { where: { course: { status: "PUBLISHED" } }, include: { course: { select: { id: true, title: true } } } } } },
      pendingPlan: { select: { id: true, name: true } },
      payments: { orderBy: { createdAt: "desc" }, select: { id: true, status: true, amount: true, currency: true, type: true, createdAt: true, invoiceReference: true } },
      history: { orderBy: { createdAt: "desc" }, take: 20, include: { changedBy: { select: { name: true, email: true } } } },
    },
  },
  courses: {
    select: {
      id: true, title: true, status: true, category: true, createdAt: true,
      _count: { select: { purchases: true, contents: true, assessments: true } },
    },
    orderBy: { createdAt: "desc" },
  },
  payments: {
    where: { type: "ORGANISATION_SUBSCRIPTION" },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, status: true, amount: true, currency: true, type: true, createdAt: true, invoiceReference: true, subscriptionId: true },
  },
  supportTickets: {
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, ticketNumber: true, subject: true, status: true, priority: true, createdAt: true },
  },
  applications: {
    orderBy: { createdAt: "desc" },
    take: 5,
    select: { id: true, status: true, createdAt: true, reviewedAt: true },
  },
};

const getMonitoringDetail = async (req, res) => {
  try {
    const org = await prisma.organisation.findUnique({
      where: { id: req.params.id },
      include: ORG_INCLUDE_DETAIL,
    });
    if (!org) return res.status(404).json({ message: "Organisation not found" });

    const [auditLogs, purchaseRows, attemptRows] = await Promise.all([
      prisma.auditLog.findMany({
        where: { organisationId: org.id },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: { actor: { select: { name: true, email: true } }, targetUser: { select: { name: true, email: true } } },
      }),
      prisma.coursePurchase.findMany({
        where: { course: { organisationId: org.id } },
        select: { status: true, amount: true, createdAt: true, courseId: true },
        orderBy: { createdAt: "desc" },
        take: 200,
      }),
      prisma.assessmentAttempt.findMany({
        where: { assessment: { course: { organisationId: org.id } } },
        select: { status: true, score: true, submittedAt: true, assessment: { select: { title: true } } },
        orderBy: { submittedAt: "desc" },
        take: 200,
      }),
    ]);

    // Monthly membership growth — real joinedAt buckets, last 6 months.
    const monthlyGrowth = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const count = org.memberships.filter((m) => {
        const d = new Date(m.joinedAt);
        return d >= start && d < end;
      }).length;
      monthlyGrowth.push({
        month: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`,
        members: count,
      });
    }

    const roleCounts = { ORGANISATION_ADMIN: 0, TEACHER: 0, STUDENT: 0 };
    const statusCounts = { ACTIVE: 0, INACTIVE: 0, SUSPENDED: 0 };
    let activeMembers = 0;
    for (const m of org.memberships) {
      if (m.status === "ACTIVE") activeMembers += 1;
      statusCounts[m.status] = (statusCounts[m.status] || 0) + 1;
      for (const r of m.roleAssignments || []) {
        if (roleCounts[r.role] !== undefined) roleCounts[r.role] += 1;
      }
    }

    const subscription = org.subscriptions[0] || null;
    const sub = subscriptionMetrics(subscription, subscription?.plan);
    const students = roleCounts.STUDENT;
    const capacityUsed = students;
    const recentPayments = (subscription?.payments || []).map((p) => ({
      id: p.id, status: p.status, amount: Number(p.amount), currency: p.currency, createdAt: p.createdAt, type: p.type,
    }));
    const alerts = buildAlerts({
      org,
      sub,
      capacityUsed,
      recentPayments,
      auditLast30: auditLogs.filter((l) => daysSince(l.createdAt) <= 30).length,
    });

    const purchaseStats = { total: purchaseRows.length, succeeded: 0, revenue: 0, pending: 0 };
    for (const p of purchaseRows) {
      if (p.status === "SUCCEEDED") { purchaseStats.succeeded += 1; purchaseStats.revenue += Number(p.amount) || 0; }
      else if (p.status === "PENDING") purchaseStats.pending += 1;
    }
    const graded = attemptRows.filter((a) => a.status === "GRADED" && a.score !== null);
    const assessmentStats = {
      total: attemptRows.length,
      submitted: attemptRows.filter((a) => a.status === "SUBMITTED" || a.status === "GRADED").length,
      graded: graded.length,
      avgScore: graded.length ? Math.round((graded.reduce((s, a) => s + Number(a.score), 0) / graded.length) * 10) / 10 : null,
      recent: attemptRows.slice(0, 10).map((a) => ({
        assessment: a.assessment?.title, status: a.status, score: a.score, submittedAt: a.submittedAt,
      })),
    };

    return res.json({
      organisation: {
        id: org.id,
        name: org.name,
        type: org.type,
        email: org.email,
        phone: org.phone,
        registrationNumber: org.registrationNumber,
        address: org.address,
        status: org.status,
        enabledPanels: org.enabledPanels || [],
        createdAt: org.createdAt,
        updatedAt: org.updatedAt,
        admins: org.memberships
          .filter((m) => (m.roleAssignments || []).some((r) => r.role === "ORGANISATION_ADMIN"))
          .map((m) => ({ id: m.user?.id, name: m.user?.name, email: m.user?.email, isActive: m.user?.isActive })),
      },
      subscription: {
        ...sub,
        history: (subscription?.history || []).map((h) => ({
          id: h.id, status: h.status, note: h.note, createdAt: h.createdAt,
          changedBy: h.changedBy ? `${h.changedBy.name} (${h.changedBy.email})` : null,
        })),
        payments: org.payments,
        pendingPlanName: subscription?.pendingPlan?.name || null,
        includedCourses: (subscription?.plan?.courses || []).map((c) => c.course).filter(Boolean),
      },
      users: {
        total: org.memberships.length,
        active: activeMembers,
        byRole: roleCounts,
        byStatus: statusCounts,
        monthlyGrowth,
        members: org.memberships
          .slice()
          .sort((a, b) => new Date(b.joinedAt) - new Date(a.joinedAt))
          .slice(0, 100)
          .map((m) => ({
            id: m.user?.id,
            name: m.user?.name,
            email: m.user?.email,
            isActive: m.user?.isActive,
            status: m.status,
            roles: (m.roleAssignments || []).map((r) => r.role),
            joinedAt: m.joinedAt,
          })),
      },
      capacity: {
        students,
        allocated: sub.seatsAllocated,
        usageRatio: sub.seatsAllocated ? students / sub.seatsAllocated : null,
        remaining: sub.seatsAllocated !== null ? Math.max(0, sub.seatsAllocated - students) : null,
        storageLimitGb: sub.storageLimitGb,
        storageUsedGb: null,
        storageAvailable: false,
        storageNote: "Storage consumption is not currently metered per organisation. The configured storageLimitGb is shown as the plan entitlement; usage tracking will appear here once metering is enabled.",
      },
      learning: {
        courses: org.courses.map((c) => ({
          id: c.id, title: c.title, status: c.status, category: c.category, createdAt: c.createdAt,
          purchases: c._count?.purchases ?? 0, contents: c._count?.contents ?? 0, assessments: c._count?.assessments ?? 0,
        })),
        coursePurchases: purchaseStats,
        assessments: assessmentStats,
      },
      activity: {
        auditEvents: auditLogs.map((l) => ({
          id: l.id, action: l.action, resourceType: l.resourceType, resourceId: l.resourceId,
          actor: l.actor ? `${l.actor.name} (${l.actor.email})` : "System",
          targetUser: l.targetUser ? `${l.targetUser.name} (${l.targetUser.email})` : null,
          createdAt: l.createdAt,
        })),
        auditEventsLast30Days: auditLogs.filter((l) => daysSince(l.createdAt) <= 30).length,
        openSupportTickets: org.supportTickets.filter((t) => ["OPEN", "IN_PROGRESS", "REOPENED"].includes(t.status)).length,
        supportTickets: org.supportTickets,
        applications: org.applications,
        note: "Per-user login timestamps are not recorded, so last-active dates and feature-usage metrics are unavailable.",
      },
      alerts,
      health: healthFrom(alerts),
    });
  } catch (error) {
    console.error("Organisation monitoring detail failed:", error);
    return res.status(500).json({ message: "Failed to load organisation monitoring detail" });
  }
};

module.exports = { listMonitoring, getMonitoringDetail };
