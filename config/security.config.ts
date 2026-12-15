import "dotenv/config";
import type { CorsOptions } from "cors";
import type { HelmetOptions } from "helmet";

const isProduction = process.env.NODE_ENV === "production";

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw?.trim()) {
    return fallback;
  }
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getAllowedCorsOrigins(): string[] {
  const raw = process.env.CORS_ORIGIN?.trim();
  if (!raw) {
    return isProduction
      ? []
      : ["http://localhost:3000", "http://localhost:5173", "http://127.0.0.1:3000"];
  }
  return raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export class CorsOriginError extends Error {
  readonly statusCode = 403;
  readonly code = "CORS_ORIGIN_DENIED";

  constructor(origin: string) {
    super(`Origin '${origin}' is not allowed by CORS policy.`);
    this.name = "CorsOriginError";
  }
}

export function buildCorsOptions(): CorsOptions {
  const allowedOrigins = getAllowedCorsOrigins();
  const allowAll = allowedOrigins.includes("*");

  return {
    origin(origin, callback) {
      // Allow same-origin / server-to-server / curl requests with no Origin header.
      if (!origin || allowAll || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new CorsOriginError(origin));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "X-Request-Id"],
    exposedHeaders: ["X-Request-Id", "RateLimit-Limit", "RateLimit-Remaining", "RateLimit-Reset"],
    maxAge: 600,
  };
}

export function buildHelmetOptions(): HelmetOptions {
  return {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'", "ws:", "wss:", ...getAllowedCorsOrigins().filter((o) => o !== "*")],
        frameSrc: ["'self'", "https://www.google.com", "https://maps.google.com"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'self'"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "same-site" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    hsts: isProduction
      ? { maxAge: 31_536_000, includeSubDomains: true, preload: true }
      : false,
  };
}

export const securityConfig = {
  isProduction,
  trustProxy: parsePositiveInt(process.env.TRUST_PROXY, 1),
  bodyLimits: {
    json: process.env.BODY_JSON_LIMIT?.trim() || "100kb",
    urlencoded: process.env.BODY_URLENCODED_LIMIT?.trim() || "100kb",
  },
  password: {
    bcryptRounds: parsePositiveInt(process.env.BCRYPT_SALT_ROUNDS, 12),
    minLength: 8,
    maxLength: 72,
  },
  rateLimits: {
    global: {
      windowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
      limit: parsePositiveInt(process.env.RATE_LIMIT_MAX, 100),
    },
    auth: {
      windowMs: parsePositiveInt(process.env.AUTH_RATE_LIMIT_WINDOW_MS, 15 * 60 * 1000),
      limit: parsePositiveInt(process.env.AUTH_RATE_LIMIT_MAX, 10),
    },
    contact: {
      windowMs: parsePositiveInt(process.env.CONTACT_RATE_LIMIT_WINDOW_MS, 60 * 60 * 1000),
      limit: parsePositiveInt(process.env.CONTACT_RATE_LIMIT_MAX, 5),
    },
  },
} as const;
