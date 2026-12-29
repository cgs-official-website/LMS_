
const prisma = require("../prisma");
const crypto = require("crypto");

// START LEARNER EXAMINATION
exports.startLearnerExamination = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { examinationId } = req.params;

    const examination = await prisma.examination.findFirst({
      where: {
        id: examinationId,
        status: "PUBLISHED",
        course: {
          is: {
            organisationId: null,
            status: "PUBLISHED",
          },
        },
      },
      include: {
        course: { select: { id: true, title: true } },
        questions: {
          orderBy: { order: "asc" },
          select: {
            id: true,
            question: true,
            questionType: true,
            options: true,
            marks: true,
            negativeMarks: true,
            order: true,
          },
        },
      },
    });

    if (!examination) {
      return res.status(404).json({ message: "Examination not found" });
    }

    const now = new Date();

    if (examination.startTime && now < examination.startTime) {
      return res.status(400).json({ message: "Examination has not started yet" });
    }

    if (examination.endTime && now >= examination.endTime) {
      return res.status(400).json({ message: "Examination has ended" });
    }

    if (!examination.duration || examination.duration <= 0) {
      return res.status(400).json({ message: "Invalid examination duration" });
    }

    if (examination.questions.length === 0) {
      return res.status(400).json({ message: "No questions available" });
    }

    const enrolment = await prisma.enrolment.findFirst({
      where: {
        userId,
        courseId: examination.courseId,
        status: { in: ["ACTIVE", "COMPLETED"] },
      },
    });

    if (!enrolment) {
      return res.status(403).json({ message: "You are not enrolled in this course" });
    }

    const registration = await prisma.examinationRegistration.findUnique({
      where: {
        examinationId_userId: { examinationId, userId },
      },
    });

    if (
      !registration ||
      registration.status !== "REGISTERED" ||
      registration.paymentStatus !== "SUCCESS"
    ) {
      return res.status(403).json({
        message: "Please register and complete examination payment first",
      });
    }

    let attempt = await prisma.examinationAttempt.findFirst({
      where: { examinationId, userId },
      orderBy: { attemptNumber: "desc" },
    });

    if (attempt && attempt.status !== "IN_PROGRESS") {
      return res.status(409).json({
        message: "You have already completed this examination",
      });
    }

    if (attempt) {
      const deadline = new Date(
        attempt.startedAt.getTime() + examination.duration * 60 * 1000
      );

      if (now >= deadline) {
        await prisma.examinationAttempt.update({
          where: { id: attempt.id },
          data: { status: "EXPIRED", submittedAt: now },
        });

        return res.status(400).json({ message: "Examination time has expired" });
      }
    } else {
      attempt = await prisma.examinationAttempt.create({
        data: {
          examinationId,
          userId,
          registrationId: registration.id,
          attemptNumber: 1,
          status: "IN_PROGRESS",
        },
      });
    }

    const deadline = new Date(
      attempt.startedAt.getTime() + examination.duration * 60 * 1000
    );

    return res.status(200).json({
      message: "Examination started successfully",
      attempt,
      examination: {
        id: examination.id,
        title: examination.title,
        duration: examination.duration,
        totalMarks: examination.totalMarks,
        questions: examination.questions,
      },
      deadline,
    });
  } catch (error) {
    console.error("Start learner examination error:", error);
    return res.status(500).json({ message: "Unable to start examination" });
  }
};

// SAVE LEARNER EXAMINATION ANSWER
exports.saveLearnerExaminationAnswer = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { attemptId } = req.params;
    const { questionId, selectedOption, answerText } = req.body;

    const attempt = await prisma.examinationAttempt.findFirst({
      where: { id: attemptId, userId },
      include: { examination: true },
    });

    if (!attempt || attempt.status !== "IN_PROGRESS") {
      return res.status(404).json({ message: "Active examination attempt not found" });
    }

    const deadline = new Date(
      attempt.startedAt.getTime() + attempt.examination.duration * 60 * 1000
    );

    if (
      new Date() >= deadline ||
      (attempt.examination.endTime && new Date() >= attempt.examination.endTime)
    ) {
      await prisma.examinationAttempt.update({
        where: { id: attemptId },
        data: { status: "EXPIRED", submittedAt: new Date() },
      });

      return res.status(400).json({ message: "Examination time has expired" });
    }

    const question = await prisma.examinationQuestion.findFirst({
      where: {
        id: questionId,
        examinationId: attempt.examinationId,
      },
    });

    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    const objective = ["MCQ", "TRUE_FALSE"].includes(question.questionType);

    if (objective && !selectedOption) {
      return res.status(400).json({ message: "Please select an answer" });
    }

    if (!objective && !answerText?.trim()) {
      return res.status(400).json({ message: "Please enter your answer" });
    }

    const answer = await prisma.examinationAnswer.upsert({
      where: {
        attemptId_questionId: { attemptId, questionId },
      },
      update: {
        selectedOption: objective ? String(selectedOption) : null,
        answerText: objective ? null : answerText.trim(),
      },
      create: {
        attemptId,
        questionId,
        selectedOption: objective ? String(selectedOption) : null,
        answerText: objective ? null : answerText.trim(),
      },
    });

    return res.status(200).json({
      message: "Answer saved successfully",
      answer,
    });
  } catch (error) {
    console.error("Save learner answer error:", error);
    return res.status(500).json({ message: "Unable to save answer" });
  }
};

// SUBMIT LEARNER EXAMINATION AND AUTOMATICALLY EVALUATE MCQ
exports.submitLearnerExamination = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { attemptId } = req.params;

    const attempt = await prisma.examinationAttempt.findFirst({
      where: { id: attemptId, userId },
      include: {
        examination: {
          include: {
            course: { select: { title: true } },
            questions: true,
          },
        },
        answers: true,
      },
    });

    if (!attempt || attempt.status !== "IN_PROGRESS") {
      return res.status(404).json({
        message: "Active examination attempt not found",
      });
    }

    const now = new Date();
    const deadline = new Date(
      attempt.startedAt.getTime() +
        attempt.examination.duration * 60 * 1000
    );

    if (
      now >= deadline ||
      (attempt.examination.endTime && now >= attempt.examination.endTime)
    ) {
      await prisma.examinationAttempt.update({
        where: { id: attemptId },
        data: { status: "EXPIRED", submittedAt: now },
      });

      return res.status(400).json({
        message: "Examination time has expired",
      });
    }

    const questions = attempt.examination.questions;

    const writtenQuestions = questions.filter((question) =>
      ["SHORT_ANSWER", "LONG_ANSWER"].includes(question.questionType)
    );

    if (writtenQuestions.length > 0) {
      return res.status(400).json({
        message: "Written questions require manual evaluation.",
      });
    }

    const answerMap = new Map(
      attempt.answers.map((answer) => [answer.questionId, answer])
    );

    let obtainedMarks = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;

    const answerUpdates = [];

    for (const question of questions) {
      const answer = answerMap.get(question.id);

      let isCorrect = false;
      let awardedMarks = 0;

      if (answer?.selectedOption != null) {
        const submitted = String(answer.selectedOption)
          .trim()
          .toLowerCase();

        const correct = String(question.correctAnswer || "")
          .trim()
          .toLowerCase();

        isCorrect = submitted === correct;

        if (isCorrect) {
          awardedMarks = Number(question.marks || 0);
          correctCount += 1;
        } else {
          awardedMarks = -Number(question.negativeMarks || 0);
          wrongCount += 1;
        }

        answerUpdates.push({
          id: answer.id,
          isCorrect,
          awardedMarks,
        });
      } else {
        unansweredCount += 1;
      }

      obtainedMarks += awardedMarks;
    }

    obtainedMarks = Math.max(0, obtainedMarks);

    const totalMarks = Number(attempt.examination.totalMarks);

    if (totalMarks <= 0) {
      return res.status(400).json({
        message: "Invalid examination total marks",
      });
    }

    const percentage = Math.min(
      100,
      (obtainedMarks / totalMarks) * 100
    );

    const passingMarks = Number(
      attempt.examination.passingMarks || 0
    );

    const isPassed = obtainedMarks >= passingMarks;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { name: true },
    });

    if (!user) {
      return res.status(404).json({
        message: "Learner not found",
      });
    }

    const finalResult = await prisma.$transaction(async (tx) => {
      for (const item of answerUpdates) {
        await tx.examinationAnswer.update({
          where: { id: item.id },
          data: {
            isCorrect: item.isCorrect,
            awardedMarks: item.awardedMarks,
          },
        });
      }

      const updatedAttempt = await tx.examinationAttempt.update({
        where: { id: attemptId },
        data: {
          status: "EVALUATED",
          submittedAt: now,
          score: obtainedMarks,
        },
      });

      const createdResult = await tx.examinationResult.create({
        data: {
          examinationId: attempt.examinationId,
          attemptId,
          userId,
          totalMarks,
          obtainedMarks,
          percentage,
          isPassed,
          isPublished: true,
          publishedAt: now,
        },
      });

      let certificate = null;

      if (isPassed) {
        const certificateNumber =
          `NEX-${Date.now()}-${crypto
            .randomBytes(3)
            .toString("hex")
            .toUpperCase()}`;

        const verificationCode = crypto
          .randomBytes(16)
          .toString("hex")
          .toUpperCase();

        certificate = await tx.certificate.create({
          data: {
            certificateNumber,
            verificationCode,
            userId,
            organisationId: null,
            courseId: attempt.examination.courseId,
            examinationId: attempt.examinationId,
            resultId: createdResult.id,
            type: "EXAM_PASS",
            status: "ACTIVE",
            recipientName: user.name,
            courseTitle: attempt.examination.course?.title || null,
            examinationTitle: attempt.examination.title,
          },
        });
      }

      return {
        updatedAttempt,
        createdResult,
        certificate,
      };
    });

    return res.status(200).json({
      message: "Examination evaluated successfully",
      result: {
        totalQuestions: questions.length,
        correctAnswers: correctCount,
        wrongAnswers: wrongCount,
        unanswered: unansweredCount,
        totalMarks,
        obtainedMarks,
        percentage: Number(percentage.toFixed(2)),
        passingMarks,
        status: isPassed ? "PASS" : "FAIL",
        isPassed,
      },
      certificate: finalResult.certificate,
    });
  } catch (error) {
    console.error("Submit learner examination error:", error);
    return res.status(500).json({
      message: "Unable to evaluate examination",
    });
  }
};
