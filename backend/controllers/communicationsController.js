const prisma = require("../prisma");
const { auditedTransaction } = require("../utils/adminAudit");
const { sendTemplateEmail, sendTriggeredTemplateEmail } = require("../services/emailService");
const { notifySuperAdmins } = require("../services/platformNotifications");

const fail = (res, error, message) => {
  console.error(message, error);
  return res.status(500).json({ message });
};
const text = (value) => typeof value === "string" && value.trim().length > 0;
const roles = ["STUDENT", "LEARNER", "TEACHER", "INSTRUCTOR", "ORGANISATION_ADMIN", "SUPER_ADMIN"];
const priorities = ["LOW", "MEDIUM", "HIGH", "URGENT"];
const ticketStatuses = ["OPEN", "IN_PROGRESS", "RESOLVED"];
const notificationTargets = ["ALL_USERS", "ALL_ORGANISATIONS", "ORGANISATION", "ROLE", "USER"];
const templateStatuses = ["ACTIVE", "DRAFT", "INACTIVE"];
const emailCategories = ["ACCOUNT", "SUBSCRIPTION", "PAYMENT", "NOTIFICATIONS", "LEARNING", "BILLING"];
const ticketCategories = ["ACCOUNT", "PAYMENT", "COURSE", "TECHNICAL", "OTHER"];

// Delivers a saved ticket reply to the requester: an in-app notification for
// authenticated users plus an email to the requester's registered address or,
// for public website enquiries, the visitor's submitted email address.
// Email failures never lose the saved reply; the outcome is recorded on it.
const deliverTicketReply = async ({ ticketId, replyId }) => {
  const ticket = await prisma.supportTicket.findUnique({
    where: { id: ticketId },
    include: {
      requester: { select: { id: true, name: true, email: true } },
      organisation: { select: { id: true, name: true } },
    },
  });
  const reply = await prisma.supportReply.findUnique({
    where: { id: replyId },
    select: { message: true },
  });
  if (!ticket || !reply) return null;

  const recipientEmail = ticket.requester?.email || ticket.visitorEmail || null;
  const recipientName = ticket.requester?.name || ticket.visitorName || "there";

  let emailStatus = "SKIPPED";
  let emailError = "No recipient email address on ticket";
  if (recipientEmail) {
    const emailResult = await sendTriggeredTemplateEmail({
      trigger: "SUPPORT_TICKET_REPLY",
      recipientEmail,
      variables: {
        name: recipientName,
        ticketNumber: ticket.ticketNumber,
        subject: ticket.subject,
        message: reply.message,
      },
    });
    emailStatus = emailResult.sent ? "SENT" : emailResult.skipped ? "SKIPPED" : "FAILED";
    emailError = emailResult.sent
      ? null
      : emailResult.error || emailResult.message || "Email delivery failed";
  }

  await prisma.supportReply.update({
    where: { id: replyId },
    data: { emailStatus, emailError },
  });

  if (ticket.requesterId) {
    try {
      await prisma.notification.create({
        data: {
          targetType: "USER",
          organisationId: ticket.organisationId,
          title: `New reply to ticket ${ticket.ticketNumber}`,
          message: `${ticket.subject}: ${reply.message.slice(0, 140)}`,
          category: "SUPPORT",
          recipients: { create: { userId: ticket.requesterId } },
        },
      });
    } catch (error) {
      console.error("Failed to notify ticket requester:", error.message);
    }
  }

  return { emailStatus, emailError, recipientEmail };
};

const listSupportTickets = async (req, res) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      include: {
        requester: { select: { id: true, name: true, email: true } },
        organisation: { select: { id: true, name: true } },
        assignedTo: { select: { id: true, name: true, email: true } },
        replies: { include: { sender: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } },
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    });
    return res.json({ tickets });
  } catch (error) {
    return fail(res, error, "Failed to fetch support tickets");
  }
};

const createSupportTicket = async (req, res) => {
  const { subject, description, category } = req.body || {};
  const priority = req.body.priority || "MEDIUM";
  const normalizedCategory = typeof category === "string" ? category.trim().toUpperCase() : "";
  if (![subject, description].every(text) || !ticketCategories.includes(normalizedCategory)) {
    return res.status(400).json({ message: "subject, description and a valid support category are required" });
  }
  if (!priorities.includes(priority)) return res.status(400).json({ message: "Invalid ticket priority" });
  try {
    const ticket = await auditedTransaction(req, "SUPPORT_TICKET_CREATED", "SupportTicket", async (tx) => {
      const ticketNumber = `NX-${Date.now()}-${Math.floor(Math.random() * 1000).toString().padStart(3, "0")}`;
      const created = await tx.supportTicket.create({
        data: {
          ticketNumber,
          requesterId: text(req.body.requesterId) ? req.body.requesterId.trim() : null,
          organisationId: text(req.body.organisationId) ? req.body.organisationId.trim() : null,
          subject: subject.trim(),
          description: description.trim(),
          category: normalizedCategory,
          priority,
          status: "OPEN",
          statusHistory: { create: { status: "OPEN", changedById: req.user.userId, note: "Ticket created" } },
        },
        include: { organisation: { select: { id: true, name: true } } },
      });
      return {
        result: created,
        organisationId: created.organisationId,
        after: { ticketNumber, status: "OPEN", priority },
      };
    });

    const requester = ticket.requesterId
      ? await prisma.user.findUnique({
          where: { id: ticket.requesterId },
          select: { name: true, email: true },
        })
      : null;

    await notifySuperAdmins({
      title: "New support request",
      message: `${ticket.ticketNumber} — ${
        requester ? `${requester.name} (${requester.email})` : "Website visitor"
      } · ${ticket.category} / ${ticket.priority}: ${ticket.description.slice(0, 140)}`,
      category: "SUPPORT",
      organisationId: ticket.organisationId,
    });

    return res.status(201).json({ message: "Support ticket created", ticket });
  } catch (error) {
    if (error.code === "P2003") return res.status(400).json({ message: "Requester or organisation does not exist" });
    return fail(res, error, "Failed to create support ticket");
  }
};

// Authenticated users raise support requests for themselves; requester and
// organisation are forced server-side so they cannot be spoofed.
const submitOwnSupportTicket = (req, res) => {
  req.body = {
    ...(req.body || {}),
    requesterId: req.user.userId,
    organisationId: null,
  };
  return createSupportTicket(req, res);
};

const updateSupportTicket = async (req, res) => {
  const { status, priority, assignedToId, note, reply } = req.body || {};
  if (status !== undefined && !ticketStatuses.includes(status)) return res.status(400).json({ message: "Invalid ticket status" });
  if (priority !== undefined && !priorities.includes(priority)) return res.status(400).json({ message: "Invalid ticket priority" });
  if (assignedToId !== undefined && assignedToId !== null && !text(assignedToId)) {
    return res.status(400).json({ message: "assignedToId must be a user ID or null" });
  }
  if (reply !== undefined && !text(reply)) return res.status(400).json({ message: "reply must be a non-empty message" });
  if (status === "RESOLVED" && !text(note)) return res.status(400).json({ message: "A resolution note is required" });
  let createdReplyId = null;
  try {
    const ticket = await auditedTransaction(req, "SUPPORT_TICKET_UPDATED", "SupportTicket", async (tx) => {
      const before = await tx.supportTicket.findUnique({ where: { id: req.params.id } });
      if (!before) {
        const error = new Error("Support ticket not found");
        error.code = "P2025";
        throw error;
      }
      if (assignedToId) {
        const assignee = await tx.user.findFirst({
          where: { id: assignedToId, isActive: true, roles: { some: { role: "SUPER_ADMIN" } } },
          select: { id: true },
        });
        if (!assignee) {
          const error = new Error("An active assignee is required");
          error.code = "INVALID_ASSIGNEE";
          throw error;
        }
      }
      const data = {};
      if (status !== undefined) data.status = status;
      if (priority !== undefined) data.priority = priority;
      if (assignedToId !== undefined) data.assignedToId = assignedToId;
      const updated = await tx.supportTicket.update({ where: { id: req.params.id }, data });
      if (reply !== undefined) {
        const created = await tx.supportReply.create({
          data: { ticketId: updated.id, senderId: req.user.userId, message: reply.trim() },
        });
        createdReplyId = created.id;
      }
      if (status && status !== before.status) {
        await tx.supportTicketStatusHistory.create({
          data: {
            ticketId: updated.id,
            status,
            changedById: req.user.userId,
            note: text(note) ? note.trim() : null,
          },
        });
      }
      return {
        result: updated,
        organisationId: before.organisationId,
        before: { status: before.status, priority: before.priority, assignedToId: before.assignedToId },
        after: { status: updated.status, priority: updated.priority, assignedToId: updated.assignedToId, replied: reply !== undefined },
      };
    });
    const emailDelivery = createdReplyId
      ? await deliverTicketReply({ ticketId: ticket.id, replyId: createdReplyId })
      : null;
    return res.json({ message: "Support ticket updated", ticket, emailDelivery });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Support ticket not found" });
    if (error.code === "INVALID_ASSIGNEE") return res.status(400).json({ message: error.message });
    return fail(res, error, "Failed to update support ticket");
  }
};

const replyToSupportTicket = async (req, res) => {
  if (!text(req.body?.message)) return res.status(400).json({ message: "message is required" });
  try {
    const reply = await auditedTransaction(req, "SUPPORT_TICKET_REPLIED", "SupportReply", async (tx) => {
      const ticket = await tx.supportTicket.findUnique({ where: { id: req.params.id }, select: { id: true, organisationId: true, status: true } });
      if (!ticket) {
        const error = new Error("Support ticket not found");
        error.code = "P2025";
        throw error;
      }
      const created = await tx.supportReply.create({
        data: { ticketId: ticket.id, senderId: req.user.userId, message: req.body.message.trim() },
      });
      return {
        result: created,
        organisationId: ticket.organisationId,
        after: { ticketId: ticket.id, message: created.message },
      };
    });
    const emailDelivery = await deliverTicketReply({ ticketId: req.params.id, replyId: reply.id });
    return res.status(201).json({ message: "Support reply added", reply, emailDelivery });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Support ticket not found" });
    return fail(res, error, "Failed to reply to support ticket");
  }
};

// Authenticated users can only ever see their own tickets and replies.
const listOwnSupportTickets = async (req, res) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      where: { requesterId: req.user.userId },
      include: {
        replies: {
          select: { id: true, message: true, emailStatus: true, createdAt: true, sender: { select: { id: true, name: true } } },
          orderBy: { createdAt: "asc" },
        },
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    });
    return res.json({ tickets });
  } catch (error) {
    return fail(res, error, "Failed to fetch support tickets");
  }
};

const getOwnSupportTicket = async (req, res) => {
  try {
    const ticket = await prisma.supportTicket.findFirst({
      where: { id: req.params.id, requesterId: req.user.userId },
      include: {
        replies: {
          select: { id: true, message: true, emailStatus: true, createdAt: true, sender: { select: { id: true, name: true } } },
          orderBy: { createdAt: "asc" },
        },
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!ticket) return res.status(404).json({ message: "Support ticket not found" });
    return res.json({ ticket });
  } catch (error) {
    return fail(res, error, "Failed to fetch support ticket");
  }
};

const listNotifications = async (req, res) => {
  try {
    const notifications = await prisma.notification.findMany({
      include: {
        organisation: { select: { id: true, name: true } },
        createdBy: { select: { id: true, name: true } },
        recipients: {
          select: {
            id: true,
            userId: true,
            readAt: true,
            user: { select: { id: true, name: true, email: true } },
          },
        },
        replies: { include: { sender: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } },
      },
      orderBy: { createdAt: "desc" },
    });
    return res.json({ notifications });
  } catch (error) {
    return fail(res, error, "Failed to fetch notifications");
  }
};

const notificationRecipientIds = async (tx, targetType, body) => {
  if (targetType === "ALL_USERS") {
    return (await tx.user.findMany({ where: { isActive: true }, select: { id: true } })).map((user) => user.id);
  }
  if (targetType === "ALL_ORGANISATIONS") {
    const memberships = await tx.organisationMembership.findMany({
      where: { status: "ACTIVE", user: { isActive: true } },
      select: { userId: true },
    });
    return [...new Set(memberships.map((membership) => membership.userId))];
  }
  if (targetType === "ORGANISATION") {
    if (!text(body.organisationId)) throw Object.assign(new Error("organisationId is required"), { code: "INVALID_TARGET" });
    const memberships = await tx.organisationMembership.findMany({
      where: { organisationId: body.organisationId.trim(), status: "ACTIVE", user: { isActive: true } },
      select: { userId: true },
    });
    return [...new Set(memberships.map((membership) => membership.userId))];
  }
  if (targetType === "ROLE") {
    if (!roles.includes(body.targetRole)) throw Object.assign(new Error("A valid targetRole is required"), { code: "INVALID_TARGET" });
    const assignments = await tx.userRoleAssignment.findMany({
      where: { role: body.targetRole, user: { isActive: true } },
      select: { userId: true },
    });
    return [...new Set(assignments.map((assignment) => assignment.userId))];
  }
  if (targetType === "USER") {
    if (!text(body.userId)) throw Object.assign(new Error("userId is required"), { code: "INVALID_TARGET" });
    const recipient = await tx.user.findFirst({ where: { id: body.userId.trim(), isActive: true }, select: { id: true } });
    if (!recipient) throw Object.assign(new Error("Active recipient not found"), { code: "INVALID_TARGET" });
    return [recipient.id];
  }
  throw Object.assign(new Error("Invalid notification target"), { code: "INVALID_TARGET" });
};

const createNotification = async (req, res) => {
  const { title, message, category, targetType } = req.body || {};
  if (![title, message, category].every(text) || !notificationTargets.includes(targetType)) {
    return res.status(400).json({ message: "title, message, category and a valid targetType are required" });
  }
  try {
    const notification = await auditedTransaction(req, "NOTIFICATION_CREATED", "Notification", async (tx) => {
      const recipientIds = await notificationRecipientIds(tx, targetType, req.body);
      if (recipientIds.length > 20000) {
        const error = new Error("Notification target exceeds the 20,000 recipient limit");
        error.code = "RECIPIENT_LIMIT";
        throw error;
      }
      const created = await tx.notification.create({
        data: {
          createdById: req.user.userId,
          targetType,
          targetRole: targetType === "ROLE" ? req.body.targetRole : null,
          organisationId: targetType === "ORGANISATION" ? req.body.organisationId.trim() : null,
          title: title.trim(),
          message: message.trim(),
          category: category.trim(),
          recipients: { createMany: { data: recipientIds.map((userId) => ({ userId })) } },
        },
        include: { _count: { select: { recipients: true } } },
      });
      return { result: created, organisationId: created.organisationId, after: { targetType, recipientCount: recipientIds.length } };
    });
    return res.status(201).json({ message: "Notification saved for in-app delivery", notification });
  } catch (error) {
    if (error.code === "INVALID_TARGET") return res.status(400).json({ message: error.message });
    if (error.code === "RECIPIENT_LIMIT") return res.status(413).json({ message: error.message });
    return fail(res, error, "Failed to create notification");
  }
};

const markNotificationRead = async (req, res) => {
  try {
    const recipient = await prisma.notificationRecipient.update({
      where: { notificationId_userId: { notificationId: req.params.id, userId: req.user.userId } },
      data: { readAt: new Date() },
    });
    return res.json({ recipient });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Notification not found for this user" });
    return fail(res, error, "Failed to mark notification as read");
  }
};

// Inbox for the authenticated user: only notifications they are a recipient
// of, with the full reply thread and their own read state.
const listMyNotifications = async (req, res) => {
  try {
    const recipients = await prisma.notificationRecipient.findMany({
      where: { userId: req.user.userId },
      include: {
        notification: {
          include: {
            createdBy: { select: { id: true, name: true } },
            replies: {
              include: { sender: { select: { id: true, name: true } } },
              orderBy: { createdAt: "asc" },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    const notifications = recipients.map((recipient) => ({
      ...recipient.notification,
      readAt: recipient.readAt,
      isRead: Boolean(recipient.readAt),
    }));
    const unreadCount = notifications.filter((item) => !item.isRead).length;
    return res.json({ notifications, unreadCount });
  } catch (error) {
    return fail(res, error, "Failed to fetch notifications");
  }
};

// SUPER_ADMIN view of one user's communication history: every notification
// they received plus anything they created, with full reply threads.
const getUserCommunication = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        createdAt: true,
        roles: { select: { role: true } },
        memberships: {
          select: {
            status: true,
            organisation: { select: { id: true, name: true } },
          },
        },
      },
    });
    if (!user) return res.status(404).json({ message: "User not found" });
    const notifications = await prisma.notification.findMany({
      where: {
        OR: [{ recipients: { some: { userId: user.id } } }, { createdById: user.id }],
      },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        organisation: { select: { id: true, name: true } },
        recipients: {
          select: {
            userId: true,
            readAt: true,
            user: { select: { id: true, name: true, email: true } },
          },
        },
        replies: {
          include: { sender: { select: { id: true, name: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return res.json({ user, notifications });
  } catch (error) {
    return fail(res, error, "Failed to fetch user communication history");
  }
};

const replyToNotification = async (req, res) => {
  if (!text(req.body?.message)) return res.status(400).json({ message: "message is required" });
  try {
    const outcome = await prisma.$transaction(async (tx) => {
      const notification = await tx.notification.findUnique({
        where: { id: req.params.id },
        select: { id: true, createdById: true, targetType: true, category: true, title: true },
      });
      if (!notification) {
        const error = new Error("Notification not found");
        error.code = "P2025";
        throw error;
      }
      const isAdmin = await tx.userRoleAssignment.findUnique({
        where: { userId_role: { userId: req.user.userId, role: "SUPER_ADMIN" } },
        select: { id: true },
      });
      const recipient = await tx.notificationRecipient.findUnique({
        where: { notificationId_userId: { notificationId: notification.id, userId: req.user.userId } },
        select: { id: true },
      });
      if (!isAdmin && !recipient && notification.createdById !== req.user.userId) {
        const error = new Error("You are not a participant in this notification");
        error.code = "NOT_PARTICIPANT";
        throw error;
      }
      const sender = await tx.user.findUnique({
        where: { id: req.user.userId },
        select: { name: true, email: true },
      });
      const created = await tx.notificationReply.create({
        data: { notificationId: notification.id, senderId: req.user.userId, message: req.body.message.trim() },
      });
      // An admin reply is new content for every recipient — reset their read
      // markers so the thread shows as unread in their inbox.
      if (isAdmin) {
        await tx.notificationRecipient.updateMany({
          where: { notificationId: notification.id, readAt: { not: null } },
          data: { readAt: null },
        });
      }
      await tx.auditLog.create({
        data: {
          actorId: req.user.userId,
          action: "NOTIFICATION_REPLIED",
          resourceType: "Notification",
          resourceId: notification.id,
          after: { replyId: created.id },
          ipAddress: req.ip,
        },
      });
      return { reply: created, notification, isAdmin, senderName: sender?.name || sender?.email || "A user" };
    });

    // A non-admin reply on a direct (USER-targeted) conversation alerts every
    // Super Admin so the reply surfaces as an unread notification.
    if (!outcome.isAdmin && outcome.notification.targetType === "USER") {
      await notifySuperAdmins({
        title: "New reply from a user",
        message: `${outcome.senderName} replied to "${outcome.notification.title}": ${req.body.message.trim().slice(0, 140)}`,
        category: outcome.notification.category || "PLATFORM",
      });
    }

    return res.status(201).json({ message: "Notification reply added", reply: outcome.reply });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Notification not found" });
    if (error.code === "NOT_PARTICIPANT") return res.status(403).json({ message: error.message });
    return fail(res, error, "Failed to reply to notification");
  }
};

const listEmailTemplates = async (req, res) => {
  try {
    const templates = await prisma.emailTemplate.findMany({
      include: { _count: { select: { deliveries: true } } },
      orderBy: { updatedAt: "desc" },
    });
    return res.json({ templates });
  } catch (error) {
    return fail(res, error, "Failed to fetch email templates");
  }
};

const normalizeTemplate = (body) => {
  if (![body.name, body.category, body.trigger, body.subject, body.body].every(text)) {
    return { error: "name, category, trigger, subject and body are required" };
  }
  const category = body.category.trim().toUpperCase();
  if (!emailCategories.includes(category)) return { error: "Invalid email template category" };
  const status = body.status || "DRAFT";
  if (!templateStatuses.includes(status)) return { error: "Invalid email template status" };
  const variables = [...new Set(`${body.subject} ${body.body}`.match(/\{\{\s*[a-zA-Z0-9_.-]+\s*\}\}/g) || [])]
    .map((value) => value.replace(/^\{\{|\}\}$/g, "").trim());
  return {
    data: {
      name: body.name.trim(),
      category,
      trigger: body.trigger.trim(),
      subject: body.subject.trim(),
      body: body.body.trim(),
      variables,
      status,
    },
  };
};

const createEmailTemplate = async (req, res) => {
  const normalized = normalizeTemplate(req.body || {});
  if (normalized.error) return res.status(400).json({ message: normalized.error });
  try {
    const template = await auditedTransaction(req, "EMAIL_TEMPLATE_CREATED", "EmailTemplate", async (tx) => {
      const created = await tx.emailTemplate.create({ data: normalized.data });
      return { result: created, after: { name: created.name, category: created.category, status: created.status } };
    });
    return res.status(201).json({ message: "Email template saved; delivery is not configured", template });
  } catch (error) {
    if (error.code === "P2002") return res.status(409).json({ message: "A template with this name already exists" });
    return fail(res, error, "Failed to create email template");
  }
};

const updateEmailTemplate = async (req, res) => {
  const normalized = normalizeTemplate(req.body || {});
  if (normalized.error) return res.status(400).json({ message: normalized.error });
  try {
    const template = await auditedTransaction(req, "EMAIL_TEMPLATE_UPDATED", "EmailTemplate", async (tx) => {
      const before = await tx.emailTemplate.findUnique({ where: { id: req.params.id } });
      if (!before) {
        const error = new Error("Email template not found");
        error.code = "P2025";
        throw error;
      }
      const updated = await tx.emailTemplate.update({ where: { id: req.params.id }, data: normalized.data });
      return { result: updated, before: { name: before.name, status: before.status }, after: { name: updated.name, status: updated.status } };
    });
    return res.json({ message: "Email template updated", template });
  } catch (error) {
    if (error.code === "P2025") return res.status(404).json({ message: "Email template not found" });
    if (error.code === "P2002") return res.status(409).json({ message: "A template with this name already exists" });
    return fail(res, error, "Failed to update email template");
  }
};

const recordEmailDeliveryAttempt = async (req, res) => {
  const { recipientEmail, variables = {} } = req.body || {};

  if (
    !text(recipientEmail) ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail.trim())
  ) {
    return res.status(400).json({
      message: "A valid recipientEmail is required",
    });
  }

  if (
    !variables ||
    typeof variables !== "object" ||
    Array.isArray(variables)
  ) {
    return res.status(400).json({
      message: "variables must be an object",
    });
  }

  try {
    const result = await sendTemplateEmail({
      templateId: req.params.id,
      recipientEmail,
      variables,
    });

    await prisma.auditLog.create({
      data: {
        actorId: req.user.userId,
        action: "EMAIL_DELIVERY_SENT",
        resourceType: "EmailDelivery",
        resourceId: result.delivery.id,
        after: {
          templateId: req.params.id,
          recipientEmail: recipientEmail.trim().toLowerCase(),
          status: "SENT",
        },
        ipAddress: req.ip,
      },
    });

    return res.json({
      message: "Email sent successfully",
      delivery: result.delivery,
    });
  } catch (error) {
    console.error("Email delivery failed:", error);

    if (error.message === "Email template not found") {
      return res.status(404).json({ message: error.message });
    }

    if (error.message === "Only ACTIVE email templates can send emails") {
      return res.status(409).json({ message: error.message });
    }

    return res.status(503).json({
      message: "Email could not be sent",
      error: error.message,
    });
  }
};

// Resolves the organisation/instructor application referenced by a
// notification so the Notification Centre can offer review actions.
// Application notifications embed the application reference in the message
// (organisation number / applicant email); other notifications return null.
const getNotificationApplication = async (req, res) => {
  try {
    const notification = await prisma.notification.findUnique({
      where: { id: req.params.id },
      select: { id: true, category: true, message: true, title: true, createdAt: true },
    });
    if (!notification) return res.status(404).json({ message: "Notification not found" });

    if (notification.category === "ORGANISATION") {
      const match = notification.message.match(/\b(OA-[0-9A-Za-z-]+)\b/) || notification.message.match(/application\s+([A-Za-z0-9-]+)/i);
      if (!match) return res.json({ application: null });
      const application = await prisma.organisationApplication.findUnique({
        where: { applicationNumber: match[1] },
        select: {
          id: true, applicationNumber: true, organisationName: true, contactName: true,
          email: true, organisationType: true, status: true, rejectionReason: true,
          createdAt: true, reviewedAt: true,
          plan: { select: { id: true, name: true } },
        },
      });
      if (!application) return res.json({ application: null });
      return res.json({
        application: {
          kind: "ORGANISATION",
          id: application.id,
          reference: application.applicationNumber,
          name: application.organisationName,
          contactName: application.contactName,
          email: application.email,
          organisationType: application.organisationType,
          planName: application.plan?.name || null,
          status: application.status,
          rejectionReason: application.rejectionReason,
          submittedAt: application.createdAt,
          reviewedAt: application.reviewedAt,
        },
      });
    }

    if (notification.category === "INSTRUCTOR") {
      const match = notification.message.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
      if (!match) return res.json({ application: null });
      const application = await prisma.instructorApplication.findFirst({
        where: { email: match[0].toLowerCase() },
        orderBy: { createdAt: "desc" },
        select: {
          id: true, name: true, email: true, areaOfExpertise: true, status: true,
          rejectionReason: true, createdAt: true, reviewedAt: true,
        },
      });
      if (!application) return res.json({ application: null });
      return res.json({
        application: {
          kind: "INSTRUCTOR",
          id: application.id,
          reference: application.email,
          name: application.name,
          contactName: application.name,
          email: application.email,
          areaOfExpertise: application.areaOfExpertise,
          status: application.status,
          rejectionReason: application.rejectionReason,
          submittedAt: application.createdAt,
          reviewedAt: application.reviewedAt,
        },
      });
    }

    return res.json({ application: null });
  } catch (error) {
    return fail(res, error, "Failed to resolve notification application");
  }
};

module.exports = {
  listSupportTickets,
  createSupportTicket,
  submitOwnSupportTicket,
  listOwnSupportTickets,
  getOwnSupportTicket,
  updateSupportTicket,
  replyToSupportTicket,
  listNotifications,
  listMyNotifications,
  getUserCommunication,
  getNotificationApplication,
  createNotification,
  markNotificationRead,
  replyToNotification,
  listEmailTemplates,
  createEmailTemplate,
  updateEmailTemplate,
  recordEmailDeliveryAttempt,
};
