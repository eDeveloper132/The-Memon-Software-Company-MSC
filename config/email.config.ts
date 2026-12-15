import "dotenv/config";

export interface EmailCredentials {
  user: string;
  pass: string;
}

export interface SmtpSettings {
  host: string;
  port: number;
  secure: boolean;
}

function parsePort(raw: string | undefined, fallback: number): number {
  if (!raw?.trim()) {
    return fallback;
  }
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseBoolean(raw: string | undefined, fallback: boolean): boolean {
  if (!raw?.trim()) {
    return fallback;
  }
  const normalized = raw.trim().toLowerCase();
  if (normalized === "true" || normalized === "1") {
    return true;
  }
  if (normalized === "false" || normalized === "0") {
    return false;
  }
  return fallback;
}

export function getEmailCredentials(): EmailCredentials {
  const user = process.env.EMAIL_USER?.trim() || process.env.email_name?.trim();
  const pass = process.env.EMAIL_PASS?.trim() || process.env.email_pass?.trim();

  if (!user || !pass) {
    throw new Error(
      "Email credentials are not configured. Set EMAIL_USER/EMAIL_PASS (or email_name/email_pass) in your .env file."
    );
  }

  return { user, pass };
}

export function getSmtpSettings(): SmtpSettings | null {
  const host = process.env.SMTP_HOST?.trim();
  if (!host) {
    return null;
  }
  const port = parsePort(process.env.SMTP_PORT, 587);
  const secure = parseBoolean(process.env.SMTP_SECURE, port === 465);
  return { host, port, secure };
}

export function validateEmailConfig(): void {
  getEmailCredentials();
}

export const emailConfig = {
  service: process.env.EMAIL_SERVICE?.trim() || "gmail",
  fromName: process.env.EMAIL_FROM_NAME?.trim() || "The Memon Software Company (MSC)",
  fromAddress: (): string =>
    process.env.EMAIL_FROM?.trim() || getEmailCredentials().user,
  contactReceiver: (): string =>
    process.env.CONTACT_RECEIVER_EMAIL?.trim() || getEmailCredentials().user,
  pool: {
    enabled: parseBoolean(process.env.EMAIL_POOL, true),
    maxConnections: parsePort(process.env.EMAIL_MAX_CONNECTIONS, 5),
    maxMessages: parsePort(process.env.EMAIL_MAX_MESSAGES, 100),
  },
} as const;
