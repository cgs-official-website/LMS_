const prisma = require("../prisma");
const { sendTriggeredTemplateEmail } = require("../services/emailService");

const fail = (res, error, message) => {
  console.error(message, error);
  return res.status(500).json({ message });
};
const text = (value) => typeof value === "string" && value.trim().length > 0;
const ownCourseScope = async (req) => {
  const courseId = req.params.id || req.body?.courseId;
  const course = await prisma.course.findFirst({
    where: { id: courseId, instructorId: req.user.userId },
    select: { instructorId: true },
  });
  return { ownerUserId: course?.instructorId };
};

const ownContentScope = async (req) => {
  const content = await prisma.courseContent.findFirst({
    where: { id: req.params.id, instructorId: req.user.userId },
    select: { instructorId: true },
  });
  return { ownerUserId: content?.instructorId };
};

const learnerCountsByCourse = async (courseIds, extraWhere = {}) => {
  if (courseIds.length === 0) return new Map();
  const grouped = await prisma.coursePurchase.groupBy({
    by: ["courseId"],
    where: {
      courseId: { in: courseIds },
      status: "PAID",
      ...extraWhere,
    },
    _count: { _all: true },
  });
  return new Map(grouped.map((row) => [row.courseId, row._count._all]));
};

const listMyCourses = async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      where: { instructorId: req.user.userId },
      include: {
        _count: { select: { contents: true, assessments: true, purchases: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    const paidLearners = await learnerCountsByCourse(
      courses.map((course) => course.id)
    );

    return res.json({
      courses: courses.map((course) => ({
        ...course,
        learnerCount: paidLearners.get(course.id) || 0,
      })),
    });
  } catch (error) {
    return fail(res, error, "Failed to fetch instructor courses");
  }
};

const createMyCourse = async (req, res) => {
  const { title } = req.body || {};
  if (!text(title)) return res.status(400).json({ message: "title is required" });
  const durationWeeks = req.body.durationWeeks == null ? null : Number(req.body.durationWeeks);
  const price = req.body.price == null || req.body.price === "" ? null : Number(req.body.price);
  if (durationWeeks !== null && (!Number.isInteger(durationWeeks) || durationWeeks < 1)) {
    return res.status(400).json({ message: "durationWeeks must be a positive whole number" });
  }
  if (price !== null && (!Number.isFinite(price) || price < 0)) {
    return res.status(400).json({ message: "price must be a non-negative number" });
  }
  if (req.body.individualPurchaseEnabled === true && (!Number.isFinite(price) || price <= 0)) {
    return res.status(400).json({ message: "An individually purchasable course requires a positive price" });
  }
  try {
    const course = await prisma.$transaction(async (tx) => {
      const created = await tx.course.create({
        data: {
          title: title.trim(),
          description: text(req.body.description) ? req.body.description.trim() : null,
          category: text(req.body.category) ? req.body.category.trim() : null,
          level: text(req.body.level) ? req.body.level.trim() : null,
          durationWeeks,
          price,
          individualPurchaseEnabled: req.body.individualPurchaseEnabled === true,
          instructorId: req.user.userId,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "INSTRUCTOR_COURSE_CREATED",
          resourceType: "Course",
          resourceId: created.id,
          after: { title: created.title, status: created.status },
          ipAddress: req.ip,
        },
      });
      return created;
    });
    return res.status(201).json({ message: "Course draft created", course });
  } catch (error) {
    return fail(res, error, "Failed to create course draft");
  }
};

const updateMyCourse = async (req, res) => {
  const body = req.body || {};
  const data = {};
  if ("title" in body) {
    if (!text(body.title)) return res.status(400).json({ message: "title cannot be empty" });
    data.title = body.title.trim();
  }
  for (const field of ["description", "category", "level"]) {
    if (field in body) data[field] = text(body[field]) ? body[field].trim() : null;
  }
  if ("durationWeeks" in body) {
    const value = body.durationWeeks == null ? null : Number(body.durationWeeks);
    if (value !== null && (!Number.isInteger(value) || value < 1)) return res.status(400).json({ message: "durationWeeks must be a positive whole number" });
    data.durationWeeks = value;
  }
  if ("price" in body) {
    const value = body.price == null || body.price === "" ? null : Number(body.price);
    if (value !== null && (!Number.isFinite(value) || value < 0)) return res.status(400).json({ message: "price must be a non-negative number" });
    data.price = value;
  }
  if ("individualPurchaseEnabled" in body) {
    if (typeof body.individualPurchaseEnabled !== "boolean") return res.status(400).json({ message: "individualPurchaseEnabled must be a boolean" });
    data.individualPurchaseEnabled = body.individualPurchaseEnabled;
  }
  if (Object.keys(data).length === 0) return res.status(400).json({ message: "No editable course fields were provided" });
  if (data.individualPurchaseEnabled && (data.price ?? null) === null) {
    return res.status(400).json({ message: "An individually purchasable course requires a positive price" });
  }
  try {
    const course = await prisma.$transaction(async (tx) => {
      const before = await tx.course.findFirst({ where: { id: req.params.id, instructorId: req.user.userId } });
      if (!before) {
        const error = new Error("Course not found");
        error.code = "P2025";
        throw error;
      }
      if (!["DRAFT", "REJECTED"].includes(before.status)) {
        const error = new Error("Only draft or rejected courses can be edited");
        error.code = "COURSE_LOCKED";
        throw error;
      }
      const updated = await tx.course.update({
        where: { id: before.id },
        data: { ...data, status: before.status === "REJECTED" ? "DRAFT" : before.status, rejectionReason: null },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "INSTRUCTOR_COURSE_UPDATED",
          resourceType: "Course",
          resourceId: updated.id,
          before: { title: before.title, status: before.status },
          after: { title: updated.title, status: updated.status },
          ipAddress: req.ip,
        },
      });
      return updated;
    });
    return res.json({ message: "Course draft updated", course });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Course not found" });
    if (error.code === "COURSE_LOCKED") return res.status(409).json({ message: error.message });
    return fail(res, error, "Failed to update course");
  }
};

const submitMyCourse = async (req, res) => {
  try {
    const course = await prisma.$transaction(async (tx) => {
      const before = await tx.course.findFirst({
        where: { id: req.params.id, instructorId: req.user.userId },
        include: {
          publishingFeePayments: {
            where: { userId: req.user.userId, type: "INSTRUCTOR_PUBLISHING_FEE", status: "SUCCEEDED" },
            select: { id: true },
          },
        },
      });
      if (!before) {
        const error = new Error("Course not found");
        error.code = "P2025";
        throw error;
      }
      if (!["DRAFT", "REJECTED"].includes(before.status)) {
        const error = new Error("Only draft or rejected courses can be submitted");
        error.code = "COURSE_LOCKED";
        throw error;
      }
      if (before.publishingFeePayments.length === 0) {
        const error = new Error("A verified instructor publishing fee is required before submission");
        error.code = "PUBLISHING_FEE_REQUIRED";
        error.course = before;
        throw error;
      }
      const updated = await tx.course.update({ where: { id: before.id }, data: { status: "SUBMITTED", rejectionReason: null } });
      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "INSTRUCTOR_COURSE_SUBMITTED",
          resourceType: "Course",
          resourceId: updated.id,
          before: { status: before.status },
          after: { status: updated.status },
          ipAddress: req.ip,
        },
      });
      return updated;
    });

    const instructor = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: { name: true, email: true },
    });
    if (instructor?.email) {
      await sendTriggeredTemplateEmail({
        trigger: "INSTRUCTOR_COURSE_SUBMITTED",
        recipientEmail: instructor.email,
        variables: { name: instructor.name, courseName: course.title },
      });
    }

    return res.json({ message: "Course submitted for approval", course });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Course not found" });
    if (error.code === "COURSE_LOCKED") return res.status(409).json({ message: error.message });
    if (error.code === "PUBLISHING_FEE_REQUIRED") {
      const feeCourse = error.course;
      try {
        const alreadyNotified = await prisma.auditLog.findFirst({
          where: {
            action: "PUBLISHING_FEE_NOTICE_SENT",
            resourceType: "Course",
            resourceId: feeCourse.id,
          },
          select: { id: true },
        });
        if (!alreadyNotified) {
          const instructor = await prisma.user.findUnique({
            where: { id: req.user.userId },
            select: { name: true, email: true },
          });
          if (instructor?.email) {
            await prisma.auditLog.create({
              data: {
                actorId: req.user.userId,
                action: "PUBLISHING_FEE_NOTICE_SENT",
                resourceType: "Course",
                resourceId: feeCourse.id,
                targetUserId: req.user.userId,
                ipAddress: req.ip,
              },
            });
            const feeSetting = await prisma.platformSetting.findUnique({
              where: { key: "coursePublishingFee" },
              select: { value: true },
            });
            await sendTriggeredTemplateEmail({
              trigger: "INSTRUCTOR_PUBLISHING_FEE_DUE",
              recipientEmail: instructor.email,
              variables: {
                name: instructor.name,
                courseName: feeCourse.title,
                amount: feeSetting ? `₹${Number(feeSetting.value).toLocaleString("en-IN")}` : "the applicable amount",
                currency: feeSetting ? "INR" : "",
              },
            });
          }
        }
      } catch (noticeError) {
        console.error("Publishing fee notice failed:", noticeError.message);
      }
      return res.status(402).json({ message: error.message });
    }
    return fail(res, error, "Failed to submit course");
  }
};

const listMyContent = async (req, res) => {
  try {
    const contents = await prisma.courseContent.findMany({
      where: { instructorId: req.user.userId },
      include: { course: { select: { id: true, title: true } } },
      orderBy: { createdAt: "desc" },
    });
    return res.json({ contents });
  } catch (error) {
    return fail(res, error, "Failed to fetch instructor content");
  }
};

const createMyContent = async (req, res) => {
  const { courseId, title, type } = req.body || {};
  if (!text(courseId) || !text(title) || !["VIDEO", "PDF", "DOCUMENT", "SLIDES", "REFERENCE", "OTHER"].includes(type)) {
    return res.status(400).json({ message: "courseId, title and a valid content type are required" });
  }
  if (req.body.materialUrl && (!text(req.body.materialUrl) || !/^https:\/\//i.test(req.body.materialUrl))) {
    return res.status(400).json({ message: "materialUrl must use HTTPS" });
  }
  try {
    const content = await prisma.$transaction(async (tx) => {
      const course = await tx.course.findFirst({
        where: { id: courseId.trim(), instructorId: req.user.userId },
        select: { id: true },
      });
      if (!course) {
        const error = new Error("Course not found");
        error.code = "P2025";
        throw error;
      }
      const created = await tx.courseContent.create({
        data: {
          courseId: course.id,
          instructorId: req.user.userId,
          title: title.trim(),
          description: text(req.body.description) ? req.body.description.trim() : null,
          type,
          materialUrl: text(req.body.materialUrl) ? req.body.materialUrl.trim() : null,
          storageKey: text(req.body.storageKey) ? req.body.storageKey.trim() : null,
        },
      });
      await tx.auditLog.create({
        data: { actorId: req.user.userId, action: "INSTRUCTOR_CONTENT_CREATED", resourceType: "CourseContent", resourceId: created.id, after: { title: created.title, courseId: course.id }, ipAddress: req.ip },
      });
      return created;
    });
    return res.status(201).json({ message: "Content metadata created", content });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Owned course not found" });
    return fail(res, error, "Failed to create content metadata");
  }
};

const getMyEarnings = async (req, res) => {
  try {
    const [allocations, payouts] = await Promise.all([
      prisma.courseRevenueAllocation.findMany({
        where: { instructorId: req.user.userId },
        include: { course: { select: { id: true, title: true } }, payment: { select: { id: true, createdAt: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.instructorPayout.findMany({ where: { instructorId: req.user.userId }, orderBy: { createdAt: "desc" } }),
    ]);
    const total = allocations.reduce((sum, item) => sum + Number(item.instructorAmount), 0);
    const paid = allocations.filter((item) => item.status === "PAID").reduce((sum, item) => sum + Number(item.instructorAmount), 0);
    return res.json({ allocations, payouts, totalEarnings: total.toFixed(2), paidEarnings: paid.toFixed(2), pendingEarnings: (total - paid).toFixed(2) });
  } catch (error) {
    return fail(res, error, "Failed to fetch instructor earnings");
  }
};

// Only draft or rejected courses may be deleted — published or in-review
// courses may have purchases, content or review history attached.
const deleteMyCourse = async (req, res) => {
  try {
    await prisma.$transaction(async (tx) => {
      const course = await tx.course.findFirst({
        where: { id: req.params.id, instructorId: req.user.userId },
        select: { id: true, title: true, status: true },
      });
      if (!course) {
        const error = new Error("Course not found");
        error.code = "P2025";
        throw error;
      }
      if (!["DRAFT", "REJECTED"].includes(course.status)) {
        const error = new Error(
          "Only draft or rejected courses can be deleted"
        );
        error.code = "COURSE_LOCKED";
        throw error;
      }
      await tx.course.delete({ where: { id: course.id } });
      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "INSTRUCTOR_COURSE_DELETED",
          resourceType: "Course",
          resourceId: course.id,
          before: { title: course.title, status: course.status },
          ipAddress: req.ip,
        },
      });
    });
    return res.json({ message: "Course deleted successfully" });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Course not found" });
    if (error.code === "COURSE_LOCKED") return res.status(409).json({ message: error.message });
    if (error.code === "P2003" || error.code === "P2014") {
      return res.status(409).json({ message: "This course cannot be deleted because it has related records" });
    }
    return fail(res, error, "Failed to delete course");
  }
};

const CONTENT_TYPES = ["VIDEO", "PDF", "DOCUMENT", "SLIDES", "REFERENCE", "OTHER"];
const EDITABLE_CONTENT_STATUSES = ["DRAFT", "REJECTED"];

const updateMyContent = async (req, res) => {
  const body = req.body || {};
  const data = {};

  if ("title" in body) {
    if (!text(body.title)) return res.status(400).json({ message: "title cannot be empty" });
    data.title = body.title.trim();
  }
  if ("description" in body) {
    data.description = text(body.description) ? body.description.trim() : null;
  }
  if ("type" in body) {
    if (!CONTENT_TYPES.includes(body.type)) {
      return res.status(400).json({ message: "Invalid content type" });
    }
    data.type = body.type;
  }
  if ("materialUrl" in body) {
    if (body.materialUrl && (!text(body.materialUrl) || !/^https:\/\//i.test(body.materialUrl))) {
      return res.status(400).json({ message: "materialUrl must use HTTPS" });
    }
    data.materialUrl = text(body.materialUrl) ? body.materialUrl.trim() : null;
  }
  if ("storageKey" in body) {
    data.storageKey = text(body.storageKey) ? body.storageKey.trim() : null;
  }

  if (Object.keys(data).length === 0) {
    return res.status(400).json({ message: "No editable content fields were provided" });
  }

  try {
    const content = await prisma.$transaction(async (tx) => {
      const before = await tx.courseContent.findFirst({
        where: { id: req.params.id, instructorId: req.user.userId },
      });
      if (!before) {
        const error = new Error("Content not found");
        error.code = "P2025";
        throw error;
      }
      if (!EDITABLE_CONTENT_STATUSES.includes(before.status)) {
        const error = new Error("Only draft or rejected content can be edited");
        error.code = "CONTENT_LOCKED";
        throw error;
      }
      const updated = await tx.courseContent.update({
        where: { id: before.id },
        data: {
          ...data,
          status: before.status === "REJECTED" ? "DRAFT" : before.status,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "INSTRUCTOR_CONTENT_UPDATED",
          resourceType: "CourseContent",
          resourceId: updated.id,
          before: { title: before.title, status: before.status },
          after: { title: updated.title, status: updated.status },
          ipAddress: req.ip,
        },
      });
      return updated;
    });
    return res.json({ message: "Content updated", content });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Content not found" });
    if (error.code === "CONTENT_LOCKED") return res.status(409).json({ message: error.message });
    return fail(res, error, "Failed to update content");
  }
};

const deleteMyContent = async (req, res) => {
  try {
    await prisma.$transaction(async (tx) => {
      const content = await tx.courseContent.findFirst({
        where: { id: req.params.id, instructorId: req.user.userId },
        select: { id: true, title: true, status: true },
      });
      if (!content) {
        const error = new Error("Content not found");
        error.code = "P2025";
        throw error;
      }
      if (!EDITABLE_CONTENT_STATUSES.includes(content.status)) {
        const error = new Error("Only draft or rejected content can be deleted");
        error.code = "CONTENT_LOCKED";
        throw error;
      }
      await tx.courseContent.delete({ where: { id: content.id } });
      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "INSTRUCTOR_CONTENT_DELETED",
          resourceType: "CourseContent",
          resourceId: content.id,
          before: { title: content.title, status: content.status },
          ipAddress: req.ip,
        },
      });
    });
    return res.json({ message: "Content deleted successfully" });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Content not found" });
    if (error.code === "CONTENT_LOCKED") return res.status(409).json({ message: error.message });
    return fail(res, error, "Failed to delete content");
  }
};

// Submit draft/rejected content for Super Admin review (DRAFT -> UNDER_REVIEW).
const submitMyContent = async (req, res) => {
  try {
    const content = await prisma.$transaction(async (tx) => {
      const before = await tx.courseContent.findFirst({
        where: { id: req.params.id, instructorId: req.user.userId },
      });
      if (!before) {
        const error = new Error("Content not found");
        error.code = "P2025";
        throw error;
      }
      if (!EDITABLE_CONTENT_STATUSES.includes(before.status)) {
        const error = new Error("Only draft or rejected content can be submitted for review");
        error.code = "CONTENT_LOCKED";
        throw error;
      }
      const updated = await tx.courseContent.update({
        where: { id: before.id },
        data: { status: "UNDER_REVIEW" },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "INSTRUCTOR_CONTENT_SUBMITTED",
          resourceType: "CourseContent",
          resourceId: updated.id,
          before: { status: before.status },
          after: { status: updated.status },
          ipAddress: req.ip,
        },
      });
      return updated;
    });
    return res.json({ message: "Content submitted for review", content });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Content not found" });
    if (error.code === "CONTENT_LOCKED") return res.status(409).json({ message: error.message });
    return fail(res, error, "Failed to submit content for review");
  }
};

// Learners who made a PAID purchase of this instructor's courses.
// One row per unique learner+course pair (latest purchase wins) so repeat
// purchases never produce duplicate entries. Only non-sensitive fields are
// exposed — no payment or progress data exists to show.
const listMyLearners = async (req, res) => {
  try {
    const purchases = await prisma.coursePurchase.findMany({
      where: {
        status: "PAID",
        course: { instructorId: req.user.userId },
      },
      include: {
        learner: {
          select: { id: true, name: true, email: true, isActive: true },
        },
        course: {
          select: {
            id: true,
            title: true,
            _count: { select: { contents: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const seen = new Set();
    const learners = [];
    for (const purchase of purchases) {
      if (!purchase.learner) continue;
      const key = `${purchase.learner.id}:${purchase.courseId}`;
      if (seen.has(key)) continue;
      seen.add(key);

      learners.push({
        id: purchase.id,
        learnerId: purchase.learner.id,
        name: purchase.learner.name,
        email: purchase.learner.email,
        courseId: purchase.course.id,
        course: purchase.course.title,
        contentCount: purchase.course._count.contents,
        purchasedAt: purchase.createdAt,
        status: purchase.learner.isActive ? "Active" : "Inactive",
      });
    }

    return res.json({ learners });
  } catch (error) {
    return fail(res, error, "Failed to fetch instructor learners");
  }
};

const PERIOD_DAYS = { week: 7, month: 30, year: 365 };

// Instructor dashboard: real counts derived from the instructor's own
// courses, paid purchases, revenue allocations and content records.
const getMyDashboard = async (req, res) => {
  try {
    const period = PERIOD_DAYS[req.query?.period] ? req.query.period : "month";
    const since = new Date(Date.now() - PERIOD_DAYS[period] * 24 * 60 * 60 * 1000);
    const instructorId = req.user.userId;

    const [courses, statusGroups, paidPurchaseGroups, revenue, contentCount] =
      await Promise.all([
        prisma.course.findMany({
          where: { instructorId },
          select: {
            id: true,
            title: true,
            category: true,
            level: true,
            status: true,
            updatedAt: true,
            _count: { select: { contents: true, assessments: true } },
          },
          orderBy: { updatedAt: "desc" },
        }),
        prisma.course.groupBy({
          by: ["status"],
          where: { instructorId },
          _count: { _all: true },
        }),
        prisma.coursePurchase.groupBy({
          by: ["learnerId"],
          where: {
            status: "PAID",
            course: { instructorId },
            ...(period ? { createdAt: { gte: since } } : {}),
          },
        }),
        prisma.courseRevenueAllocation.aggregate({
          where: { instructorId, createdAt: { gte: since } },
          _sum: { instructorAmount: true },
        }),
        prisma.courseContent.count({ where: { instructorId } }),
      ]);

    const courseIds = courses.map((course) => course.id);
    const learnersByCourse = await learnerCountsByCourse(courseIds);

    const coursesByStatus = statusGroups.reduce((acc, row) => {
      acc[row.status] = row._count._all;
      return acc;
    }, {});

    const totalCourses = courses.length;
    const totalLearners = paidPurchaseGroups.length;
    const totalRevenue = Number(revenue._sum.instructorAmount || 0);

    return res.json({
      period,
      stats: {
        totalCourses,
        publishedCourses: coursesByStatus.PUBLISHED || 0,
        inReviewCourses:
          (coursesByStatus.SUBMITTED || 0) + (coursesByStatus.APPROVED || 0),
        draftCourses: coursesByStatus.DRAFT || 0,
        rejectedCourses: coursesByStatus.REJECTED || 0,
        totalLearners,
        totalRevenue,
        contentCount,
      },
      courses: courses.slice(0, 6).map((course) => ({
        id: course.id,
        title: course.title,
        category: course.category,
        level: course.level,
        status: course.status,
        learnerCount: learnersByCourse.get(course.id) || 0,
        contentCount: course._count.contents,
        assessmentCount: course._count.assessments,
        updatedAt: course.updatedAt,
      })),
    });
  } catch (error) {
    return fail(res, error, "Failed to fetch instructor dashboard");
  }
};

// Instructor profile: persists the fields that actually exist on the User
// model (name, phone, avatarUrl). Email is read-only.
const getMyProfile = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatarUrl: true,
        isActive: true,
        createdAt: true,
        roles: { select: { role: true } },
        instructorApplication: {
          select: {
            areaOfExpertise: true,
            yearsExperience: true,
            qualifications: true,
          },
        },
      },
    });

    if (!user) {
      return res.status(404).json({ message: "Profile not found" });
    }

    return res.json({
      profile: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        isActive: user.isActive,
        joinedAt: user.createdAt,
        roles: user.roles.map((item) => item.role),
        areaOfExpertise: user.instructorApplication?.areaOfExpertise || null,
        yearsExperience: user.instructorApplication?.yearsExperience ?? null,
        qualifications: user.instructorApplication?.qualifications || null,
      },
    });
  } catch (error) {
    return fail(res, error, "Failed to fetch instructor profile");
  }
};

const updateMyProfile = async (req, res) => {
  const body = req.body || {};
  const data = {};

  if ("name" in body) {
    if (typeof body.name !== "string" || !body.name.trim()) {
      return res.status(400).json({ message: "name cannot be empty" });
    }
    data.name = body.name.trim();
  }
  if ("phone" in body) {
    data.phone =
      typeof body.phone === "string" && body.phone.trim()
        ? body.phone.trim()
        : null;
  }
  if ("avatarUrl" in body) {
    if (
      body.avatarUrl !== null &&
      body.avatarUrl !== "" &&
      (typeof body.avatarUrl !== "string" ||
        !/^https:\/\//i.test(body.avatarUrl))
    ) {
      return res.status(400).json({ message: "avatarUrl must use HTTPS" });
    }
    data.avatarUrl =
      typeof body.avatarUrl === "string" && body.avatarUrl.trim()
        ? body.avatarUrl.trim()
        : null;
  }

  if (Object.keys(data).length === 0) {
    return res.status(400).json({ message: "No editable profile fields were provided" });
  }

  try {
    const profile = await prisma.$transaction(async (tx) => {
      const before = await tx.user.findUnique({
        where: { id: req.user.userId },
        select: { name: true, phone: true, avatarUrl: true },
      });
      if (!before) {
        const error = new Error("Profile not found");
        error.code = "P2025";
        throw error;
      }
      const updated = await tx.user.update({
        where: { id: req.user.userId },
        data,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatarUrl: true,
        },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "INSTRUCTOR_PROFILE_UPDATED",
          resourceType: "User",
          resourceId: updated.id,
          before,
          after: data,
          ipAddress: req.ip,
        },
      });
      return updated;
    });

    return res.json({ message: "Profile updated successfully", profile });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Profile not found" });
    return fail(res, error, "Failed to update instructor profile");
  }
};

const ASSESSMENT_STATUSES = ["DRAFT", "PUBLISHED", "CLOSED"];

// Assessment ownership is resolved through the parent course — the model
// has no instructorId column of its own.
const ownAssessmentScope = async (req) => {
  const assessment = await prisma.assessment.findFirst({
    where: {
      id: req.params.id,
      course: { instructorId: req.user.userId },
    },
    select: { course: { select: { instructorId: true } } },
  });
  return { ownerUserId: assessment?.course?.instructorId };
};

const ownAttemptScope = async (req) => {
  const attempt = await prisma.assessmentAttempt.findFirst({
    where: {
      id: req.params.attemptId,
      assessment: { course: { instructorId: req.user.userId } },
    },
    select: { assessment: { select: { course: { select: { instructorId: true } } } } },
  });
  return { ownerUserId: attempt?.assessment?.course?.instructorId };
};

const validQuestions = (questions) =>
  Array.isArray(questions) &&
  questions.length > 0 &&
  questions.every((q) => q && typeof q === "object" && !Array.isArray(q));

const assessmentInclude = {
  course: { select: { id: true, title: true } },
  _count: { select: { attempts: true } },
};

const listMyAssessments = async (req, res) => {
  try {
    const instructorId = req.user.userId;
    const assessments = await prisma.assessment.findMany({
      where: { course: { instructorId } },
      include: assessmentInclude,
      orderBy: { createdAt: "desc" },
    });

    const ids = assessments.map((a) => a.id);
    const courseIds = [...new Set(assessments.map((a) => a.courseId))];

    const [attemptGroups, scoreGroups, learnersByCourse] = await Promise.all([
      prisma.assessmentAttempt.groupBy({
        by: ["assessmentId", "status"],
        where: { assessmentId: { in: ids } },
        _count: { _all: true },
      }),
      prisma.assessmentAttempt.groupBy({
        by: ["assessmentId"],
        where: { assessmentId: { in: ids }, score: { not: null } },
        _avg: { score: true },
        _count: { _all: true },
      }),
      learnerCountsByCourse(courseIds),
    ]);

    const statusCount = new Map();
    for (const row of attemptGroups) {
      const key = `${row.assessmentId}:${row.status}`;
      statusCount.set(key, row._count._all);
    }
    const scoreByAssessment = new Map(
      scoreGroups.map((row) => [
        row.assessmentId,
        { avg: row._avg.score == null ? null : Number(row._avg.score), graded: row._count._all },
      ])
    );

    return res.json({
      assessments: assessments.map((a) => {
        const scores = scoreByAssessment.get(a.id) || { avg: null, graded: 0 };
        return {
          ...a,
          attemptCount: a._count.attempts,
          submittedCount:
            (statusCount.get(`${a.id}:SUBMITTED`) || 0) +
            (statusCount.get(`${a.id}:GRADED`) || 0),
          gradedCount: scores.graded,
          avgScore: scores.avg,
          learnerCount: learnersByCourse.get(a.courseId) || 0,
          questionCount: Array.isArray(a.questions) ? a.questions.length : 0,
        };
      }),
    });
  } catch (error) {
    return fail(res, error, "Failed to fetch instructor assessments");
  }
};

const createMyAssessment = async (req, res) => {
  const { courseId, title, questions } = req.body || {};
  if (!text(courseId) || !text(title) || !validQuestions(questions)) {
    return res.status(400).json({ message: "courseId, title and at least one question are required" });
  }
  const durationMinutes = req.body.durationMinutes == null ? null : Number(req.body.durationMinutes);
  if (durationMinutes !== null && (!Number.isInteger(durationMinutes) || durationMinutes < 1)) {
    return res.status(400).json({ message: "durationMinutes must be a positive whole number" });
  }
  const passingScore = req.body.passingScore == null ? null : Number(req.body.passingScore);
  if (passingScore !== null && (!Number.isFinite(passingScore) || passingScore < 0 || passingScore > 100)) {
    return res.status(400).json({ message: "passingScore must be between 0 and 100" });
  }
  const status = req.body.status || "DRAFT";
  if (!["DRAFT", "PUBLISHED"].includes(status)) {
    return res.status(400).json({ message: "status must be DRAFT or PUBLISHED" });
  }
  try {
    const assessment = await prisma.$transaction(async (tx) => {
      const course = await tx.course.findFirst({
        where: { id: courseId.trim(), instructorId: req.user.userId },
        select: { id: true },
      });
      if (!course) {
        const error = new Error("Owned course not found");
        error.code = "P2025";
        throw error;
      }
      const created = await tx.assessment.create({
        data: {
          courseId: course.id,
          title: title.trim(),
          instructions: text(req.body.instructions) ? req.body.instructions.trim() : null,
          status,
          durationMinutes,
          passingScore,
          questions,
        },
        include: assessmentInclude,
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "INSTRUCTOR_ASSESSMENT_CREATED",
          resourceType: "Assessment",
          resourceId: created.id,
          after: { title: created.title, courseId: course.id, status: created.status },
          ipAddress: req.ip,
        },
      });
      return created;
    });
    return res.status(201).json({ message: "Assessment created", assessment });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Owned course not found" });
    return fail(res, error, "Failed to create assessment");
  }
};

// Content fields (title/questions/etc.) are editable only while the
// assessment is DRAFT; status transitions are allowed in any state so an
// instructor can publish or close a live assessment.
const updateMyAssessment = async (req, res) => {
  const body = req.body || {};
  const data = {};
  const contentFields = [];

  if ("title" in body) {
    if (!text(body.title)) return res.status(400).json({ message: "title cannot be empty" });
    data.title = body.title.trim();
    contentFields.push("title");
  }
  if ("instructions" in body) {
    data.instructions = text(body.instructions) ? body.instructions.trim() : null;
    contentFields.push("instructions");
  }
  if ("questions" in body) {
    if (!validQuestions(body.questions)) {
      return res.status(400).json({ message: "At least one valid question object is required" });
    }
    data.questions = body.questions;
    contentFields.push("questions");
  }
  if ("durationMinutes" in body) {
    const value = body.durationMinutes == null ? null : Number(body.durationMinutes);
    if (value !== null && (!Number.isInteger(value) || value < 1)) {
      return res.status(400).json({ message: "durationMinutes must be a positive whole number" });
    }
    data.durationMinutes = value;
    contentFields.push("durationMinutes");
  }
  if ("passingScore" in body) {
    const value = body.passingScore == null ? null : Number(body.passingScore);
    if (value !== null && (!Number.isFinite(value) || value < 0 || value > 100)) {
      return res.status(400).json({ message: "passingScore must be between 0 and 100" });
    }
    data.passingScore = value;
    contentFields.push("passingScore");
  }
  if ("status" in body) {
    if (!ASSESSMENT_STATUSES.includes(body.status)) {
      return res.status(400).json({ message: "Invalid assessment status" });
    }
    data.status = body.status;
  }

  if (Object.keys(data).length === 0) {
    return res.status(400).json({ message: "No editable assessment fields were provided" });
  }

  try {
    const assessment = await prisma.$transaction(async (tx) => {
      const before = await tx.assessment.findFirst({
        where: { id: req.params.id, course: { instructorId: req.user.userId } },
      });
      if (!before) {
        const error = new Error("Assessment not found");
        error.code = "P2025";
        throw error;
      }
      if (before.status !== "DRAFT" && contentFields.length > 0) {
        const error = new Error("Only draft assessments can be edited; status changes are still allowed");
        error.code = "ASSESSMENT_LOCKED";
        throw error;
      }
      const updated = await tx.assessment.update({
        where: { id: before.id },
        data,
        include: assessmentInclude,
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "INSTRUCTOR_ASSESSMENT_UPDATED",
          resourceType: "Assessment",
          resourceId: updated.id,
          before: { title: before.title, status: before.status },
          after: { title: updated.title, status: updated.status },
          ipAddress: req.ip,
        },
      });
      return updated;
    });
    return res.json({ message: "Assessment updated", assessment });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Assessment not found" });
    if (error.code === "ASSESSMENT_LOCKED") return res.status(409).json({ message: error.message });
    return fail(res, error, "Failed to update assessment");
  }
};

// Only DRAFT assessments can be deleted — published/closed assessments may
// already have learner attempts attached (FK Restrict would block anyway).
const deleteMyAssessment = async (req, res) => {
  try {
    await prisma.$transaction(async (tx) => {
      const assessment = await tx.assessment.findFirst({
        where: { id: req.params.id, course: { instructorId: req.user.userId } },
        select: { id: true, title: true, status: true },
      });
      if (!assessment) {
        const error = new Error("Assessment not found");
        error.code = "P2025";
        throw error;
      }
      if (assessment.status !== "DRAFT") {
        const error = new Error("Only draft assessments can be deleted");
        error.code = "ASSESSMENT_LOCKED";
        throw error;
      }
      await tx.assessment.delete({ where: { id: assessment.id } });
      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "INSTRUCTOR_ASSESSMENT_DELETED",
          resourceType: "Assessment",
          resourceId: assessment.id,
          before: { title: assessment.title, status: assessment.status },
          ipAddress: req.ip,
        },
      });
    });
    return res.json({ message: "Assessment deleted successfully" });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Assessment not found" });
    if (error.code === "ASSESSMENT_LOCKED") return res.status(409).json({ message: error.message });
    if (error.code === "P2003" || error.code === "P2014") {
      return res.status(409).json({ message: "This assessment cannot be deleted because it has related records" });
    }
    return fail(res, error, "Failed to delete assessment");
  }
};

const listMyAssessmentAttempts = async (req, res) => {
  try {
    const attempts = await prisma.assessmentAttempt.findMany({
      where: {
        assessmentId: req.params.id,
        assessment: { course: { instructorId: req.user.userId } },
      },
      include: {
        user: { select: { id: true, name: true, email: true, isActive: true } },
        assessment: { select: { id: true, title: true, passingScore: true, durationMinutes: true } },
      },
      orderBy: { startedAt: "desc" },
    });
    return res.json({ attempts });
  } catch (error) {
    return fail(res, error, "Failed to fetch assessment attempts");
  }
};

const gradeMyAssessmentAttempt = async (req, res) => {
  const score = Number(req.body?.score);
  if (!Number.isFinite(score) || score < 0) {
    return res.status(400).json({ message: "A non-negative score is required" });
  }
  try {
    const attempt = await prisma.$transaction(async (tx) => {
      const before = await tx.assessmentAttempt.findFirst({
        where: {
          id: req.params.attemptId,
          assessment: { course: { instructorId: req.user.userId } },
        },
      });
      if (!before) {
        const error = new Error("Assessment attempt not found");
        error.code = "P2025";
        throw error;
      }
      const updated = await tx.assessmentAttempt.update({
        where: { id: before.id },
        data: { score, status: "GRADED", gradedAt: new Date() },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "INSTRUCTOR_ATTEMPT_GRADED",
          resourceType: "AssessmentAttempt",
          resourceId: updated.id,
          before: { status: before.status, score: before.score },
          after: { status: updated.status, score },
          ipAddress: req.ip,
        },
      });
      return updated;
    });
    return res.json({ message: "Assessment attempt graded", attempt });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Assessment attempt not found" });
    return fail(res, error, "Failed to grade assessment attempt");
  }
};

// Read-only instructor reports. Revenue figures come exclusively from
// CourseRevenueAllocation (the instructor's share), never the full purchase
// amount. Optional ?from=&to= ISO dates filter transactional data
// (purchases, allocations, attempts); catalogue data is point-in-time.
const getMyReports = async (req, res) => {
  try {
    const instructorId = req.user.userId;

    const parseDate = (value) => {
      if (!value) return null;
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? null : date;
    };
    const from = parseDate(req.query?.from);
    const to = parseDate(req.query?.to);
    if ((req.query?.from && !from) || (req.query?.to && !to)) {
      return res.status(400).json({ message: "from/to must be valid ISO dates" });
    }
    if (from && to && from > to) {
      return res.status(400).json({ message: "from must not be later than to" });
    }
    const range = {};
    if (from || to) {
      range.gte = from || undefined;
      range.lte = to || undefined;
    }
    const hasRange = from || to;
    const dateFilter = hasRange ? { createdAt: range } : {};

    const courses = await prisma.course.findMany({
      where: { instructorId },
      select: {
        id: true,
        title: true,
        status: true,
        createdAt: true,
        _count: { select: { contents: true, assessments: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    const courseIds = courses.map((c) => c.id);

    const [purchaseGroups, learnerPairGroups, allocationGroups, contentGroups, assessmentGroups, attemptGroups] =
      await Promise.all([
        prisma.coursePurchase.groupBy({
          by: ["courseId"],
          where: { courseId: { in: courseIds }, status: "PAID", ...dateFilter },
          _count: { _all: true },
          _sum: { amount: true },
        }),
        // Distinct (course, learner) pairs so repeat purchases never inflate
        // the per-course learner count.
        prisma.coursePurchase.groupBy({
          by: ["courseId", "learnerId"],
          where: { courseId: { in: courseIds }, status: "PAID", ...dateFilter },
        }),
        prisma.courseRevenueAllocation.groupBy({
          by: ["courseId", "status"],
          where: { instructorId, courseId: { in: courseIds }, ...dateFilter },
          _sum: { instructorAmount: true, eligibleNetAmount: true },
          _count: { _all: true },
        }),
        prisma.courseContent.groupBy({
          by: ["type"],
          where: { instructorId },
          _count: { _all: true },
        }),
        prisma.assessment.groupBy({
          by: ["status"],
          where: { course: { instructorId } },
          _count: { _all: true },
        }),
        prisma.assessmentAttempt.groupBy({
          by: ["status"],
          where: {
            assessment: { course: { instructorId } },
            ...(hasRange ? { startedAt: range } : {}),
          },
          _count: { _all: true },
        }),
      ]);

    const scoreAgg = await prisma.assessmentAttempt.aggregate({
      where: {
        assessment: { course: { instructorId } },
        score: { not: null },
        ...(hasRange ? { startedAt: range } : {}),
      },
      _avg: { score: true },
      _count: { _all: true },
    });

    const purchaseByCourse = new Map(
      purchaseGroups.map((row) => [
        row.courseId,
        { learners: row._count._all, salesTotal: Number(row._sum.amount || 0) },
      ])
    );

    const distinctLearnersByCourse = new Map();
    for (const row of learnerPairGroups) {
      distinctLearnersByCourse.set(
        row.courseId,
        (distinctLearnersByCourse.get(row.courseId) || 0) + 1
      );
    }

    const revenueByCourseStatus = new Map();
    const revenueByStatus = {};
    for (const row of allocationGroups) {
      const amount = Number(row._sum.instructorAmount || 0);
      revenueByStatus[row.status] =
        (revenueByStatus[row.status] || 0) + amount;
      const key = `${row.courseId}:${row.status}`;
      revenueByCourseStatus.set(key, (revenueByCourseStatus.get(key) || 0) + amount);
    }

    const revenueByCourse = new Map();
    for (const row of allocationGroups) {
      const amount = Number(row._sum.instructorAmount || 0);
      const entry = revenueByCourse.get(row.courseId) || {
        PENDING: 0, ALLOCATED: 0, PAID: 0, total: 0,
      };
      entry[row.status] = (entry[row.status] || 0) + amount;
      entry.total += amount;
      revenueByCourse.set(row.courseId, entry);
    }

    const totalLearners = await prisma.coursePurchase.groupBy({
      by: ["learnerId"],
      where: {
        status: "PAID",
        course: { instructorId },
        ...(hasRange ? { createdAt: range } : {}),
      },
    });

    const attemptByStatus = {};
    for (const row of attemptGroups) {
      attemptByStatus[row.status] = row._count._all;
    }
    const assessmentByStatus = {};
    for (const row of assessmentGroups) {
      assessmentByStatus[row.status] = row._count._all;
    }

    // Time series for the chart: bucket PAID purchases and assessment
    // attempts by week (<=60 days) or month. Only timestamps are fetched.
    const seriesFrom = from || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const seriesTo = to || new Date();
    const [purchaseTimes, attemptTimes] = await Promise.all([
      prisma.coursePurchase.findMany({
        where: {
          status: "PAID",
          course: { instructorId },
          createdAt: { gte: seriesFrom, lte: seriesTo },
        },
        select: { createdAt: true },
      }),
      prisma.assessmentAttempt.findMany({
        where: {
          assessment: { course: { instructorId } },
          startedAt: { gte: seriesFrom, lte: seriesTo },
        },
        select: { startedAt: true },
      }),
    ]);

    const spanDays = (seriesTo - seriesFrom) / (24 * 60 * 60 * 1000);
    const bucketCount = Math.min(Math.max(Math.ceil(spanDays / 7), 1), 12);
    const bucketMs = spanDays <= 62
      ? 7 * 24 * 60 * 60 * 1000
      : Math.ceil(spanDays / bucketCount) * 24 * 60 * 60 * 1000;
    const series = Array.from({ length: bucketCount }, (_, i) => ({
      label: new Date(seriesFrom.getTime() + i * bucketMs).toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      purchases: 0,
      attempts: 0,
    }));
    const bucketIndex = (date) => {
      const idx = Math.floor((date - seriesFrom) / bucketMs);
      return idx >= 0 && idx < bucketCount ? idx : null;
    };
    for (const row of purchaseTimes) {
      const idx = bucketIndex(row.createdAt);
      if (idx !== null) series[idx].purchases += 1;
    }
    for (const row of attemptTimes) {
      const idx = bucketIndex(row.startedAt);
      if (idx !== null) series[idx].attempts += 1;
    }

    const totalRevenue = Object.values(revenueByStatus).reduce((s, v) => s + v, 0);

    return res.json({
      period: {
        from: from ? from.toISOString() : null,
        to: to ? to.toISOString() : null,
      },
      overview: {
        totalCourses: courses.length,
        publishedCourses: courses.filter((c) => c.status === "PUBLISHED").length,
        totalLearners: totalLearners.length,
        totalRevenue,
        revenuePaid: revenueByStatus.PAID || 0,
        // Matches getMyEarnings: pending = total - paid (covers PENDING and
        // ALLOCATED allocation statuses).
        revenuePending: totalRevenue - (revenueByStatus.PAID || 0),
        totalMaterials: contentGroups.reduce((s, r) => s + r._count._all, 0),
        totalAssessments: assessmentGroups.reduce((s, r) => s + r._count._all, 0),
        totalAttempts: attemptGroups.reduce((s, r) => s + r._count._all, 0),
        gradedAttempts: scoreAgg._count._all,
        averageScore: scoreAgg._avg.score == null ? null : Number(scoreAgg._avg.score),
      },
      courses: courses.map((course) => ({
        id: course.id,
        title: course.title,
        status: course.status,
        createdAt: course.createdAt,
        learnerCount: distinctLearnersByCourse.get(course.id) || 0,
        salesTotal: purchaseByCourse.get(course.id)?.salesTotal || 0,
        revenue: revenueByCourse.get(course.id) || { PENDING: 0, ALLOCATED: 0, PAID: 0, total: 0 },
        contentCount: course._count.contents,
        assessmentCount: course._count.assessments,
      })),
      materials: {
        byType: Object.fromEntries(
          contentGroups.map((row) => [row.type, row._count._all])
        ),
      },
      assessments: {
        byStatus: assessmentByStatus,
        attemptsByStatus: attemptByStatus,
      },
      series,
    });
  } catch (error) {
    return fail(res, error, "Failed to generate instructor reports");
  }
};

// Consolidated attempt list for the Submissions queue and Grade Management
// scorebook. Same data, two page-specific routes. IN_PROGRESS attempts are
// included but must be presented as in-progress, never as submitted work.
const listMyAttempts = async (req, res) => {
  try {
    const attempts = await prisma.assessmentAttempt.findMany({
      where: { assessment: { course: { instructorId: req.user.userId } } },
      include: {
        user: { select: { id: true, name: true, email: true, isActive: true } },
        assessment: {
          select: {
            id: true,
            title: true,
            passingScore: true,
            durationMinutes: true,
            course: { select: { id: true, title: true } },
          },
        },
      },
      orderBy: [{ submittedAt: "desc" }, { startedAt: "desc" }],
    });
    return res.json({ attempts });
  } catch (error) {
    return fail(res, error, "Failed to fetch assessment attempts");
  }
};

module.exports = {
  ownCourseScope,
  ownContentScope,
  ownAssessmentScope,
  ownAttemptScope,
  listMyCourses,
  createMyCourse,
  updateMyCourse,
  deleteMyCourse,
  submitMyCourse,
  getMyDashboard,
  listMyLearners,
  getMyProfile,
  updateMyProfile,
  listMyContent,
  createMyContent,
  updateMyContent,
  deleteMyContent,
  submitMyContent,
  getMyEarnings,
  listMyAssessments,
  createMyAssessment,
  updateMyAssessment,
  deleteMyAssessment,
  listMyAssessmentAttempts,
  gradeMyAssessmentAttempt,
  getMyReports,
  listMyAttempts,
};
