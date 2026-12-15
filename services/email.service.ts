import nodemailer from "nodemailer";
import type { SendMailOptions, Transporter } from "nodemailer";
import type SMTPPool from "nodemailer/lib/smtp-pool/index.js";
import {
  emailConfig,
  getEmailCredentials,
  getSmtpSettings,
} from "../config/email.config.js";

export type EmailErrorCode = "CONFIG_ERROR" | "INVALID_RECIPIENT" | "SEND_FAILED";

export class EmailServiceError extends Error {
  readonly code: EmailErrorCode;
  readonly statusCode: number;

  constructor(code: EmailErrorCode, message: string, statusCode = 500) {
    super(message);
    this.name = "EmailServiceError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface SendEmailInput {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  cc?: string | string[];
  bcc?: string | string[];
  attachments?: SendMailOptions["attachments"];
}

export interface SendEmailResult {
  messageId: string;
  accepted: string[];
  rejected: string[];
}

export interface WelcomeEmailInput {
  to: string;
  name: string;
  loginUrl?: string;
}

export interface PasswordResetEmailInput {
  to: string;
  name?: string;
  resetUrl: string;
  expiresInText?: string;
}

export interface VerificationCodeEmailInput {
  to: string;
  name?: string;
  code: string;
  purpose?: string;
  expiresInText?: string;
}

export interface ContactInquiryEmailInput {
  senderName: string;
  senderEmail: string;
  subject?: string;
  message: string;
}

let transporterInstance: Transporter<SMTPPool.SentMessageInfo> | null = null;

function createTransporter(): Transporter<SMTPPool.SentMessageInfo> {
  let auth: { user: string; pass: string };
  try {
    auth = getEmailCredentials();
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Email credentials configuration error.";
    throw new EmailServiceError("CONFIG_ERROR", message, 500);
  }

  const smtp = getSmtpSettings();
  const poolOptions: SMTPPool.Options = {
    pool: emailConfig.pool.enabled,
    maxConnections: emailConfig.pool.maxConnections,
    maxMessages: emailConfig.pool.maxMessages,
    auth,
    ...(smtp
      ? {
          host: smtp.host,
          port: smtp.port,
          secure: smtp.secure,
        }
      : {
          service: emailConfig.service,
        }),
  };

  return nodemailer.createTransport(poolOptions);
}

export function getEmailTransporter(): Transporter<SMTPPool.SentMessageInfo> {
  if (!transporterInstance) {
    transporterInstance = createTransporter();
  }
  return transporterInstance;
}

export async function verifyEmailConnection(): Promise<boolean> {
  const transporter = getEmailTransporter();
  try {
    await transporter.verify();
    return true;
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Unknown SMTP error";
    throw new EmailServiceError(
      "CONFIG_ERROR",
      `Failed to verify email transporter: ${detail}`,
      500
    );
  }
}

export function closeEmailTransporter(): void {
  if (transporterInstance) {
    transporterInstance.close();
    transporterInstance = null;
  }
}

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function wrapBrandedLayout(title: string, bodyHtml: string): string {
  const safeTitle = escapeHtml(title);
  const year = new Date().getFullYear();
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
</head>
<body style="margin:0;padding:24px;background-color:#f4f6f9;font-family:Segoe UI,Roboto,Arial,sans-serif;color:#1a202c;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #e2e8f0;">
    <tr>
      <td style="background:#0a1931;padding:20px 28px;color:#ffffff;">
        <h1 style="margin:0;font-size:18px;letter-spacing:0.4px;">The Memon Software Company (MSC) Pvt Ltd</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;line-height:1.6;font-size:15px;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="background:#f8fafc;padding:16px 28px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
        &copy; ${year} The Memon Software Company (MSC) Pvt Ltd. All rights reserved.
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function normalizeRecipients(to: string | string[]): string[] {
  const list = (Array.isArray(to) ? to : [to]).map((item) => item.trim()).filter(Boolean);
  if (list.length === 0) {
    throw new EmailServiceError("INVALID_RECIPIENT", "At least one recipient email is required.", 400);
  }
  return list;
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const recipients = normalizeRecipients(input.to);
  const transporter = getEmailTransporter();

  const mailOptions: SendMailOptions = {
    from: `"${emailConfig.fromName}" <${emailConfig.fromAddress()}>`,
    to: recipients.join(", "),
    subject: input.subject.trim(),
    text: input.text,
  };

  if (input.html !== undefined) {
    mailOptions.html = input.html;
  }
  if (input.replyTo !== undefined) {
    mailOptions.replyTo = input.replyTo;
  }
  if (input.cc !== undefined) {
    mailOptions.cc = input.cc;
  }
  if (input.bcc !== undefined) {
    mailOptions.bcc = input.bcc;
  }
  if (input.attachments !== undefined) {
    mailOptions.attachments = input.attachments;
  }

  try {
    const info = await transporter.sendMail(mailOptions);
    return {
      messageId: info.messageId,
      accepted: info.accepted.map(String),
      rejected: info.rejected.map(String),
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Unknown delivery failure";
    throw new EmailServiceError("SEND_FAILED", `Failed to send email: ${detail}`, 502);
  }
}

export async function sendWelcomeEmail(input: WelcomeEmailInput): Promise<SendEmailResult> {
  const safeName = escapeHtml(input.name.trim() || "there");
  const actionBlock = input.loginUrl
    ? `<p style="margin:24px 0;"><a href="${escapeHtml(input.loginUrl)}" style="display:inline-block;background:#0d6efd;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:6px;font-weight:600;">Sign In to MSC</a></p>`
    : "";

  const html = wrapBrandedLayout(
    "Welcome to MSC",
    `<h2 style="margin-top:0;color:#0a1931;">Welcome, ${safeName}!</h2>
     <p>Your account with <strong>The Memon Software Company (MSC) Pvt Ltd</strong> is ready.</p>
     ${actionBlock}
     <p>If you did not create this account, please reply to this email immediately.</p>`
  );

  const textLines = [
    `Welcome, ${input.name.trim() || "there"}!`,
    "",
    "Your account with The Memon Software Company (MSC) Pvt Ltd is ready.",
    ...(input.loginUrl ? ["", `Sign in: ${input.loginUrl}`] : []),
    "",
    "If you did not create this account, please contact us immediately.",
  ];

  return sendEmail({
    to: input.to,
    subject: "Welcome to The Memon Software Company (MSC)",
    text: textLines.join("\n"),
    html,
  });
}

export async function sendPasswordResetEmail(
  input: PasswordResetEmailInput
): Promise<SendEmailResult> {
  const greetingName = input.name?.trim() ? escapeHtml(input.name.trim()) : "there";
  const expiresText = input.expiresInText?.trim() || "15 minutes";
  const safeUrl = escapeHtml(input.resetUrl);

  const html = wrapBrandedLayout(
    "Password Recovery",
    `<h2 style="margin-top:0;color:#0a1931;">Reset Your Password</h2>
     <p>Hi ${greetingName},</p>
     <p>We received a request to reset your MSC account password. Click the button below to choose a new password:</p>
     <p style="margin:24px 0;">
       <a href="${safeUrl}" style="display:inline-block;background:#0d6efd;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:6px;font-weight:600;">Reset Password</a>
     </p>
     <p style="font-size:13px;color:#475569;">This link expires in <strong>${escapeHtml(expiresText)}</strong>. If you did not request a password reset, you can safely ignore this email.</p>`
  );

  const text = [
    `Hi ${input.name?.trim() || "there"},`,
    "",
    "We received a request to reset your MSC account password.",
    `Reset link (expires in ${expiresText}): ${input.resetUrl}`,
    "",
    "If you did not request this, you can safely ignore this email.",
  ].join("\n");

  return sendEmail({
    to: input.to,
    subject: "Password Reset Request — MSC",
    text,
    html,
  });
}

export async function sendVerificationCodeEmail(
  input: VerificationCodeEmailInput
): Promise<SendEmailResult> {
  const greetingName = input.name?.trim() ? escapeHtml(input.name.trim()) : "there";
  const purpose = input.purpose?.trim() || "account verification";
  const expiresText = input.expiresInText?.trim() || "10 minutes";

  const html = wrapBrandedLayout(
    "Verification Code",
    `<h2 style="margin-top:0;color:#0a1931;">Your Verification Code</h2>
     <p>Hi ${greetingName},</p>
     <p>Use the following code to complete your ${escapeHtml(purpose)}:</p>
     <div style="margin:20px 0;padding:14px 20px;background:#f1f5f9;border-radius:8px;font-size:28px;font-weight:700;letter-spacing:6px;text-align:center;color:#0a1931;">
       ${escapeHtml(input.code)}
     </div>
     <p style="font-size:13px;color:#475569;">This code expires in <strong>${escapeHtml(expiresText)}</strong>. Never share it with anyone.</p>`
  );

  const text = [
    `Hi ${input.name?.trim() || "there"},`,
    "",
    `Your verification code for ${purpose} is: ${input.code}`,
    `This code expires in ${expiresText}. Never share it with anyone.`,
  ].join("\n");

  return sendEmail({
    to: input.to,
    subject: `Your MSC Verification Code (${input.code})`,
    text,
    html,
  });
}

export async function sendContactInquiryEmail(
  input: ContactInquiryEmailInput
): Promise<SendEmailResult> {
  const subjectSuffix = input.subject?.trim() || "Website Contact Inquiry";
  const safeName = escapeHtml(input.senderName.trim());
  const safeEmail = escapeHtml(input.senderEmail.trim());
  const safeSubject = escapeHtml(subjectSuffix);
  const safeMessage = escapeHtml(input.message.trim()).replaceAll("\n", "<br />");

  const html = wrapBrandedLayout(
    "New Contact Form Inquiry",
    `<h2 style="margin-top:0;color:#0a1931;">New Contact Form Message</h2>
     <p><strong>Name:</strong> ${safeName}<br />
     <strong>Email:</strong> ${safeEmail}<br />
     <strong>Subject:</strong> ${safeSubject}</p>
     <div style="margin-top:16px;padding:16px;background:#f8fafc;border-left:4px solid #0d6efd;border-radius:4px;">
       ${safeMessage}
     </div>`
  );

  const text = [
    "New Contact Form Message",
    `Name: ${input.senderName.trim()}`,
    `Email: ${input.senderEmail.trim()}`,
    `Subject: ${subjectSuffix}`,
    "",
    input.message.trim(),
  ].join("\n");

  return sendEmail({
    to: emailConfig.contactReceiver(),
    replyTo: input.senderEmail.trim(),
    subject: `[MSC Contact] ${subjectSuffix}`,
    text,
    html,
  });
}
