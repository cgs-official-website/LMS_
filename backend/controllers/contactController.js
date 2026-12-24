const prisma = require("../prisma");
const { notifySuperAdmins } = require("../services/platformNotifications");

const fail = (res, error, message) => {
  console.error(message, error);
  return res.status(500).json({ message });
};

const isEmail = (value) =>
  typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

// Public: website "Contact Us" enquiry.
// Persisted as a SupportTicket so Super Admins can read the full message in
// Support Management, and a persistent notification is raised for all active
// Super Admin users.
const submitContactEnquiry = async (req, res) => {
  const { name, email, interest, message } = req.body || {};

  if (
    typeof name !== "string" ||
    !name.trim() ||
    !isEmail(email) ||
    typeof message !== "string" ||
    !message.trim()
  ) {
    return res.status(400).json({
      message: "Name, a valid email address and a message are required",
    });
  }
  if (interest !== undefined && interest !== null && typeof interest !== "string") {
    return res.status(400).json({ message: "interest must be a string" });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const interestLabel = typeof interest === "string" ? interest.trim() : "";
  const subject = `Website enquiry${interestLabel ? ` — ${interestLabel}` : ""}`;
  const description = [
    `Name: ${name.trim()}`,
    `Email: ${normalizedEmail}`,
    interestLabel ? `Interest: ${interestLabel}` : null,
    "",
    "Message:",
    message.trim(),
  ]
    .filter((line) => line !== null)
    .join("\n");
  const ticketNumber = `NX-${Date.now()}-${Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0")}`;
  const preview = message.trim().slice(0, 140);

  try {
    const ticket = await prisma.$transaction(async (tx) => {
      const created = await tx.supportTicket.create({
        data: {
          ticketNumber,
          requesterId: null,
          organisationId: null,
          visitorName: name.trim(),
          visitorEmail: normalizedEmail,
          subject,
          description,
          category: "OTHER",
          priority: "MEDIUM",
          status: "OPEN",
          statusHistory: {
            create: { status: "OPEN", note: "Website enquiry submitted" },
          },
        },
        include: { organisation: { select: { id: true, name: true } } },
      });

      await tx.auditLog.create({
        data: {
          actorId: null,
          action: "CONTACT_ENQUIRY_SUBMITTED",
          resourceType: "SupportTicket",
          resourceId: created.id,
          after: {
            ticketNumber,
            email: normalizedEmail,
            interest: interestLabel || null,
          },
          ipAddress: req.ip,
        },
      });

      return created;
    });

    await notifySuperAdmins({
      title: "New website enquiry",
      message: `${name.trim()} (${normalizedEmail})${
        interestLabel ? ` — ${interestLabel}` : ""
      }: ${preview}`,
      category: "SUPPORT",
    });

    return res.status(201).json({
      message: "Thank you for reaching out. Your enquiry has been received.",
      enquiry: { ticketNumber: ticket.ticketNumber },
    });
  } catch (error) {
    return fail(res, error, "Failed to submit contact enquiry");
  }
};

module.exports = { submitContactEnquiry };
