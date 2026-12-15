import chalk from "chalk";
import type {
  ErrorRequestHandler,
  NextFunction,
  Request,
  RequestHandler,
  Response,
} from "express";
import { CorsOriginError, securityConfig } from "../config/security.config.js";
import { EmailServiceError } from "../services/email.service.js";
import { JwtAuthError } from "../services/jwt.service.js";

export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly isOperational: boolean;
  readonly details?: unknown;

  constructor(
    message: string,
    statusCode = 500,
    code = "INTERNAL_ERROR",
    details?: unknown
  ) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = statusCode < 500;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

export function asyncHandler(
  handler: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

export const notFoundHandler: RequestHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    code: "NOT_FOUND",
    message: `Route '${req.method} ${req.originalUrl}' not found.`,
    ...(req.requestId ? { requestId: req.requestId } : {}),
  });
};

interface MongooseLikeError extends Error {
  code?: number;
  status?: number;
  path?: string;
  keyValue?: Record<string, unknown>;
  errors?: Record<string, { message?: string }>;
}

function normalizeError(err: unknown): {
  statusCode: number;
  code: string;
  message: string;
  details?: unknown;
} {
  if (err instanceof AppError) {
    return {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
    };
  }

  if (err instanceof JwtAuthError) {
    return {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
    };
  }

  if (err instanceof EmailServiceError) {
    return {
      statusCode: err.statusCode,
      code: err.code,
      message: securityConfig.isProduction
        ? "Unable to process email request at this time."
        : err.message,
    };
  }

  if (err instanceof CorsOriginError) {
    return {
      statusCode: err.statusCode,
      code: err.code,
      message: err.message,
    };
  }

  if (err instanceof SyntaxError) {
    const syntaxErr = err as SyntaxError & { status?: number; body?: unknown };
    if (syntaxErr.status === 400 && "body" in syntaxErr) {
      return {
        statusCode: 400,
        code: "INVALID_JSON",
        message: "Request body contains malformed JSON.",
      };
    }
  }

  const candidate = (typeof err === "object" && err !== null
    ? err
    : null) as MongooseLikeError | null;

  if (candidate?.name === "ValidationError" && candidate.errors) {
    const details = Object.entries(candidate.errors).map(([field, info]) => ({
      field,
      message: info?.message || "Invalid value.",
    }));
    return {
      statusCode: 400,
      code: "VALIDATION_ERROR",
      message: "Input validation failed.",
      details,
    };
  }

  if (candidate?.name === "CastError") {
    return {
      statusCode: 400,
      code: "INVALID_FIELD_VALUE",
      message: `Invalid value provided for '${candidate.path ?? "parameter"}'.`,
    };
  }

  if (candidate?.code === 11000) {
    const duplicateFields = candidate.keyValue ? Object.keys(candidate.keyValue) : [];
    return {
      statusCode: 409,
      code: "DUPLICATE_RESOURCE",
      message:
        duplicateFields.length > 0
          ? `A record with this ${duplicateFields.join(", ")} already exists.`
          : "Duplicate record conflict.",
    };
  }

  const fallbackMessage =
    !securityConfig.isProduction && err instanceof Error
      ? err.message
      : "An unexpected internal server error occurred.";

  return {
    statusCode: 500,
    code: "INTERNAL_ERROR",
    message: fallbackMessage,
  };
}

export const globalErrorHandler: ErrorRequestHandler = (
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  const normalized = normalizeError(err);

  if (normalized.statusCode >= 500) {
    const reqTag = req.requestId ? ` [${req.requestId}]` : "";
    console.error(
      chalk.red(`[Error]${reqTag} ${req.method} ${req.originalUrl}:`),
      err
    );
  }

  res.status(normalized.statusCode).json({
    success: false,
    code: normalized.code,
    message: normalized.message,
    ...(normalized.details !== undefined ? { details: normalized.details } : {}),
    ...(req.requestId ? { requestId: req.requestId } : {}),
  });
};
