
const express = require("express");
const router = express.Router();

const {
  getStudentProfile,
  updateStudentProfile,
} = require("../controllers/studentProfileController");
const {
  getStudentFeedback,
  submitStudentFeedback,
} = require("../controllers/studentFeedbackController");
const {
  authenticateToken,
} = require("../middleware/authMiddleware");

const authorizeRoles = require("../middleware/roleMiddleware");
const prisma = require("../prisma");
const { getStudentPermissions } = require("../controllers/studentController");

const {
  getStudentSubjects,
} = require("../controllers/studentSubjectController");

const {
  getStudentTimetable,
} = require("../controllers/studentTimetableController");

const {
  getStudentAttendance,
} = require("../controllers/studentAttendanceController");

const {
  getStudentStudyMaterials,
} = require("../controllers/studentStudyMaterialController");

const {
  getStudentAssignments,
  submitStudentAssignment,
} = require("../controllers/studentAssignmentController");

const {
  getStudentExaminations,
  startStudentExamination,
  saveStudentExaminationAnswer,
  submitStudentExamination,
} = require("../controllers/studentExaminationController");
const {
  getStudentResults,
} = require("../controllers/studentResultController");

const {
  getStudentNotifications,
  markStudentNotificationAsRead,
} = require("../controllers/studentNotificationController");
const {
  getStudentFaculty,
  getStudentFacultyConversations,
  getStudentFacultyMessages,
  sendStudentFacultyMessage,
} = require("../controllers/studentFacultyCommunicationController");
const {
  getStudentAnnouncements,
} = require("../controllers/studentAnnouncementController");


// GET Student Dashboard
router.get(
  "/dashboard",
  authenticateToken,
  authorizeRoles("STUDENT"),
  async (req, res) => {
    try {
      const userId = req.user.userId;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
        },
      });

      if (!user) {
        return res.status(404).json({
          message: "Student account not found.",
        });
      }

      const studentRecord = await prisma.studentRecord.findFirst({
        where: {
          userId,
          isActive: true,
        },
        include: {
          organisation: {
            select: {
              name: true,
            },
          },
          class: {
            include: {
              classSubjects: {
                include: {
                  subject: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                },
              },
            },
          },
          attendanceRecords: {
            select: {
              status: true,
            },
          },
        },
      });

      if (!studentRecord) {
        return res.status(404).json({
          message: "No active institutional student record found.",
        });
      }

      const now = new Date();
      const currentTime = now.toTimeString().slice(0, 5);

      const weekdays = [
        "SUNDAY",
        "MONDAY",
        "TUESDAY",
        "WEDNESDAY",
        "THURSDAY",
        "FRIDAY",
        "SATURDAY",
      ];

      const today = weekdays[now.getDay()];
      const classId = studentRecord.classId;

      let upcomingClasses = [];
      let pendingAssignments = 0;
      let upcomingExams = 0;

      if (classId) {
        const [timetable, assignments, exams] =
          await Promise.all([
            prisma.timetableEntry.findMany({
              where: {
                classId,
                day: today,
                isActive: true,
              },
              include: {
                subject: {
                  select: {
                    name: true,
                  },
                },
                teacher: {
                  select: {
                    name: true,
                  },
                },
              },
              orderBy: {
                startTime: "asc",
              },
            }),

            prisma.assignment.findMany({
              where: {
                classId,
                status: "PUBLISHED",
                OR: [
                  { dueDate: null },
                  { dueDate: { gte: now } },
                ],
              },
              include: {
                submissions: {
                  where: { userId },
                  select: {
                    status: true,
                  },
                },
              },
            }),

            prisma.examination.count({
              where: {
                classId,
                status: "PUBLISHED",
                startTime: {
                  gte: now,
                },
              },
            }),
          ]);

        upcomingClasses = timetable
          .filter((item) => item.startTime >= currentTime)
          .map((item) => ({
            id: item.id,
            subjectName: item.subject.name,
            teacherName: item.teacher.name,
            time: `${item.startTime} - ${item.endTime}`,
            roomName: item.roomName,
          }));

        pendingAssignments = assignments.filter(
          (assignment) =>
            assignment.submissions.length === 0 ||
            assignment.submissions[0].status ===
              "RESUBMIT_REQUIRED"
        ).length;

        upcomingExams = exams;
      }

      const attendanceRecords =
        studentRecord.attendanceRecords;

      const eligibleAttendance = attendanceRecords.filter(
        (record) => record.status !== "EXCUSED"
      );

      const attendedClasses = eligibleAttendance.filter(
        (record) =>
          record.status === "PRESENT" ||
          record.status === "LATE"
      ).length;

      const attendancePercentage =
        eligibleAttendance.length > 0
          ? Math.round(
              (attendedClasses / eligibleAttendance.length) * 100
            )
          : null;

      const totalSubjects =
        studentRecord.class?.classSubjects.length || 0;

      return res.status(200).json({
        message: "Student dashboard loaded successfully.",
        data: {
          id: user.id,
          name: user.name,
          email: user.email,

          institutionName: studentRecord.organisation.name,
          studentId: studentRecord.rollNumber || "Not assigned",

          className: studentRecord.class
            ? `${studentRecord.class.name}${
                studentRecord.class.section
                  ? " - " + studentRecord.class.section
                  : ""
              }`
            : "Not assigned",

          academicYear: studentRecord.admissionYear
            ? String(studentRecord.admissionYear)
            : "Not available",

          totalSubjects,
          upcomingClasses: upcomingClasses.length,
          pendingAssignments,
          upcomingExams,
          attendancePercentage,
          academicProgress: null,
          recentClasses: upcomingClasses,
          announcements: [],
        },
      });
    } catch (error) {
      console.error("Student dashboard error:", error);

      return res.status(500).json({
        message: "Unable to load student dashboard.",
      });
    }
  }
);


// STUDENT PROFILE
router.get(
  "/profile",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentProfile
);

router.put(
  "/profile",
  authenticateToken,
  authorizeRoles("STUDENT"),
  updateStudentProfile
);


// STUDENT SUBJECTS
router.get(
  "/subjects",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentSubjects
);


// STUDENT TIMETABLE
router.get(
  "/timetable",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentTimetable
);


// STUDENT ATTENDANCE
router.get(
  "/attendance",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentAttendance
);


// STUDENT STUDY MATERIALS
router.get(
  "/study-materials",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentStudyMaterials
);


// STUDENT ASSIGNMENTS
router.get(
  "/assignments",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentAssignments
);

router.post(
  "/assignments/:assignmentId/submit",
  authenticateToken,
  authorizeRoles("STUDENT"),
  submitStudentAssignment
);


// STUDENT EXAMINATIONS
router.get(
  "/examinations",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentExaminations
);

// START STUDENT EXAMINATION
router.post(
  "/examinations/:examinationId/start",
  authenticateToken,
  authorizeRoles("STUDENT"),
  startStudentExamination
);
// SAVE STUDENT EXAMINATION ANSWER
router.post(
  "/examinations/attempts/:attemptId/answers",
  authenticateToken,
  authorizeRoles("STUDENT"),
  saveStudentExaminationAnswer
);

// SUBMIT STUDENT EXAMINATION
router.post(
  "/examinations/attempts/:attemptId/submit",
  authenticateToken,
  authorizeRoles("STUDENT"),
  submitStudentExamination
);


// STUDENT RESULTS
router.get(
  "/results",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentResults
);


// STUDENT NOTIFICATIONS
router.get(
  "/notifications",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentNotifications
);

router.patch(
  "/notifications/:notificationId/read",
  authenticateToken,
  authorizeRoles("STUDENT"),
  markStudentNotificationAsRead
);


// STUDENT ANNOUNCEMENTS
router.get(
  "/announcements",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentAnnouncements
);
// STUDENT FACULTY COMMUNICATION

router.get(
  "/faculty",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentFaculty
);

router.get(
  "/faculty/conversations",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentFacultyConversations
);

router.get(
  "/faculty/conversations/:conversationId/messages",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentFacultyMessages
);

router.post(
  "/faculty/messages",
  authenticateToken,
  authorizeRoles("STUDENT"),
  sendStudentFacultyMessage
);
// Student Subject Feedback
router.get(
  "/feedback",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentFeedback
);

router.post(
  "/feedback",
  authenticateToken,
  authorizeRoles("STUDENT"),
  submitStudentFeedback
);
// STUDENT PERFORMANCE ANALYTICS
router.get(
  "/analytics",
  authenticateToken,
  authorizeRoles("STUDENT"),
  async (req, res) => {
    try {
      const userId = req.user.userId;

      // Find the logged-in student's active institutional record
      const studentRecord = await prisma.studentRecord.findFirst({
        where: {
          userId,
          isActive: true,
        },
        include: {
          class: {
            include: {
              classSubjects: {
                include: {
                  subject: {
                    select: {
                      id: true,
                      name: true,
                      code: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!studentRecord) {
        return res.status(200).json({
          message: "No active student record found.",
          data: {
            subjects: [],
            summary: {
              totalSubjects: 0,
              evaluatedAssessments: 0,
              overallAverage: null,
              totalAssignments: 0,
              completedAssignments: 0,
              pendingAssignments: 0,
            },
          },
        });
      }

      if (!studentRecord.classId || !studentRecord.class) {
        return res.status(200).json({
          message: "No class assigned to this student.",
          data: {
            subjects: [],
            summary: {
              totalSubjects: 0,
              evaluatedAssessments: 0,
              overallAverage: null,
              totalAssignments: 0,
              completedAssignments: 0,
              pendingAssignments: 0,
            },
          },
        });
      }

      // Only subjects assigned to this student's class
      const assignedSubjects = studentRecord.class.classSubjects
        .filter((item) => item.subject && item.subject.isActive !== false)
        .map((item) => item.subject);

      const subjectIds = assignedSubjects.map((subject) => subject.id);

      if (subjectIds.length === 0) {
        return res.status(200).json({
          message: "No subjects assigned to this class yet.",
          data: {
            subjects: [],
            summary: {
              totalSubjects: 0,
              evaluatedAssessments: 0,
              overallAverage: null,
              totalAssignments: 0,
              completedAssignments: 0,
              pendingAssignments: 0,
            },
          },
        });
      }

      // Fetch assignments belonging to this class and assigned subjects
      const assignments = await prisma.assignment.findMany({
        where: {
          classId: studentRecord.classId,
          subjectId: {
            in: subjectIds,
          },
          status: {
            in: ["PUBLISHED", "CLOSED"],
          },
        },
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
          submissions: {
            where: {
              userId,
            },
            select: {
              id: true,
              status: true,
              marks: true,
              feedback: true,
              submittedAt: true,
              gradedAt: true,
            },
          },
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      // Fetch only published examination results of this student
      const examinationResults =
        await prisma.examinationResult.findMany({
          where: {
            userId,
            isPublished: true,
            examination: {
              is: {
                classId: studentRecord.classId,
                subjectId: {
                  in: subjectIds,
                },
              },
            },
          },
          include: {
            examination: {
              include: {
                subject: {
                  select: {
                    id: true,
                    name: true,
                    code: true,
                  },
                },
              },
            },
          },
          orderBy: {
            publishedAt: "desc",
          },
        });

      // Build analytics subject-wise
      const subjects = assignedSubjects.map((subject) => {
        const subjectAssignments = assignments
          .filter(
            (assignment) => assignment.subjectId === subject.id
          )
          .map((assignment) => {
            const submission = assignment.submissions[0] || null;

            const evaluated =
              submission !== null &&
              submission.status === "GRADED" &&
              submission.marks !== null;

            return {
              id: assignment.id,
              title: assignment.title,
              totalMarks: assignment.totalMarks,
              obtainedMarks: evaluated ? submission.marks : null,
              status: submission
                ? submission.status
                : "NOT_SUBMITTED",
              evaluationStatus: evaluated
                ? "EVALUATED"
                : "NOT_EVALUATED",
              feedback: evaluated ? submission.feedback : null,
              gradedAt: evaluated ? submission.gradedAt : null,
            };
          });

        const subjectExams = examinationResults
          .filter(
            (result) =>
              result.examination.subjectId === subject.id
          )
          .map((result) => ({
            id: result.id,
            title: result.examination.title,
            totalMarks: Number(result.totalMarks),
            obtainedMarks: Number(result.obtainedMarks),
            percentage: Number(result.percentage),
            isPassed: result.isPassed,
            publishedAt: result.publishedAt,
            status: "PUBLISHED",
          }));

        const evaluatedAssignments = subjectAssignments.filter(
          (assignment) =>
            assignment.evaluationStatus === "EVALUATED"
        );

        const totalObtainedMarks =
          evaluatedAssignments.reduce(
            (sum, assignment) =>
              sum + assignment.obtainedMarks,
            0
          ) +
          subjectExams.reduce(
            (sum, exam) => sum + exam.obtainedMarks,
            0
          );

        const totalAvailableMarks =
          evaluatedAssignments.reduce(
            (sum, assignment) =>
              sum + assignment.totalMarks,
            0
          ) +
          subjectExams.reduce(
            (sum, exam) => sum + exam.totalMarks,
            0
          );

        const evaluatedCount =
          evaluatedAssignments.length + subjectExams.length;

        const average =
          totalAvailableMarks > 0
            ? Number(
                (
                  (totalObtainedMarks / totalAvailableMarks) *
                  100
                ).toFixed(2)
              )
            : null;

        return {
          id: subject.id,
          name: subject.name,
          code: subject.code,
          assignments: subjectAssignments,
          examinations: subjectExams,
          evaluatedCount,
          average,
          obtainedMarks: totalObtainedMarks,
          totalMarks: totalAvailableMarks,
        };
      });

      // Summary calculations
      const totalAssignments = assignments.length;

      const completedAssignments = assignments.filter(
        (assignment) =>
          ["SUBMITTED", "LATE", "GRADED"].includes(
            assignment.submissions[0]?.status
          )
      ).length;

      const evaluatedAssessments = subjects.reduce(
        (sum, subject) => sum + subject.evaluatedCount,
        0
      );

      const overallObtained = subjects.reduce(
        (sum, subject) => sum + subject.obtainedMarks,
        0
      );

      const overallTotal = subjects.reduce(
        (sum, subject) => sum + subject.totalMarks,
        0
      );

      const overallAverage =
        overallTotal > 0
          ? Number(
              ((overallObtained / overallTotal) * 100).toFixed(2)
            )
          : null;

      return res.status(200).json({
        message: "Student performance analytics loaded successfully.",
        data: {
          student: {
            classId: studentRecord.classId,
            className: studentRecord.class.name,
          },
          subjects,
          summary: {
            totalSubjects: subjects.length,
            evaluatedAssessments,
            overallAverage,
            totalAssignments,
            completedAssignments,
            pendingAssignments:
              totalAssignments - completedAssignments,
          },
        },
      });
    } catch (error) {
      console.error("Student analytics error:", error);

      return res.status(500).json({
        message: "Unable to load student performance analytics.",
      });
    }
  }
);

router.get(
  "/permissions",
  authenticateToken,
  authorizeRoles("STUDENT"),
  getStudentPermissions
);
module.exports = router;