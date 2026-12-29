
const prisma = require("../prisma");

const getDashboardStats = async (req, res) => {
  try {
    const now = new Date();
    const [
      totalUsers,
      totalOrganisations,
      activeOrganisations,
      activeUsers,
      totalCourses,
      activeCourses,
      instructors,
      activeSubscriptions,
      successfulPayments,
      recentActivity,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.organisation.count(),
      prisma.organisation.count({
        where: { status: "ACTIVE" },
      }),
      prisma.user.count({
        where: { isActive: true },
      }),
      prisma.course.count(),
      prisma.course.count({ where: { status: "PUBLISHED" } }),
      prisma.user.count({ where: { roles: { some: { role: "INSTRUCTOR" } } } }),
      prisma.organisationSubscription.count({
        where: { status: "ACTIVE", startsAt: { lte: now }, endsAt: { gt: now } },
      }),
      prisma.paymentTransaction.aggregate({
        where: { status: "SUCCEEDED" },
        _sum: { amount: true },
      }),
      prisma.auditLog.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          action: true,
          resourceType: true,
          createdAt: true,
        },
      }),
    ]);

    res.json({
      totalUsers,
      activeUsers,
      totalOrganisations,
      activeOrganisations,
      totalCourses,
      activeCourses,
      instructors,
      activeSubscriptions,
      totalRevenue: successfulPayments._sum.amount?.toString() || "0",
      recentActivity,
    });
  } catch (error) {
    console.error("DASHBOARD ERROR DETAILS:", error.message);
    console.error(error.stack);

    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = { getDashboardStats };
