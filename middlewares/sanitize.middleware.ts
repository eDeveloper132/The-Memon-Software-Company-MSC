import type { NextFunction, Request, RequestHandler, Response } from "express";

const PROTOTYPE_POLLUTION_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const OBJECT_ID_PATTERN = /^[a-fA-F0-9]{24}$/;

function isUnsafeKey(key: string): boolean {
  return (
    PROTOTYPE_POLLUTION_KEYS.has(key) ||
    key.startsWith("$") ||
    key.includes(".") ||
    key.includes("\0")
  );
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value) as unknown;
  return proto === Object.prototype || proto === null;
}

/**
 * Recursively strips MongoDB operator keys (`$*`, keys containing `.`),
 * prototype pollution keys (`__proto__`, `constructor`, `prototype`), and
 * NUL bytes (`\0`) in place so it works safely with Express 5 read-only `req.query`.
 */
export function sanitizeInPlace(target: unknown): unknown {
  if (typeof target === "string") {
    return target.replaceAll("\0", "");
  }

  if (Array.isArray(target)) {
    for (let i = 0; i < target.length; i += 1) {
      target[i] = sanitizeInPlace(target[i]);
    }
    return target;
  }

  if (isPlainRecord(target)) {
    for (const key of Object.keys(target)) {
      if (isUnsafeKey(key)) {
        delete target[key];
        continue;
      }
      target[key] = sanitizeInPlace(target[key]);
    }
    return target;
  }

  return target;
}

export const sanitizeRequest: RequestHandler = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  if (req.body && typeof req.body === "object") {
    sanitizeInPlace(req.body);
  }
  if (req.params && typeof req.params === "object") {
    sanitizeInPlace(req.params);
  }
  if (req.query && typeof req.query === "object") {
    sanitizeInPlace(req.query);
  }
  next();
};

export function validateObjectId(paramName = "id"): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    const rawValue = req.params[paramName];
    const value = typeof rawValue === "string" ? rawValue.trim() : "";

    if (!OBJECT_ID_PATTERN.test(value)) {
      res.status(400).json({
        success: false,
        code: "INVALID_ID",
        message: `Invalid identifier format for '${paramName}'.`,
      });
      return;
    }

    next();
  };
}
