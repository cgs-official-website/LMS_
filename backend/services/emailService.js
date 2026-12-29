const { Resend } = require("resend");
const prisma = require("../prisma");

const sendTemplateEmail = async ({ templateId, recipientEmail, variables = {} }) => {
  const recipient = recipientEmail.trim().toLowerCase();

  const template = await prisma.emailTemplate.findUnique({
    where: { id: templateId },
  });

  if (!template) {
    throw new Error("Email template not found");
  }

  if (template.status !== "ACTIVE") {
    throw new Error("Only ACTIVE email templates can send emails");
  }

  const escapeHtml = (value) =>
    String(value).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[char]);

  const replaceVariables = (content, html = false) =>
    content.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (match, key) => {
      if (!Object.prototype.hasOwnProperty.call(variables, key)) {
        return match;
      }

      const value = variables[key] ?? "";
      return html ? escapeHtml(value) : String(value);
    });

  const subject = replaceVariables(template.subject);
  const bodyText = replaceVariables(template.body);
  const html = replaceVariables(template.body, true).replace(/\r?\n/g, "<br>");

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !from) {
    throw new Error("Resend API key or sender email is not configured");
  }

  const resend = new Resend(apiKey);

  let delivery;

  try {
    const result = await resend.emails.send({
      from,
      to: [recipient],
      subject,
      text: bodyText,
      html,
    });

    if (result.error) {
      throw new Error(result.error.message || "Resend failed to send email");
    }

    delivery = await prisma.emailDelivery.create({
      data: {
        templateId: template.id,
        recipientEmail: recipient,
        status: "SENT",
        providerReference: result.data?.id || null,
      },
    });

    return { success: true, delivery };
  } catch (error) {
    await prisma.emailDelivery.create({
      data: {
        templateId: template.id,
        recipientEmail: recipient,
        status: "FAILED",
        errorMessage: error.message || "Email delivery failed",
      },
    });

    throw error;
  }
};
const sendTriggeredTemplateEmail = async ({
  trigger,
  recipientEmail,
  variables = {},
}) => {
  try {
    const template = await prisma.emailTemplate.findFirst({
      where: {
        trigger,
        status: "ACTIVE",
      },
      orderBy: { updatedAt: "desc" },
    });

    if (!template) {
      return {
        sent: false,
        skipped: true,
        message: `No active email template found for ${trigger}`,
      };
    }

    const result = await sendTemplateEmail({
      templateId: template.id,
      recipientEmail,
      variables,
    });

    return { sent: true, delivery: result.delivery };
  } catch (error) {
    console.error(`Automatic email failed (${trigger}):`, error.message);
    return { sent: false, error: error.message };
  }
};

module.exports = {
  sendTemplateEmail,
  sendTriggeredTemplateEmail,
};