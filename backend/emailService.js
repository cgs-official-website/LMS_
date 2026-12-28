
const nodemailer = require("nodemailer");

async function sendActivationEmail(to, activationUrl, name) {
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_APP_PASSWORD,
    },
  });

  const safeName = String(name).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);

  return transporter.sendMail({
    from: `"NEXORA LMS" <${process.env.EMAIL_USER}>`,
    to,
    subject: "Activate Your NEXORA Account",
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6;">
        <h2>Welcome to NEXORA!</h2>
        <p>Hello ${safeName},</p>
        <p>Your teacher account has been registered successfully.</p>
        <p>Please activate your account using this link:</p>
        <a href="${activationUrl}"
           style="display:inline-block;padding:12px 20px;
           background:#493347;color:white;text-decoration:none;
           border-radius:6px;">
          Activate Account
        </a>
        <p>This activation link expires in 24 hours.</p>
        <p>Regards,<br/>NEXORA LMS Team</p>
      </div>
    `,
  });
}

module.exports = { sendActivationEmail };
