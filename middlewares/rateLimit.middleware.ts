import { rateLimit } from "express-rate-limit";
import type { Options, RateLimitRequestHandler } from "express-rate-limit";
import { securityConfig } from "../config/security.config.js";

export interface CustomRateLimitOptions {
  windowMs: number;
  limit: number;
  message: string;
  skipSuccessfulRequests?: boolean;
}

export function createRateLimiter(
  options: CustomRateLimitOptions
): RateLimitRequestHandler {
  const retryAfterSeconds = Math.ceil(options.windowMs / 1000);

  const config: Partial<Options> = {
    windowMs: options.windowMs,
    limit: options.limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        code: "RATE_LIMIT_EXCEEDED",
        message: options.message,
        retryAfterSeconds,
      });
    },
  };

  if (options.skipSuccessfulRequests !== undefined) {
    config.skipSuccessfulRequests = options.skipSuccessfulRequests;
  }

  return rateLimit(config);
}

export const globalRateLimiter: RateLimitRequestHandler = createRateLimiter({
  windowMs: securityConfig.rateLimits.global.windowMs,
  limit: securityConfig.rateLimits.global.limit,
  message: "Too many requests from this IP. Please try again later.",
});

export const authRateLimiter: RateLimitRequestHandler = createRateLimiter({
  windowMs: securityConfig.rateLimits.auth.windowMs,
  limit: securityConfig.rateLimits.auth.limit,
  message: "Too many authentication attempts. Please wait before trying again.",
});

export const contactRateLimiter: RateLimitRequestHandler = createRateLimiter({
  windowMs: securityConfig.rateLimits.contact.windowMs,
  limit: securityConfig.rateLimits.contact.limit,
  message: "Too many contact form submissions. Please try again later.",
});
