
const fs = require("fs/promises");
const path = require("path");

const DATA_FILE = path.join(
  __dirname,
  "../data/instructorNotifications.json"
);

const initialNotifications = [
  {
    id: 1,
    title: "New Assignment Submission",
    message:
      "Aarav Sharma has submitted the React Portfolio assignment for review.",
    type: "Assignment",
    course: "Full Stack Web Development",
    date: "Today",
    time: "10:30 AM",
    read: false,
  },
  {
    id: 2,
    title: "New Learner Enrolment",
    message:
      "A new learner has enrolled in your JavaScript Masterclass course.",
    type: "Learner Activity",
    course: "JavaScript Masterclass",
    date: "Today",
    time: "09:45 AM",
    read: false,
  },
  {
    id: 3,
    title: "Discussion Reply Received",
    message:
      "Diya Patel has replied to the discussion about JavaScript Array Methods.",
    type: "Discussion",
    course: "JavaScript Masterclass",
    date: "Today",
    time: "09:10 AM",
    read: false,
  },
  {
    id: 4,
    title: "Course Content Updated",
    message: "Your course materials were updated successfully.",
    type: "Course Update",
    course: "Frontend Development",
    date: "Yesterday",
    time: "04:20 PM",
    read: true,
  },
  {
    id: 5,
    title: "Assessment Deadline Approaching",
    message:
      "The Database Concepts Assessment deadline is approaching.",
    type: "Assignment",
    course: "Database Management",
    date: "Yesterday",
    time: "02:15 PM",
    read: false,
  },
  {
    id: 6,
    title: "Learner Feedback Received",
    message:
      "A learner has submitted feedback on your recent course session.",
    type: "Learner Activity",
    course: "Full Stack Web Development",
    date: "16 Dec 2026",
    time: "11:30 AM",
    read: true,
  },
  {
    id: 7,
    title: "Profile Information Updated",
    message:
      "Your instructor profile information was successfully updated.",
    type: "System",
    course: "General",
    date: "15 Dec 2026",
    time: "10:00 AM",
    read: true,
  },
];

async function readNotificationsData() {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });

  try {
    const content = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(content);
  } catch (error) {
    if (error.code === "ENOENT") {
      await fs.writeFile(DATA_FILE, "{}", "utf8");
      return {};
    }

    throw error;
  }
}

async function writeNotificationsData(data) {
  await fs.writeFile(
    DATA_FILE,
    JSON.stringify(data, null, 2),
    "utf8"
  );
}

// GET: Fetch instructor notifications
const getMyNotifications = async (req, res) => {
  try {
    const userId = req.user.userId;
    const data = await readNotificationsData();

    if (!data[userId]) {
      data[userId] = initialNotifications;
      await writeNotificationsData(data);
    }

    return res.status(200).json({
      message: "Notifications fetched successfully.",
      notifications: data[userId],
    });
  } catch (error) {
    console.error("Get instructor notifications error:", error);
    return res.status(500).json({
      message: "Failed to fetch notifications.",
    });
  }
};

// PUT: Mark one notification as read or unread
const updateNotificationReadStatus = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;
    const { read } = req.body;

    if (typeof read !== "boolean") {
      return res.status(400).json({
        message: "Read status must be true or false.",
      });
    }

    const data = await readNotificationsData();
    const notifications = data[userId] || [];

    const index = notifications.findIndex(
      (item) => String(item.id) === String(id)
    );

    if (index === -1) {
      return res.status(404).json({
        message: "Notification not found.",
      });
    }

    notifications[index].read = read;
    data[userId] = notifications;

    await writeNotificationsData(data);

    return res.status(200).json({
      message: "Notification status updated successfully.",
      notification: notifications[index],
    });
  } catch (error) {
    console.error("Update notification status error:", error);
    return res.status(500).json({
      message: "Failed to update notification status.",
    });
  }
};

// PUT: Mark all notifications as read
const markAllNotificationsAsRead = async (req, res) => {
  try {
    const userId = req.user.userId;
    const data = await readNotificationsData();

    data[userId] = (data[userId] || []).map((item) => ({
      ...item,
      read: true,
    }));

    await writeNotificationsData(data);

    return res.status(200).json({
      message: "All notifications marked as read.",
      notifications: data[userId],
    });
  } catch (error) {
    console.error("Mark all notifications error:", error);
    return res.status(500).json({
      message: "Failed to mark notifications as read.",
    });
  }
};

// DELETE: Delete one notification
const deleteNotification = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { id } = req.params;

    const data = await readNotificationsData();
    const notifications = data[userId] || [];

    const updatedNotifications = notifications.filter(
      (item) => String(item.id) !== String(id)
    );

    if (updatedNotifications.length === notifications.length) {
      return res.status(404).json({
        message: "Notification not found.",
      });
    }

    data[userId] = updatedNotifications;
    await writeNotificationsData(data);

    return res.status(200).json({
      message: "Notification deleted successfully.",
      notifications: updatedNotifications,
    });
  } catch (error) {
    console.error("Delete notification error:", error);
    return res.status(500).json({
      message: "Failed to delete notification.",
    });
  }
};

// DELETE: Clear all read notifications
const clearReadNotifications = async (req, res) => {
  try {
    const userId = req.user.userId;
    const data = await readNotificationsData();

    data[userId] = (data[userId] || []).filter(
      (item) => !item.read
    );

    await writeNotificationsData(data);

    return res.status(200).json({
      message: "Read notifications cleared successfully.",
      notifications: data[userId],
    });
  } catch (error) {
    console.error("Clear read notifications error:", error);
    return res.status(500).json({
      message: "Failed to clear read notifications.",
    });
  }
};

module.exports = {
  getMyNotifications,
  updateNotificationReadStatus,
  markAllNotificationsAsRead,
  deleteNotification,
  clearReadNotifications,
};
