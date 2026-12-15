import { randomUUID } from "node:crypto";
import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import type { Express, NextFunction, Request, RequestHandler, Response } from "express";
import helmet from "helmet";
import {
  buildCorsOptions,
  buildHelmetOptions,
  securityConfig,
} from "../config/security.config.js";
import { globalErrorHandler, notFoundHandler } from "./error.middleware.js";
import { globalRateLimiter } from "./rateLimit.middleware.js";
import { sanitizeRequest } from "./sanitize.middleware.js";

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
    }
  }
}

const SAFE_REQUEST_ID_PATTERN = /^[a-zA-Z0-9_-]{8,64}$/;

export const requestIdMiddleware: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  const incoming = req.header("x-request-id")?.trim();
  const id =
    incoming && SAFE_REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();

  req.requestId = id;
  res.setHeader("X-Request-Id", id);
  next();
};

export interface ApplySecurityOptions {
  /** Path prefix where the global rate limiter applies (default: "/api"). Set to false to disable. */
  rateLimitPath?: string | false;
}

/**
 * Applies the centralized MSC security middleware stack to an Express app
 * in hardened order (headers, CORS, cookies, bounded body parsers, NoSQL/prototype
 * sanitization, and global API rate limiting).
 */
export function applySecurityMiddlewares(
  app: Express,
  options: ApplySecurityOptions = {}
): void {
  app.disable("x-powered-by");
  app.set("trust proxy", securityConfig.trustProxy);

  app.use(requestIdMiddleware);
  app.use(helmet(buildHelmetOptions()));
  app.use(cors(buildCorsOptions()));
  app.use(cookieParser());
  app.use(express.json({ limit: securityConfig.bodyLimits.json }));
  app.use(
    express.urlencoded({
      extended: true,
      limit: securityConfig.bodyLimits.urlencoded,
    })
  );
  app.use(sanitizeRequest);

  const rateLimitPath = options.rateLimitPath ?? "/api";
  if (rateLimitPath !== false) {
    app.use(rateLimitPath, globalRateLimiter);
  }
}

/**
 * Mounts centralized 404 and global error handlers. Call after registering all routes.
 */
export function applyErrorMiddlewares(app: Express): void {
  app.use(notFoundHandler);
  app.use(globalErrorHandler);
}

export {
  optionalAuth,
  requireAuth,
  requireRefreshAuth,
  requireRole,
  socketAuthMiddleware,
} from "./auth.middleware.js";
export {
  AppError,
  asyncHandler,
  globalErrorHandler,
  notFoundHandler,
} from "./error.middleware.js";
export {
  authRateLimiter,
  contactRateLimiter,
  createRateLimiter,
  globalRateLimiter,
} from "./rateLimit.middleware.js";
export {
  sanitizeInPlace,
  sanitizeRequest,
  validateObjectId,
} from "./sanitize.middleware.js";
