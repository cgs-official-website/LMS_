
const prisma = require("../prisma");

// GET FACULTY MEMBERS ASSIGNED TO STUDENT'S CLASS
const getStudentFaculty = async (req, res) => {
  try {
    const userId = req.user.userId;

    const studentRecord = await prisma.studentRecord.findFirst({
      where: {
        userId,
        isActive: true,
      },
      select: {
        classId: true,
        organisationId: true,
      },
    });

    if (!studentRecord || !studentRecord.classId) {
      return res.status(404).json({
        message: "No active class found for this student.",
      });
    }

    const timetableEntries = await prisma.timetableEntry.findMany({
      where: {
        classId: studentRecord.classId,
        isActive: true,
      },
      include: {
        teacher: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        subject: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
    });

    const facultyMap = new Map();

    timetableEntries.forEach((entry) => {
      const key = `${entry.teacherId}-${entry.subjectId}`;

      if (!facultyMap.has(key)) {
        facultyMap.set(key, {
          facultyId: entry.teacher.id,
          facultyName: entry.teacher.name,
          email: entry.teacher.email,
          subjectId: entry.subject.id,
          subjectName: entry.subject.name,
          subjectCode: entry.subject.code,
        });
      }
    });

    return res.status(200).json({
      message: "Faculty members loaded successfully.",
      data: Array.from(facultyMap.values()),
    });
  } catch (error) {
    console.error("Get student faculty error:", error);

    return res.status(500).json({
      message: "Unable to load faculty members.",
    });
  }
};


// GET STUDENT CONVERSATIONS
const getStudentFacultyConversations = async (req, res) => {
  try {
    const userId = req.user.userId;

    const conversations =
      await prisma.facultyConversation.findMany({
        where: {
          studentId: userId,
        },
        include: {
          faculty: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          subject: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
          messages: {
            orderBy: {
              createdAt: "desc",
            },
            take: 1,
          },
        },
        orderBy: {
          lastMessageAt: "desc",
        },
      });

    const data = await Promise.all(
      conversations.map(async (conversation) => {
        const unreadCount =
          await prisma.facultyMessage.count({
            where: {
              conversationId: conversation.id,
              senderId: {
                not: userId,
              },
              isRead: false,
            },
          });

        return {
          id: conversation.id,
          faculty: conversation.faculty,
          subject: conversation.subject,
          lastMessage: conversation.messages[0] || null,
          unreadCount,
          lastMessageAt: conversation.lastMessageAt,
        };
      })
    );

    return res.status(200).json({
      message: "Conversations loaded successfully.",
      data,
    });
  } catch (error) {
    console.error("Get faculty conversations error:", error);

    return res.status(500).json({
      message: "Unable to load conversations.",
    });
  }
};


// GET MESSAGES IN A CONVERSATION
const getStudentFacultyMessages = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { conversationId } = req.params;

    const conversation =
      await prisma.facultyConversation.findFirst({
        where: {
          id: conversationId,
          studentId: userId,
        },
      });

    if (!conversation) {
      return res.status(404).json({
        message: "Conversation not found.",
      });
    }

    // Mark incoming faculty messages as read
    await prisma.facultyMessage.updateMany({
      where: {
        conversationId,
        senderId: {
          not: userId,
        },
        isRead: false,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    const messages = await prisma.facultyMessage.findMany({
      where: {
        conversationId,
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return res.status(200).json({
      message: "Messages loaded successfully.",
      data: messages,
    });
  } catch (error) {
    console.error("Get faculty messages error:", error);

    return res.status(500).json({
      message: "Unable to load messages.",
    });
  }
};


// SEND MESSAGE TO FACULTY
const sendStudentFacultyMessage = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { facultyId, subjectId, content } = req.body;

    if (
      !facultyId ||
      !subjectId ||
      !content ||
      typeof content !== "string" ||
      !content.trim()
    ) {
      return res.status(400).json({
        message: "Faculty, subject and message are required.",
      });
    }

    if (content.trim().length > 5000) {
      return res.status(400).json({
        message: "Message cannot exceed 5000 characters.",
      });
    }

    const studentRecord = await prisma.studentRecord.findFirst({
      where: {
        userId,
        isActive: true,
      },
      select: {
        classId: true,
        organisationId: true,
      },
    });

    if (!studentRecord || !studentRecord.classId) {
      return res.status(403).json({
        message: "Active student class not found.",
      });
    }

    // Verify that this faculty teaches this subject
    // to the logged-in student's class.
    const facultyAssignment =
      await prisma.timetableEntry.findFirst({
        where: {
          classId: studentRecord.classId,
          teacherId: facultyId,
          subjectId,
          isActive: true,
        },
      });

    if (!facultyAssignment) {
      return res.status(403).json({
        message: "This faculty member is not assigned to your class for this subject.",
      });
    }

    const conversation =
      await prisma.facultyConversation.upsert({
        where: {
          studentId_facultyId_subjectId: {
            studentId: userId,
            facultyId,
            subjectId,
          },
        },
        update: {},
        create: {
          organisationId: studentRecord.organisationId,
          studentId: userId,
          facultyId,
          subjectId,
        },
      });

    const message = await prisma.facultyMessage.create({
      data: {
        conversationId: conversation.id,
        senderId: userId,
        content: content.trim(),
      },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    await prisma.facultyConversation.update({
      where: {
        id: conversation.id,
      },
      data: {
        lastMessageAt: new Date(),
      },
    });

    return res.status(201).json({
      message: "Message sent successfully.",
      data: message,
    });
  } catch (error) {
    console.error("Send faculty message error:", error);

    return res.status(500).json({
      message: "Unable to send message.",
    });
  }
};


module.exports = {
  getStudentFaculty,
  getStudentFacultyConversations,
  getStudentFacultyMessages,
  sendStudentFacultyMessage,
};
