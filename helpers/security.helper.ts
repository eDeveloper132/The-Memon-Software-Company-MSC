import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import bcrypt from "bcrypt";
import { securityConfig } from "../config/security.config.js";

export interface PasswordValidationResult {
  valid: boolean;
  errors: string[];
}

export function validatePasswordStrength(password: string): PasswordValidationResult {
  const errors: string[] = [];
  const { minLength, maxLength } = securityConfig.password;

  if (typeof password !== "string" || password.length < minLength) {
    errors.push(`Password must be at least ${minLength} characters long.`);
  }
  if (typeof password === "string" && Buffer.byteLength(password, "utf8") > maxLength) {
    errors.push(`Password must not exceed ${maxLength} bytes.`);
  }
  if (typeof password === "string") {
    if (!/[a-z]/.test(password)) {
      errors.push("Password must contain at least one lowercase letter.");
    }
    if (!/[A-Z]/.test(password)) {
      errors.push("Password must contain at least one uppercase letter.");
    }
    if (!/\d/.test(password)) {
      errors.push("Password must contain at least one number.");
    }
    if (!/[^A-Za-z0-9]/.test(password)) {
      errors.push("Password must contain at least one special character.");
    }
  }

  return { valid: errors.length === 0, errors };
}

export async function hashPassword(plainPassword: string): Promise<string> {
  if (!plainPassword) {
    throw new Error("Password cannot be empty.");
  }
  if (Buffer.byteLength(plainPassword, "utf8") > securityConfig.password.maxLength) {
    throw new Error(
      `Password exceeds maximum length of ${securityConfig.password.maxLength} bytes.`
    );
  }
  return bcrypt.hash(plainPassword, securityConfig.password.bcryptRounds);
}

export async function verifyPassword(
  plainPassword: string,
  hashedPassword: string
): Promise<boolean> {
  if (!plainPassword || !hashedPassword) {
    return false;
  }
  if (Buffer.byteLength(plainPassword, "utf8") > securityConfig.password.maxLength) {
    return false;
  }
  return bcrypt.compare(plainPassword, hashedPassword);
}

export function generateSecureToken(byteLength = 32): string {
  return randomBytes(byteLength).toString("hex");
}

export function generateNumericOtp(digits = 6): string {
  if (!Number.isInteger(digits) || digits < 4 || digits > 10) {
    throw new Error("OTP digits must be an integer between 4 and 10.");
  }
  const min = 10 ** (digits - 1);
  const max = 10 ** digits;
  return String(randomInt(min, max));
}

export function hashTokenSha256(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function timingSafeCompare(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}
