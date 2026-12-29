const prisma = require("../prisma");

// GET Attendance of the logged-in student
const getStudentAttendance = async (req, res) => {
  try {
    const userId = req.user.userId;

    // Find the student's active academic record
    const studentRecord = await prisma.studentRecord.findFirst({
      where: {
        userId,
        isActive: true,
      },
      select: {
        id: true,
        class: {
          select: {
            name: true,
            section: true,
          },
        },
      },
    });

    if (!studentRecord) {
      return res.status(404).json({
        message: "Student academic record not found.",
      });
    }

    // Fetch only this student's attendance records
    const records = await prisma.attendanceRecord.findMany({
      where: {
        studentRecordId: studentRecord.id,
      },
      include: {
        session: {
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
        session: {
          sessionDate: "desc",
        },
      },
    });

    const counts = {
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
    };

    const subjectMap = {};

    records.forEach((record) => {
      const status = record.status;

      if (status === "PRESENT") counts.present++;
      if (status === "ABSENT") counts.absent++;
      if (status === "LATE") counts.late++;
      if (status === "EXCUSED") counts.excused++;

      const subject = record.session.subject;
      const subjectId = subject.id;

      if (!subjectMap[subjectId]) {
        subjectMap[subjectId] = {
          subjectId,
          subjectName: subject.name,
          subjectCode: subject.code,
          present: 0,
          absent: 0,
          late: 0,
          excused: 0,
        };
      }

      if (status === "PRESENT") subjectMap[subjectId].present++;
      if (status === "ABSENT") subjectMap[subjectId].absent++;
      if (status === "LATE") subjectMap[subjectId].late++;
      if (status === "EXCUSED") subjectMap[subjectId].excused++;
    });

    const totalClasses = records.length;
    const countedClasses =
      counts.present + counts.absent + counts.late;

    const attendancePercentage =
      countedClasses > 0
        ? Number(
            (((counts.present + counts.late) / countedClasses) * 100).toFixed(2)
          )
        : 0;

    const subjectAttendance = Object.values(subjectMap).map((subject) => {
      const total =
        subject.present +
        subject.absent +
        subject.late;

      return {
        ...subject,
        totalClasses:
          total + subject.excused,
        attendancePercentage:
          total > 0
            ? Number(
                (
                  ((subject.present + subject.late) / total) *
                  100
                ).toFixed(2)
              )
            : 0,
      };
    });

    const attendanceHistory = records.map((record) => ({
      id: record.id,
      date: record.session.sessionDate,
      subjectName: record.session.subject.name,
      subjectCode: record.session.subject.code,
      sessionNumber: record.session.sessionNumber,
      startTime: record.session.startTime,
      endTime: record.session.endTime,
      status: record.status,
      remarks: record.remarks,
    }));

    return res.status(200).json({
      className: studentRecord.class?.name || "",
      section: studentRecord.class?.section || "",
      summary: {
        totalClasses,
        present: counts.present,
        absent: counts.absent,
        late: counts.late,
        excused: counts.excused,
        attendancePercentage,
      },
      subjectAttendance,
      attendanceHistory,
    });
  } catch (error) {
    console.error("Student attendance error:", error);

    return res.status(500).json({
      message: "Unable to fetch student attendance.",
    });
  }
};

module.exports = {
  getStudentAttendance,
};