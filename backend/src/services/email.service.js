import nodemailer from "nodemailer";

const hasSmtpConfig = Boolean(
  process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD,
);

const transporter = hasSmtpConfig
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASSWORD,
      },
    })
  : null;

const sendMail = async ({ to, subject, text }) => {
  if (!transporter) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SMTP is not configured");
    }
    console.log(`[DEV EMAIL] ${to} | ${subject}\n${text}`);
    return;
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
  });
};

export const sendVerificationEmail = (email, token) => {
  const baseUrl = process.env.APP_URL || "http://localhost:5175";
  return sendMail({
    to: email,
    subject: "Verify your ALTASH account",
    text: `Verify your account: ${baseUrl}/verify-email?token=${encodeURIComponent(token)}`,
  });
};

export const sendPasswordResetEmail = (email, token) => {
  const baseUrl = process.env.APP_URL || "http://localhost:5175";
  return sendMail({
    to: email,
    subject: "Reset your ALTASH password",
    text: `Reset your password: ${baseUrl}/reset-password?token=${encodeURIComponent(token)}`,
  });
};
