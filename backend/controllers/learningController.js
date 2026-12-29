const prisma = require("../prisma");
const { auditedTransaction } = require("../utils/adminAudit");
const { sendTriggeredTemplateEmail } = require("../services/emailService");

const fail = (res, error, message) => {
  console.error(message, error);
  return res.status(500).json({ message });
};

const isText = (value) => typeof value === "string" && value.trim().length > 0;
const validCourseStatuses = ["DRAFT", "SUBMITTED", "APPROVED", "REJECTED", "PUBLISHED", "ARCHIVED"];
const validContentStatuses = ["DRAFT", "UNDER_REVIEW", "APPROVED", "REJECTED", "PUBLISHED"];
const validContentTypes = ["VIDEO", "PDF", "DOCUMENT", "SLIDES", "REFERENCE", "OTHER"];
const validAssessmentStatuses = ["DRAFT", "PUBLISHED", "CLOSED"];

const courseInclude = {
  instructor: { select: { id: true, name: true, email: true } },
  organisation: { select: { id: true, name: true } },
  publishingFeePayments: {
    where: { type: "INSTRUCTOR_PUBLISHING_FEE" },
    select: { id: true, amount: true, status: true, providerReference: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  },
  _count: { select: { contents: true, assessments: true, purchases: true } },
};

const listCourses = async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      include: courseInclude,
      orderBy: { createdAt: "desc" },
    });
    return res.json({ courses });
  } catch (error) {
    return fail(res, error, "Failed to fetch courses");
  }
};

const createCourse = async (req, res) => {
  const { title, instructorId } = req.body || {};
  if (!isText(title) || !isText(instructorId)) {
    return res.status(400).json({ message: "Course title and instructorId are required" });
  }

  const durationWeeks = req.body.durationWeeks == null ? null : Number(req.body.durationWeeks);
  if (durationWeeks !== null && (!Number.isInteger(durationWeeks) || durationWeeks < 1)) {
    return res.status(400).json({ message: "durationWeeks must be a positive whole number" });
  }

  const price = req.body.price == null || req.body.price === "" ? null : Number(req.body.price);
  if (price !== null && (!Number.isFinite(price) || price < 0)) {
    return res.status(400).json({ message: "price must be a non-negative number" });
  }
  if (req.body.individualPurchaseEnabled === true && (!Number.isFinite(price) || price <= 0)) {
    return res.status(400).json({ message: "An individually purchasable course requires a positive price" });
  }

  try {
    const instructor = await prisma.user.findFirst({
      where: {
        id: instructorId.trim(),
        roles: { some: { role: "INSTRUCTOR" } },
        isActive: true,
      },
      select: { id: true },
    });
    if (!instructor) return res.status(400).json({ message: "An active Instructor account is required" });

    const course = await auditedTransaction(req, "COURSE_CREATED", "Course", async (tx) => {
      const created = await tx.course.create({
        data: {
          title: title.trim(),
          description: isText(req.body.description) ? req.body.description.trim() : null,
          category: isText(req.body.category) ? req.body.category.trim() : null,
          level: isText(req.body.level) ? req.body.level.trim() : null,
          durationWeeks,
          price,
          currency: isText(req.body.currency) ? req.body.currency.trim().toUpperCase() : "INR",
          individualPurchaseEnabled: req.body.individualPurchaseEnabled === true,
          instructorId: instructor.id,
          organisationId: isText(req.body.organisationId) ? req.body.organisationId.trim() : null,
          status: "DRAFT",
        },
        include: courseInclude,
      });
      return { result: created, after: { title: created.title, status: created.status } };
    });
    return res.status(201).json({ message: "Course created", course });
  } catch (error) {
    if (error.code === "P2003") return res.status(400).json({ message: "The selected organisation does not exist" });
    return fail(res, error, "Failed to create course");
  }
};

const updateCourse = async (req, res) => {
  const { id } = req.params;
  const body = req.body || {};
  const data = {};
  if ("title" in body) {
    if (!isText(body.title)) return res.status(400).json({ message: "title cannot be empty" });
    data.title = body.title.trim();
  }
  for (const field of ["description", "category", "level"]) {
    if (field in body) data[field] = isText(body[field]) ? body[field].trim() : null;
  }
  if ("durationWeeks" in body) {
    const value = body.durationWeeks === null ? null : Number(body.durationWeeks);
    if (value !== null && (!Number.isInteger(value) || value < 1)) {
      return res.status(400).json({ message: "durationWeeks must be a positive whole number" });
    }
    data.durationWeeks = value;
  }
  if ("price" in body) {
    const value = body.price === null || body.price === "" ? null : Number(body.price);
    if (value !== null && (!Number.isFinite(value) || value < 0)) {
      return res.status(400).json({ message: "price must be a non-negative number" });
    }
    data.price = value;
  }
  if ("individualPurchaseEnabled" in body) {
    if (typeof body.individualPurchaseEnabled !== "boolean") {
      return res.status(400).json({ message: "individualPurchaseEnabled must be a boolean" });
    }
    data.individualPurchaseEnabled = body.individualPurchaseEnabled;
  }
  if (Object.keys(data).length === 0) return res.status(400).json({ message: "No editable course fields were provided" });

  try {
    const course = await auditedTransaction(req, "COURSE_UPDATED", "Course", async (tx) => {
      const before = await tx.course.findUnique({ where: { id } });
      if (!before) {
        const error = new Error("Course not found");
        error.code = "P2025";
        throw error;
      }
      const finalPrice = data.price === undefined ? before.price : data.price;
      const finalPurchaseEnabled = data.individualPurchaseEnabled === undefined
        ? before.individualPurchaseEnabled
        : data.individualPurchaseEnabled;
      if (finalPurchaseEnabled && (!finalPrice || Number(finalPrice) <= 0)) {
        const error = new Error("An individually purchasable course requires a positive price");
        error.code = "INVALID_PURCHASE_PRICE";
        throw error;
      }
      const updated = await tx.course.update({ where: { id }, data, include: courseInclude });
      return {
        result: updated,
        before: { title: before.title, status: before.status },
        after: { title: updated.title, status: updated.status },
      };
    });
    return res.json({ message: "Course updated", course });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Course not found" });
    if (error.code === "INVALID_PURCHASE_PRICE") return res.status(400).json({ message: error.message });
    return fail(res, error, "Failed to update course");
  }
};

const reviewCourse = async (req, res) => {
  const { status, rejectionReason } = req.body || {};
  if (!["APPROVED", "REJECTED", "PUBLISHED", "ARCHIVED"].includes(status)) {
    return res.status(400).json({ message: "Invalid course review status" });
  }
  if (status === "REJECTED" && !isText(rejectionReason)) {
    return res.status(400).json({ message: "A rejectionReason is required" });
  }

  try {
    const course = await auditedTransaction(req, `COURSE_${status}`, "Course", async (tx) => {
      const before = await tx.course.findUnique({ where: { id: req.params.id } });
      if (!before) {
        const error = new Error("Course not found");
        error.code = "P2025";
        throw error;
      }
      const validTransition = (
        (status === "APPROVED" || status === "REJECTED") && before.status === "SUBMITTED"
      ) || (status === "PUBLISHED" && before.status === "APPROVED")
        || status === "ARCHIVED";
      if (!validTransition) {
        const error = new Error(`Cannot change course from ${before.status} to ${status}`);
        error.code = "INVALID_TRANSITION";
        throw error;
      }
      const updated = await tx.course.update({
        where: { id: req.params.id },
        data: {
          status,
          approvedById: status === "APPROVED" || status === "PUBLISHED" ? req.user.userId : null,
          approvedAt: status === "APPROVED" || status === "PUBLISHED" ? new Date() : null,
          rejectionReason: status === "REJECTED" ? rejectionReason.trim() : null,
        },
        include: courseInclude,
      });
      return {
        result: updated,
        before: { status: before.status },
        after: { status, rejectionReason: status === "REJECTED" ? rejectionReason.trim() : null },
      };
    });

    const courseEmailTrigger = {
      APPROVED: "INSTRUCTOR_COURSE_APPROVED",
      REJECTED: "INSTRUCTOR_COURSE_REJECTED",
      PUBLISHED: "INSTRUCTOR_COURSE_PUBLISHED",
    }[status];
    if (courseEmailTrigger && course.instructor?.email) {
      await sendTriggeredTemplateEmail({
        trigger: courseEmailTrigger,
        recipientEmail: course.instructor.email,
        variables: {
          name: course.instructor.name,
          courseName: course.title,
          rejectionReason: status === "REJECTED" ? rejectionReason.trim() : "",
        },
      });
    }

    return res.json({ message: `Course ${status.toLowerCase()}`, course });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Course not found" });
    if (error.code === "INVALID_TRANSITION") return res.status(409).json({ message: error.message });
    return fail(res, error, "Failed to update course review status");
  }
};

const listContent = async (req, res) => {
  try {
    const contents = await prisma.courseContent.findMany({
      include: {
        course: { select: { id: true, title: true } },
        instructor: { select: { id: true, name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return res.json({ contents });
  } catch (error) {
    return fail(res, error, "Failed to fetch course content");
  }
};

const createContent = async (req, res) => {
  const { courseId, instructorId, title, type } = req.body || {};
  if (![courseId, instructorId, title].every(isText) || !validContentTypes.includes(type)) {
    return res.status(400).json({ message: "courseId, instructorId, title and a valid type are required" });
  }
  if (req.body.materialUrl && (!isText(req.body.materialUrl) || !/^https:\/\//i.test(req.body.materialUrl))) {
    return res.status(400).json({ message: "materialUrl must use HTTPS" });
  }
  try {
    const [course, instructor] = await Promise.all([
      prisma.course.findUnique({ where: { id: courseId.trim() }, select: { id: true, instructorId: true } }),
      prisma.user.findFirst({
        where: { id: instructorId.trim(), roles: { some: { role: "INSTRUCTOR" } }, isActive: true },
        select: { id: true },
      }),
    ]);
    if (!course) return res.status(404).json({ message: "Course not found" });
    if (!instructor || course.instructorId !== instructor.id) {
      return res.status(400).json({ message: "Content instructor must own the selected course" });
    }
    const content = await auditedTransaction(req, "COURSE_CONTENT_CREATED", "CourseContent", async (tx) => {
      const created = await tx.courseContent.create({
        data: {
          courseId: course.id,
          instructorId: instructor.id,
          title: title.trim(),
          description: isText(req.body.description) ? req.body.description.trim() : null,
          type,
          storageKey: isText(req.body.storageKey) ? req.body.storageKey.trim() : null,
          materialUrl: isText(req.body.materialUrl) ? req.body.materialUrl.trim() : null,
          status: "DRAFT",
        },
      });
      return { result: created, after: { title: created.title, status: created.status } };
    });
    return res.status(201).json({ message: "Content metadata created", content });
  } catch (error) {
    return fail(res, error, "Failed to create content metadata");
  }
};

const reviewContent = async (req, res) => {
  const { status } = req.body || {};
  if (!validContentStatuses.includes(status)) return res.status(400).json({ message: "Invalid content status" });
  try {
    const content = await auditedTransaction(req, `COURSE_CONTENT_${status}`, "CourseContent", async (tx) => {
      const before = await tx.courseContent.findUnique({ where: { id: req.params.id } });
      if (!before) {
        const error = new Error("Course content not found");
        error.code = "P2025";
        throw error;
      }
      const allowedTransition = (
        before.status === "DRAFT" && status === "UNDER_REVIEW"
      ) || (
        before.status === "UNDER_REVIEW" && ["APPROVED", "REJECTED"].includes(status)
      ) || (
        before.status === "APPROVED" && status === "PUBLISHED"
      ) || (
        before.status === "REJECTED" && status === "DRAFT"
      );
      if (!allowedTransition) {
        const error = new Error(`Cannot change content from ${before.status} to ${status}`);
        error.code = "INVALID_TRANSITION";
        throw error;
      }
      const updated = await tx.courseContent.update({
        where: { id: req.params.id },
        data: { status, reviewedAt: ["APPROVED", "REJECTED", "PUBLISHED"].includes(status) ? new Date() : null, reviewedById: req.user.userId },
      });
      return { result: updated, before: { status: before.status }, after: { status } };
    });
    return res.json({ message: "Content review status updated", content });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Course content not found" });
    if (error.code === "INVALID_TRANSITION") return res.status(409).json({ message: error.message });
    return fail(res, error, "Failed to update content review status");
  }
};

const listAssessments = async (req, res) => {
  try {
    const assessments = await prisma.assessment.findMany({
      include: {
        course: { select: { id: true, title: true } },
        _count: { select: { attempts: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return res.json({ assessments });
  } catch (error) {
    return fail(res, error, "Failed to fetch assessments");
  }
};

const createAssessment = async (req, res) => {
  const { courseId, title, questions } = req.body || {};
  if (!isText(courseId) || !isText(title) || !Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ message: "courseId, title and at least one question are required" });
  }
  if (questions.some((question) => !question || typeof question !== "object" || Array.isArray(question))) {
    return res.status(400).json({ message: "Each question must be an object" });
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
  if (!validAssessmentStatuses.includes(status)) return res.status(400).json({ message: "Invalid assessment status" });
  try {
    const course = await prisma.course.findUnique({ where: { id: courseId.trim() }, select: { id: true } });
    if (!course) return res.status(404).json({ message: "Course not found" });
    const assessment = await auditedTransaction(req, "ASSESSMENT_CREATED", "Assessment", async (tx) => {
      const created = await tx.assessment.create({
        data: {
          courseId: course.id,
          title: title.trim(),
          instructions: isText(req.body.instructions) ? req.body.instructions.trim() : null,
          status,
          durationMinutes,
          passingScore,
          questions,
        },
        include: { course: { select: { id: true, title: true } } },
      });
      return { result: created, after: { title: created.title, courseId: created.courseId, status } };
    });
    return res.status(201).json({ message: "Assessment created", assessment });
  } catch (error) {
    return fail(res, error, "Failed to create assessment");
  }
};

const updateAssessment = async (req, res) => {
  const body = req.body || {};
  const data = {};
  if ("title" in body) {
    if (!isText(body.title)) return res.status(400).json({ message: "title cannot be empty" });
    data.title = body.title.trim();
  }
  if ("instructions" in body) data.instructions = isText(body.instructions) ? body.instructions.trim() : null;
  if ("status" in body) {
    if (!validAssessmentStatuses.includes(body.status)) return res.status(400).json({ message: "Invalid assessment status" });
    data.status = body.status;
  }
  if ("questions" in body) {
    if (!Array.isArray(body.questions) || body.questions.length === 0) return res.status(400).json({ message: "At least one question is required" });
    if (body.questions.some((question) => !question || typeof question !== "object" || Array.isArray(question))) {
      return res.status(400).json({ message: "Each question must be an object" });
    }
    data.questions = body.questions;
  }
  if ("durationMinutes" in body) {
    const value = body.durationMinutes == null ? null : Number(body.durationMinutes);
    if (value !== null && (!Number.isInteger(value) || value < 1)) return res.status(400).json({ message: "durationMinutes must be a positive whole number" });
    data.durationMinutes = value;
  }
  if ("passingScore" in body) {
    const value = body.passingScore == null ? null : Number(body.passingScore);
    if (value !== null && (!Number.isFinite(value) || value < 0 || value > 100)) return res.status(400).json({ message: "passingScore must be between 0 and 100" });
    data.passingScore = value;
  }
  if (Object.keys(data).length === 0) return res.status(400).json({ message: "No editable assessment fields were provided" });
  try {
    const assessment = await auditedTransaction(req, "ASSESSMENT_UPDATED", "Assessment", async (tx) => {
      const before = await tx.assessment.findUnique({ where: { id: req.params.id } });
      if (!before) {
        const error = new Error("Assessment not found");
        error.code = "P2025";
        throw error;
      }
      const updated = await tx.assessment.update({ where: { id: req.params.id }, data });
      return { result: updated, before: { title: before.title, status: before.status }, after: { title: updated.title, status: updated.status } };
    });
    return res.json({ message: "Assessment updated", assessment });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Assessment not found" });
    return fail(res, error, "Failed to update assessment");
  }
};

const listAssessmentAttempts = async (req, res) => {
  try {
    const attempts = await prisma.assessmentAttempt.findMany({
      where: { assessmentId: req.params.assessmentId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        assessment: { select: { id: true, title: true, passingScore: true } },
      },
      orderBy: { startedAt: "desc" },
    });
    return res.json({ attempts });
  } catch (error) {
    return fail(res, error, "Failed to fetch assessment attempts");
  }
};

const gradeAssessmentAttempt = async (req, res) => {
  const score = Number(req.body?.score);
  if (!Number.isFinite(score) || score < 0) return res.status(400).json({ message: "A non-negative score is required" });
  try {
    const attempt = await auditedTransaction(req, "ASSESSMENT_ATTEMPT_GRADED", "AssessmentAttempt", async (tx) => {
      const before = await tx.assessmentAttempt.findUnique({ where: { id: req.params.attemptId } });
      if (!before) {
        const error = new Error("Assessment attempt not found");
        error.code = "P2025";
        throw error;
      }
      const updated = await tx.assessmentAttempt.update({
        where: { id: req.params.attemptId },
        data: { score, status: "GRADED", gradedAt: new Date() },
      });
      return { result: updated, before: { status: before.status, score: before.score }, after: { status: updated.status, score } };
    });
    return res.json({ message: "Assessment attempt graded", attempt });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Assessment attempt not found" });
    return fail(res, error, "Failed to grade assessment attempt");
  }
};

// Public catalogue: only PUBLISHED courses are ever exposed. Instructor
// drafts, submitted or rejected courses stay invisible to the public.
const publicCourseSelect = {
  id: true,
  title: true,
  description: true,
  category: true,
  level: true,
  durationWeeks: true,
  price: true,
  currency: true,
  individualPurchaseEnabled: true,
  createdAt: true,
  instructor: { select: { id: true, name: true } },
};

const listPublicCourses = async (req, res) => {
  try {
    const courses = await prisma.course.findMany({
      where: { status: "PUBLISHED" },
      select: publicCourseSelect,
      orderBy: { createdAt: "desc" },
    });
    return res.json({ courses });
  } catch (error) {
    return fail(res, error, "Failed to fetch courses");
  }
};

const getPublicCourse = async (req, res) => {
  try {
    const course = await prisma.course.findFirst({
      where: { id: req.params.id, status: "PUBLISHED" },
      select: publicCourseSelect,
    });
    if (!course) return res.status(404).json({ message: "Course not found" });
    return res.json({ course });
  } catch (error) {
    return fail(res, error, "Failed to fetch course");
  }
};

// Learner-initiated individual course purchase. Creates a PENDING purchase
// and a PENDING payment record; access is only granted after a Super Admin
// records a verified SUCCEEDED payment for the purchase.
const purchaseCourse = async (req, res) => {
  try {
    const course = await prisma.course.findFirst({
      where: { id: req.params.id, status: "PUBLISHED" },
      select: { id: true, title: true, price: true, currency: true, individualPurchaseEnabled: true },
    });
    if (!course) return res.status(404).json({ message: "Course not found" });
    if (!course.individualPurchaseEnabled || course.price == null || Number(course.price) <= 0) {
      return res.status(400).json({ message: "This course is not available for individual purchase" });
    }

    const existing = await prisma.coursePurchase.findFirst({
      where: { learnerId: req.user.userId, courseId: course.id, status: { in: ["PENDING", "PAID"] } },
      orderBy: { createdAt: "desc" },
      include: {
        payments: { where: { status: "SUCCEEDED" }, select: { id: true } },
      },
    });
    if (existing?.status === "PAID" || existing?.payments?.length) {
      return res.status(409).json({ message: "You already have access to this course" });
    }
    if (existing) {
      return res.status(200).json({ message: "Purchase already pending verification", purchase: existing });
    }

    const amount = Number(course.price);
    const purchase = await prisma.$transaction(async (tx) => {
      const created = await tx.coursePurchase.create({
        data: {
          learnerId: req.user.userId,
          courseId: course.id,
          amount,
          currency: course.currency || "INR",
          status: "PENDING",
        },
      });
      await tx.paymentTransaction.create({
        data: {
          type: "INDIVIDUAL_COURSE_PURCHASE",
          status: "PENDING",
          amount,
          currency: course.currency || "INR",
          userId: req.user.userId,
          coursePurchaseId: created.id,
        },
      });
      return created;
    });

    return res.status(201).json({
      message: "Purchase recorded. Course access is activated once the payment is verified.",
      purchase,
    });
  } catch (error) {
    return fail(res, error, "Failed to start course purchase");
  }
};

const listMyPurchases = async (req, res) => {
  try {
    const purchases = await prisma.coursePurchase.findMany({
      where: { learnerId: req.user.userId },
      include: {
        course: { select: { id: true, title: true, category: true, status: true } },
        payments: { select: { id: true, status: true, amount: true, providerReference: true, createdAt: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return res.json({ purchases });
  } catch (error) {
    return fail(res, error, "Failed to fetch purchases");
  }
};

module.exports = {
  listCourses,
  listPublicCourses,
  getPublicCourse,
  purchaseCourse,
  listMyPurchases,
  createCourse,
  updateCourse,
  reviewCourse,
  listContent,
  createContent,
  reviewContent,
  listAssessments,
  createAssessment,
  updateAssessment,
  listAssessmentAttempts,
  gradeAssessmentAttempt,
};
