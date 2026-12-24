const prisma = require("../prisma");

const checkOrganisationCourseEntitlement = async ({ userId, organisationId, courseId }) => {
  const organisation = await prisma.organisation.findUnique({
    where: { id: organisationId },
    select: { status: true },
  });
  if (!organisation || organisation.status !== "ACTIVE") {
    return { allowed: false, reason: "ACTIVE_ORGANISATION_REQUIRED" };
  }

  const membership = await prisma.organisationMembership.findFirst({
    where: {
      userId,
      organisationId,
      status: "ACTIVE",
      user: { isActive: true },
      roleAssignments: { some: { role: "STUDENT" } },
    },
    select: { id: true },
  });
  if (!membership) return { allowed: false, reason: "ACTIVE_STUDENT_MEMBERSHIP_REQUIRED" };

  const course = await prisma.course.findFirst({
    where: { id: courseId, status: "PUBLISHED" },
    select: { id: true, organisationId: true },
  });
  if (!course) return { allowed: false, reason: "ACTIVE_COURSE_ENTITLEMENT_REQUIRED" };

  const now = new Date();
  const subscriptions = await prisma.organisationSubscription.findMany({
    where: {
      organisationId,
      status: "ACTIVE",
      startsAt: { lte: now },
      endsAt: { gt: now },
      plan: { status: "ACTIVE" },
    },
    include: {
      plan: {
        select: {
          maxSeats: true,
          courses: { where: { courseId }, select: { id: true } },
        },
      },
    },
    orderBy: { endsAt: "desc" },
  });
  const subscription = subscriptions.find((item) =>
    course.organisationId === organisationId || item.plan.courses.length > 0,
  );
  if (!subscription) return { allowed: false, reason: "ACTIVE_COURSE_ENTITLEMENT_REQUIRED" };

  const seatLimit = subscription.seatsAllocated ?? subscription.plan.maxSeats;
  if (seatLimit !== null) {
    const activeStudentCount = await prisma.organisationMembership.count({
      where: {
        organisationId,
        status: "ACTIVE",
        roleAssignments: { some: { role: "STUDENT" } },
      },
    });
    if (activeStudentCount > seatLimit) return { allowed: false, reason: "SUBSCRIPTION_SEAT_LIMIT_REACHED" };
  }

  return { allowed: true, subscriptionId: subscription.id };
};

const checkIndividualCoursePurchase = async ({ userId, courseId }) => {
  const course = await prisma.course.findFirst({
    where: { id: courseId, status: "PUBLISHED", individualPurchaseEnabled: true },
    select: { id: true },
  });
  if (!course) return { allowed: false, reason: "COURSE_NOT_AVAILABLE_FOR_INDIVIDUAL_PURCHASE" };

  const purchase = await prisma.coursePurchase.findFirst({
    where: {
      learnerId: userId,
      courseId,
      status: "PAID",
      payments: { some: { status: "SUCCEEDED", type: "INDIVIDUAL_COURSE_PURCHASE" } },
    },
    select: { id: true },
  });
  return purchase
    ? { allowed: true, purchaseId: purchase.id }
    : { allowed: false, reason: "PAID_INDIVIDUAL_COURSE_PURCHASE_REQUIRED" };
};

module.exports = { checkOrganisationCourseEntitlement, checkIndividualCoursePurchase };
