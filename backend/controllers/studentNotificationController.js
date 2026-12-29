
const prisma = require("../prisma");

const getStudentNotifications = async (req, res) => {
  try {
    const userId = req.user.userId;

    const studentRecord = await prisma.studentRecord.findFirst({
      where: {
        userId,
        isActive: true,
      },
      select: {
        id: true,
      },
    });

    if (!studentRecord) {
      return res.status(404).json({
        message: "No active student record found.",
      });
    }

    const notifications = await prisma.userNotification.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const unreadCount = notifications.filter(
      (notification) => !notification.isRead
    ).length;

    return res.status(200).json({
      message: "Student notifications loaded successfully.",
      notifications,
      unreadCount,
    });
  } catch (error) {
    console.error("Student notifications error:", error);

    return res.status(500).json({
      message: "Unable to load student notifications.",
    });
  }
};

const markStudentNotificationAsRead = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { notificationId } = req.params;

    const notification = await prisma.userNotification.findFirst({
      where: {
        id: notificationId,
        userId,
      },
    });

    if (!notification) {
      return res.status(404).json({
        message: "Notification not found.",
      });
    }

    const updatedNotification = await prisma.userNotification.update({
      where: {
        id: notificationId,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return res.status(200).json({
      message: "Notification marked as read.",
      notification: updatedNotification,
    });
  } catch (error) {
    console.error("Mark student notification read error:", error);

    return res.status(500).json({
      message: "Unable to update notification.",
    });
  }
};

module.exports = {
  getStudentNotifications,
  markStudentNotificationAsRead,
};
