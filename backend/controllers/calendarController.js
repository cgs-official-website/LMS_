
const prisma = require("../prisma");

// Resolve the organisation belonging to the logged-in user.
const getUserOrganisation = async (req, allowedRoles) => {
  const userId = req.user?.userId;

  if (!userId) {
    throw new Error("UNAUTHENTICATED");
  }

  // Organisation Admin
  if (allowedRoles.includes("ORGANISATION_ADMIN")) {
    const adminAssignment =
      await prisma.organisationAdminAssignment.findUnique({
        where: { userId },
        include: { organisation: true },
      });

    if (adminAssignment?.organisation?.isActive) {
      return {
        organisationId: adminAssignment.organisationId,
        role: "ORGANISATION_ADMIN",
      };
    }
  }

  // Teacher or Student
  const roleAssignments = await prisma.userRoleAssignment.findMany({
    where: {
      userId,
      role: { in: ["TEACHER", "STUDENT"] },
    },
  });

  const matchingRoles = roleAssignments
    .map((item) => item.role)
    .filter((role) => allowedRoles.includes(role));

  if (matchingRoles.length === 0) {
    throw new Error("FORBIDDEN");
  }

  const memberships = await prisma.organisationMember.findMany({
    where: {
      userId,
      memberType: { in: matchingRoles },
      organisation: { isActive: true },
    },
  });

  const requestedOrganisationId = req.query.organisationId;

  const membership = requestedOrganisationId
    ? memberships.find(
        (item) => item.organisationId === requestedOrganisationId
      )
    : memberships.length === 1
      ? memberships[0]
      : null;

  if (!membership) {
    throw new Error(
      memberships.length > 1
        ? "ORGANISATION_REQUIRED"
        : "FORBIDDEN"
    );
  }

  return {
    organisationId: membership.organisationId,
    role: membership.memberType,
  };
};

// GET: View organisation calendar events
const getCalendarEvents = async (req, res) => {
  try {
    const access = await getUserOrganisation(req, [
      "ORGANISATION_ADMIN",
      "TEACHER",
      "STUDENT",
    ]);

    const events = await prisma.calendarEvent.findMany({
      where: {
        organisationId: access.organisationId,
      },
      orderBy: {
        startDateTime: "asc",
      },
    });

    return res.json(events);
  } catch (error) {
    console.error("Get calendar events:", error);

    if (error.message === "UNAUTHENTICATED") {
      return res.status(401).json({ message: "Authentication required" });
    }

    if (error.message === "ORGANISATION_REQUIRED") {
      return res.status(400).json({
        message: "Please specify an organisationId.",
      });
    }

    return res.status(403).json({
      message: "Unable to access organisation calendar.",
    });
  }
};

// POST: Organisation Admin creates an event
const createCalendarEvent = async (req, res) => {
  try {
    const access = await getUserOrganisation(req, [
      "ORGANISATION_ADMIN",
    ]);

    const {
      title,
      description,
      eventType,
      startDateTime,
      endDateTime,
    } = req.body;

    if (
      !title?.trim() ||
      !["Assignment", "Examination", "Event"].includes(eventType) ||
      !startDateTime
    ) {
      return res.status(400).json({
        message: "Title, valid event type and start date are required.",
      });
    }

    const start = new Date(startDateTime);
    const end = endDateTime ? new Date(endDateTime) : null;

    if (
      Number.isNaN(start.getTime()) ||
      (end && (
        Number.isNaN(end.getTime()) ||
        end < start
      ))
    ) {
      return res.status(400).json({
        message: "Please provide valid event dates.",
      });
    }

    const event = await prisma.calendarEvent.create({
      data: {
        organisationId: access.organisationId,
        createdById: req.user.userId,
        title: title.trim(),
        description: description?.trim() || null,
        eventType,
        startDateTime: start,
        endDateTime: end,
        audience: "ALL",
      },
    });

    return res.status(201).json({
      message: "Calendar event created successfully.",
      event,
    });
  } catch (error) {
    console.error("Create calendar event:", error);

    if (error.message === "UNAUTHENTICATED") {
      return res.status(401).json({ message: "Authentication required" });
    }

    return res.status(403).json({
      message: "Only the Organisation Admin can create events.",
    });
  }
};

// PUT: Organisation Admin updates an event
const updateCalendarEvent = async (req, res) => {
  try {
    const access = await getUserOrganisation(req, [
      "ORGANISATION_ADMIN",
    ]);

    const { id } = req.params;
    const existing = await prisma.calendarEvent.findFirst({
      where: {
        id,
        organisationId: access.organisationId,
      },
    });

    if (!existing) {
      return res.status(404).json({ message: "Calendar event not found." });
    }

    const {
      title,
      description,
      eventType,
      startDateTime,
      endDateTime,
    } = req.body;

    const data = {};

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ message: "Title cannot be empty." });
      }
      data.title = title.trim();
    }

    if (description !== undefined) {
      data.description = description?.trim() || null;
    }

    if (eventType !== undefined) {
      if (!["Assignment", "Examination", "Event"].includes(eventType)) {
        return res.status(400).json({ message: "Invalid event type." });
      }
      data.eventType = eventType;
    }

    if (startDateTime !== undefined) {
      data.startDateTime = new Date(startDateTime);
    }

    if (endDateTime !== undefined) {
      data.endDateTime = endDateTime ? new Date(endDateTime) : null;
    }

    const finalStart = data.startDateTime || existing.startDateTime;
    const finalEnd =
      data.endDateTime !== undefined
        ? data.endDateTime
        : existing.endDateTime;

    if (
      Number.isNaN(finalStart.getTime()) ||
      (finalEnd && (
        Number.isNaN(finalEnd.getTime()) ||
        finalEnd < finalStart
      ))
    ) {
      return res.status(400).json({ message: "Invalid event dates." });
    }

    const event = await prisma.calendarEvent.update({
      where: { id },
      data,
    });

    return res.json({
      message: "Calendar event updated successfully.",
      event,
    });
  } catch (error) {
    console.error("Update calendar event:", error);

    if (error.message === "UNAUTHENTICATED") {
      return res.status(401).json({ message: "Authentication required" });
    }

    return res.status(403).json({
      message: "Only the Organisation Admin can update events.",
    });
  }
};

// DELETE: Organisation Admin deletes an event
const deleteCalendarEvent = async (req, res) => {
  try {
    const access = await getUserOrganisation(req, [
      "ORGANISATION_ADMIN",
    ]);

    const existing = await prisma.calendarEvent.findFirst({
      where: {
        id: req.params.id,
        organisationId: access.organisationId,
      },
    });

    if (!existing) {
      return res.status(404).json({ message: "Calendar event not found." });
    }

    await prisma.calendarEvent.delete({
      where: { id: existing.id },
    });

    return res.json({
      message: "Calendar event deleted successfully.",
    });
  } catch (error) {
    console.error("Delete calendar event:", error);

    if (error.message === "UNAUTHENTICATED") {
      return res.status(401).json({ message: "Authentication required" });
    }

    return res.status(403).json({
      message: "Only the Organisation Admin can delete events.",
    });
  }
};

module.exports = {
  getCalendarEvents,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent,
};
