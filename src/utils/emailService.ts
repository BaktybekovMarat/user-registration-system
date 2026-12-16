import nodemailer from "nodemailer";
import "dotenv/config";
import { env } from "../config/config";
const transporter = nodemailer.createTransport({
  host: env.smtpHost,
  port: env.smtpPort,
  secure: env.smtpSecure,
  auth: {
    user: env.smtpUser,
    pass: env.smtpPass,
  },
});
export async function sendVerificationEmail(email: string, token: string) {
  const verificationUrl = `http://localhost:5173/verify-email?token=${token}`;

  const info = await transporter.sendMail({
    from: `Simple blog <${env.smtpUser}>`,
    to: email,
    subject: "Verify your email address",
    text: `Verify your email: ${verificationUrl}`,
    html: `
      <h2>Welcome to Simple Blog!</h2>
      <p>Please verify your email address.</p>
      <a href="${verificationUrl}">Verify email</a>
      <p>This link expires in 24 hours.</p>
    `,
  });

  console.log("Preview:", nodemailer.getTestMessageUrl(info));
}
sendVerificationEmail("test@example.com", "test-token-123").catch(
  console.error,
);
