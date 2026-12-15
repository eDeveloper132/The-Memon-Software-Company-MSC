import { createHmac } from "node:crypto";
import "dotenv/config";
import type { CookieOptions } from "express";
import type { Algorithm, SignOptions } from "jsonwebtoken";

const isProduction = process.env.NODE_ENV === "production";

function resolveBaseSecret(): string {
  const secret = process.env.JWT_SECRET?.trim() || process.env.jwt_secret?.trim();
  if (!secret) {
    throw new Error(
      "JWT secret is not configured. Set JWT_SECRET (or jwt_secret) in your .env file."
    );
  }
  return secret;
}

function derivePurposeKey(baseSecret: string, purpose: string): string {
  return createHmac("sha256", baseSecret).update(`msc-jwt:${purpose}`).digest("hex");
}

export function getAccessSecret(): string {
  return resolveBaseSecret();
}

export function getRefreshSecret(): string {
  return (
    process.env.JWT_REFRESH_SECRET?.trim() ||
    derivePurposeKey(resolveBaseSecret(), "refresh")
  );
}

export function getPasswordResetSecret(): string {
  return (
    process.env.JWT_RESET_SECRET?.trim() ||
    derivePurposeKey(resolveBaseSecret(), "password_reset")
  );
}

export function validateJwtConfig(): void {
  const secret = resolveBaseSecret();
  if (secret.length < 32) {
    const message =
      "JWT secret is shorter than 32 characters. Use a high-entropy 32+ character secret.";
    if (isProduction) {
      throw new Error(message);
    }
    console.warn(`[JWT Security Warning] ${message}`);
  }
}

export const jwtConfig = {
  algorithm: "HS256" as Algorithm,
  issuer: process.env.JWT_ISSUER?.trim() || "msc-api",
  audience: process.env.JWT_AUDIENCE?.trim() || "msc-client",
  expiresIn: {
    access: (process.env.JWT_ACCESS_EXPIRES_IN?.trim() ||
      "15m") as NonNullable<SignOptions["expiresIn"]>,
    refresh: (process.env.JWT_REFRESH_EXPIRES_IN?.trim() ||
      "7d") as NonNullable<SignOptions["expiresIn"]>,
    passwordReset: (process.env.JWT_RESET_EXPIRES_IN?.trim() ||
      "15m") as NonNullable<SignOptions["expiresIn"]>,
  },
  cookies: {
    accessName: process.env.JWT_ACCESS_COOKIE?.trim() || "msc_access_token",
    refreshName: process.env.JWT_REFRESH_COOKIE?.trim() || "msc_refresh_token",
    accessMaxAgeMs: 15 * 60 * 1000,
    refreshMaxAgeMs: 7 * 24 * 60 * 60 * 1000,
    refreshPath: process.env.JWT_REFRESH_COOKIE_PATH?.trim() || "/",
    baseOptions: {
      httpOnly: true,
      secure: isProduction,
      sameSite: "lax",
      path: "/",
    } satisfies CookieOptions,
  },
} as const;
