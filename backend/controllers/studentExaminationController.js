
const prisma = require("../prisma");

// GET Student Examinations
const getStudentExaminations = async (req, res) => {
  try {
    const userId = req.user.userId;

    const studentRecord = await prisma.studentRecord.findFirst({
      where: {
        userId,
        isActive: true,
      },
      select: {
        organisationId: true,
        classId: true,
      },
    });

    if (!studentRecord) {
      return res.status(404).json({
        message: "No active student record found.",
      });
    }

    if (!studentRecord.classId) {
      return res.status(200).json({
        message: "No class assigned to this student.",
        examinations: [],
      });
    }

    const examinations = await prisma.examination.findMany({
      where: {
        classId: studentRecord.classId,
        status: "PUBLISHED",
        class: {
          organisationId: studentRecord.organisationId,
        },
      },
      select: {
        id: true,
        title: true,
        description: true,
        duration: true,
        totalMarks: true,
        passingMarks: true,
        startTime: true,
        endTime: true,
        examFee: true,
        status: true,

        subject: {
          select: {
            id: true,
            name: true,
          },
        },

        registrations: {
          where: { userId },
          select: {
            id: true,
            status: true,
            paymentStatus: true,
            amountPaid: true,
          },
        },

        attempts: {
          where: { userId },
          select: {
            id: true,
            attemptNumber: true,
            status: true,
            startedAt: true,
            submittedAt: true,
          },
          orderBy: {
            attemptNumber: "desc",
          },
        },

        results: {
          where: {
            userId,
            isPublished: true,
          },
          select: {
            obtainedMarks: true,
            totalMarks: true,
            percentage: true,
            isPassed: true,
          },
        },
      },

      orderBy: {
        startTime: "asc",
      },
    });

    const formattedExaminations = examinations.map((exam) => {
      const registration = exam.registrations[0] || null;
      const latestAttempt = exam.attempts[0] || null;
      const result = exam.results[0] || null;

      let studentStatus = "NOT_REGISTERED";

      if (result) {
        studentStatus = "RESULT_PUBLISHED";
      } else if (latestAttempt?.status === "IN_PROGRESS") {
        studentStatus = "IN_PROGRESS";
      } else if (
        latestAttempt?.status === "SUBMITTED" ||
        latestAttempt?.status === "EVALUATED"
      ) {
        studentStatus = "SUBMITTED";
      } else if (registration?.status === "REGISTERED") {
        studentStatus = "REGISTERED";
      }

      return {
        id: exam.id,
        title: exam.title,
        description: exam.description,
        subject: exam.subject,
        duration: exam.duration,
        totalMarks: exam.totalMarks,
        passingMarks: exam.passingMarks,
        startTime: exam.startTime,
        endTime: exam.endTime,
        examFee: exam.examFee,
        registration,
        latestAttempt,
        result,
        studentStatus,
      };
    });

    return res.status(200).json({
      message: "Student examinations loaded successfully.",
      examinations: formattedExaminations,
    });
  } catch (error) {
    console.error("Student examinations error:", error);

    return res.status(500).json({
      message: "Unable to load student examinations.",
    });
  }
};


// START OR RESUME STUDENT EXAMINATION
const startStudentExamination = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { examinationId } = req.params;
    const now = new Date();

    const studentRecord = await prisma.studentRecord.findFirst({
      where: {
        userId,
        isActive: true,
      },
      select: {
        organisationId: true,
        classId: true,
      },
    });

    if (!studentRecord || !studentRecord.classId) {
      return res.status(403).json({
        message: "Active student class not found.",
      });
    }

    const examination = await prisma.examination.findFirst({
      where: {
        id: examinationId,
        classId: studentRecord.classId,
        status: "PUBLISHED",
        class: {
          organisationId: studentRecord.organisationId,
        },
      },
      select: {
        id: true,
        title: true,
        duration: true,
        totalMarks: true,
        startTime: true,
        endTime: true,
        examFee: true,
        questions: {
          orderBy: {
            order: "asc",
          },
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
      return res.status(404).json({
        message: "Examination not found or not available.",
      });
    }

    if (examination.startTime && now < examination.startTime) {
      return res.status(403).json({
        message: "Examination has not started yet.",
      });
    }

    if (examination.endTime && now > examination.endTime) {
      return res.status(403).json({
        message: "Examination time has ended.",
      });
    }

    if (
      examination.duration <= 0 ||
      examination.questions.length === 0
    ) {
      return res.status(400).json({
        message: "Examination is not properly configured.",
      });
    }

    const registration =
      await prisma.examinationRegistration.findUnique({
        where: {
          examinationId_userId: {
            examinationId,
            userId,
          },
        },
      });

    if (!registration || registration.status !== "REGISTERED") {
      return res.status(403).json({
        message: "Please complete examination registration first.",
      });
    }

    if (
      Number(examination.examFee) > 0 &&
      registration.paymentStatus !== "SUCCESS"
    ) {
      return res.status(403).json({
        message: "Please complete examination payment first.",
      });
    }

    let attempt = await prisma.examinationAttempt.findFirst({
      where: {
        examinationId,
        userId,
        status: "IN_PROGRESS",
      },
      orderBy: {
        attemptNumber: "desc",
      },
      include: {
        answers: {
          select: {
            questionId: true,
            answerText: true,
            selectedOption: true,
          },
        },
      },
    });

    if (attempt) {
      const attemptDeadline = new Date(
        attempt.startedAt.getTime() +
          examination.duration * 60 * 1000
      );

      const deadline =
        examination.endTime &&
        examination.endTime < attemptDeadline
          ? examination.endTime
          : attemptDeadline;

      if (now >= deadline) {
        await prisma.examinationAttempt.update({
          where: {
            id: attempt.id,
          },
          data: {
            status: "EXPIRED",
          },
        });

        return res.status(403).json({
          message: "Your examination time has expired.",
        });
      }
    } else {
      const previousAttempt =
        await prisma.examinationAttempt.findFirst({
          where: {
            examinationId,
            userId,
          },
        });

      if (previousAttempt) {
        return res.status(403).json({
          message: "You have already used your examination attempt.",
        });
      }

      attempt = await prisma.examinationAttempt.create({
        data: {
          examinationId,
          userId,
          registrationId: registration.id,
          attemptNumber: 1,
          status: "IN_PROGRESS",
        },
        include: {
          answers: {
            select: {
              questionId: true,
              answerText: true,
              selectedOption: true,
            },
          },
        },
      });
    }

    const attemptDeadline = new Date(
      attempt.startedAt.getTime() +
        examination.duration * 60 * 1000
    );

    const deadline =
      examination.endTime &&
      examination.endTime < attemptDeadline
        ? examination.endTime
        : attemptDeadline;

    return res.status(200).json({
      message: "Examination started successfully.",

      examination: {
        id: examination.id,
        title: examination.title,
        duration: examination.duration,
        totalMarks: examination.totalMarks,
        deadline,
        questions: examination.questions,
      },

      attempt: {
        id: attempt.id,
        attemptNumber: attempt.attemptNumber,
        startedAt: attempt.startedAt,
        answers: attempt.answers,
      },
    });
  } catch (error) {
    console.error("Start examination error:", error);

    return res.status(500).json({
      message: "Unable to start examination.",
    });
  }
};


// SAVE STUDENT EXAMINATION ANSWER
const saveStudentExaminationAnswer = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { attemptId } = req.params;
    const { questionId, answerText, selectedOption } = req.body;

    if (!questionId) {
      return res.status(400).json({
        message: "Question ID is required.",
      });
    }

    const attempt = await prisma.examinationAttempt.findFirst({
      where: {
        id: attemptId,
        userId,
      },
      include: {
        examination: {
          select: {
            id: true,
            duration: true,
            endTime: true,
          },
        },
      },
    });

    if (!attempt) {
      return res.status(404).json({
        message: "Examination attempt not found.",
      });
    }

    if (attempt.status !== "IN_PROGRESS") {
      return res.status(403).json({
        message: "This examination attempt is no longer active.",
      });
    }

    const now = new Date();

    const durationDeadline = new Date(
      attempt.startedAt.getTime() +
        attempt.examination.duration * 60 * 1000
    );

    const deadline =
      attempt.examination.endTime &&
      attempt.examination.endTime < durationDeadline
        ? attempt.examination.endTime
        : durationDeadline;

    if (now >= deadline) {
      await prisma.examinationAttempt.update({
        where: {
          id: attempt.id,
        },
        data: {
          status: "EXPIRED",
        },
      });

      return res.status(403).json({
        message: "Examination time has expired.",
      });
    }

    const question = await prisma.examinationQuestion.findFirst({
      where: {
        id: questionId,
        examinationId: attempt.examinationId,
      },
      select: {
        id: true,
        questionType: true,
      },
    });

    if (!question) {
      return res.status(404).json({
        message: "Question not found in this examination.",
      });
    }

    const objectiveTypes = ["MCQ", "TRUE_FALSE"];
    const writtenTypes = ["SHORT_ANSWER", "LONG_ANSWER"];

    let answerData = {
      answerText: null,
      selectedOption: null,
    };

    if (objectiveTypes.includes(question.questionType)) {
      if (
        typeof selectedOption !== "string" ||
        selectedOption.trim() === ""
      ) {
        return res.status(400).json({
          message: "Please select an answer option.",
        });
      }

      if (selectedOption.length > 1000) {
        return res.status(400).json({
          message: "Selected option is too long.",
        });
      }

      answerData.selectedOption = selectedOption.trim();
    } else if (writtenTypes.includes(question.questionType)) {
      if (
        typeof answerText !== "string" ||
        answerText.trim() === ""
      ) {
        return res.status(400).json({
          message: "Please enter your answer.",
        });
      }

      if (answerText.length > 10000) {
        return res.status(400).json({
          message: "Answer cannot exceed 10000 characters.",
        });
      }

      answerData.answerText = answerText.trim();
    } else {
      return res.status(400).json({
        message: "Unsupported question type.",
      });
    }

    const savedAnswer = await prisma.examinationAnswer.upsert({
      where: {
        attemptId_questionId: {
          attemptId,
          questionId,
        },
      },
      update: answerData,
      create: {
        attemptId,
        questionId,
        ...answerData,
      },
      select: {
        id: true,
        questionId: true,
        answerText: true,
        selectedOption: true,
      },
    });

    return res.status(200).json({
      message: "Answer saved successfully.",
      answer: savedAnswer,
    });
  } catch (error) {
    console.error("Save examination answer error:", error);

    return res.status(500).json({
      message: "Unable to save examination answer.",
    });
  }
};

// SUBMIT STUDENT EXAMINATION
const submitStudentExamination = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { attemptId } = req.params;

    const attempt = await prisma.examinationAttempt.findFirst({
      where: {
        id: attemptId,
        userId,
      },
      include: {
        examination: {
          include: {
            questions: {
              orderBy: {
                order: "asc",
              },
              select: {
                id: true,
                questionType: true,
                correctAnswer: true,
                marks: true,
                negativeMarks: true,
              },
            },
          },
        },
        answers: true,
      },
    });

    if (!attempt) {
      return res.status(404).json({
        message: "Examination attempt not found.",
      });
    }

    if (attempt.status !== "IN_PROGRESS") {
      return res.status(403).json({
        message: "This examination has already been submitted or expired.",
      });
    }

    const now = new Date();

    const durationDeadline = new Date(
      attempt.startedAt.getTime() +
        attempt.examination.duration * 60 * 1000
    );

    const deadline =
      attempt.examination.endTime &&
      attempt.examination.endTime < durationDeadline
        ? attempt.examination.endTime
        : durationDeadline;

    if (now >= deadline) {
      await prisma.examinationAttempt.update({
        where: { id: attemptId },
        data: {
          status: "EXPIRED",
        },
      });

      return res.status(403).json({
        message: "Examination time has expired.",
      });
    }

    const questions = attempt.examination.questions;

    if (questions.length === 0) {
      return res.status(400).json({
        message: "This examination has no questions.",
      });
    }

    const writtenQuestions = questions.filter((question) =>
      ["SHORT_ANSWER", "LONG_ANSWER"].includes(question.questionType)
    );

    const answerMap = new Map(
      attempt.answers.map((answer) => [answer.questionId, answer])
    );

    let obtainedMarks = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;

    const answerUpdates = [];

    // Evaluate objective questions only.
    for (const question of questions) {
      if (
        !["MCQ", "TRUE_FALSE"].includes(question.questionType)
      ) {
        continue;
      }

      const answer = answerMap.get(question.id);

      if (
        !answer ||
        answer.selectedOption == null ||
        String(answer.selectedOption).trim() === ""
      ) {
        unansweredCount++;
        continue;
      }

      const submitted = String(answer.selectedOption)
        .trim()
        .toLowerCase();

      const correct = String(question.correctAnswer || "")
        .trim()
        .toLowerCase();

      const isCorrect = submitted === correct;

      const awardedMarks = isCorrect
        ? Number(question.marks || 0)
        : -Number(question.negativeMarks || 0);

      if (isCorrect) {
        correctCount++;
      } else {
        wrongCount++;
      }

      obtainedMarks += awardedMarks;

      answerUpdates.push({
        id: answer.id,
        isCorrect,
        awardedMarks,
      });
    }

    obtainedMarks = Math.max(0, obtainedMarks);

    const totalMarks = Number(
      attempt.examination.totalMarks
    );

    if (totalMarks <= 0) {
      return res.status(400).json({
        message: "Invalid examination total marks.",
      });
    }

    // Written answers require Teacher evaluation.
    const hasWrittenQuestions = writtenQuestions.length > 0;

    const percentage = hasWrittenQuestions
      ? null
      : Math.min(100, (obtainedMarks / totalMarks) * 100);

    const passingMarks = Number(
      attempt.examination.passingMarks || 0
    );

    const isPassed = hasWrittenQuestions
      ? null
      : obtainedMarks >= passingMarks;

    const submission = await prisma.$transaction(async (tx) => {
      // Save objective question evaluation.
      for (const item of answerUpdates) {
        await tx.examinationAnswer.update({
          where: {
            id: item.id,
          },
          data: {
            isCorrect: item.isCorrect,
            awardedMarks: item.awardedMarks,
          },
        });
      }

      // Mark attempt as submitted.
      const updatedAttempt =
        await tx.examinationAttempt.update({
          where: {
            id: attemptId,
          },
          data: {
            status: "SUBMITTED",
            submittedAt: now,
            score: hasWrittenQuestions ? null : obtainedMarks,
          },
        });

      let createdResult = null;

      // Create an unpublished result only when every question
      // can be automatically evaluated.
      if (!hasWrittenQuestions) {
        createdResult = await tx.examinationResult.create({
          data: {
            examinationId: attempt.examinationId,
            attemptId,
            userId,
            totalMarks,
            obtainedMarks,
            percentage,
            isPassed,
            isPublished: false,
            publishedAt: null,
          },
        });
      }

      return {
        updatedAttempt,
        createdResult,
      };
    });

    return res.status(200).json({
      message: hasWrittenQuestions
        ? "Examination submitted successfully. Written answers require manual evaluation."
        : "Examination submitted successfully. Your result is awaiting publication.",

      submission: {
        attemptId,
        status: "SUBMITTED",
        totalQuestions: questions.length,
        correctAnswers: correctCount,
        wrongAnswers: wrongCount,
        unanswered: unansweredCount,
        writtenQuestionsPending: writtenQuestions.length,
        resultPublished: false,
      },

      result: submission.createdResult
        ? {
            totalMarks,
            obtainedMarks,
            percentage: Number(percentage.toFixed(2)),
            passingMarks,
            isPassed,
            status: isPassed ? "PASS" : "FAIL",
            isPublished: false,
          }
        : null,
    });
  } catch (error) {
    console.error("Submit student examination error:", error);

    return res.status(500).json({
      message: "Unable to submit examination.",
    });
  }
};


module.exports = {
  getStudentExaminations,
  startStudentExamination,
  saveStudentExaminationAnswer,
  submitStudentExamination,
};