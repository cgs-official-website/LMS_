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

const listMyCourses = async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      where: { instructorId: req.user.userId },
      include: { _count: { select: { contents: true, assessments: true } } },
      orderBy: { updatedAt: "desc" },
    });
    return res.json({ courses });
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

module.exports = {
  ownCourseScope,
  listMyCourses,
  createMyCourse,
  updateMyCourse,
  submitMyCourse,
  listMyContent,
  createMyContent,
  getMyEarnings,
};
