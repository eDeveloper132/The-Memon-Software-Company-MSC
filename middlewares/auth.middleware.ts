import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ExtendedError, Socket } from "socket.io";
import { jwtConfig } from "../config/jwt.config.js";
import {
  JwtAuthError,
  extractTokenFromRequest,
  extractTokenFromSocket,
  toAuthenticatedUser,
  verifyAccessToken,
  verifyRefreshToken,
} from "../services/jwt.service.js";
import type { AuthenticatedUser, UserRole } from "../services/jwt.service.js";

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      authToken?: string;
    }
  }
}

function sendAuthError(res: Response, err: unknown): void {
  if (err instanceof JwtAuthError) {
    res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
    });
    return;
  }

  res.status(401).json({
    success: false,
    code: "INVALID_TOKEN",
    message: "Authentication failed.",
  });
}

export const requireAuth: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    const token = extractTokenFromRequest(req, jwtConfig.cookies.accessName);
    if (!token) {
      throw new JwtAuthError("MISSING_TOKEN", "Authentication token is required.", 401);
    }

    const payload = verifyAccessToken(token);
    req.user = toAuthenticatedUser(payload);
    req.authToken = token;
    next();
  } catch (err) {
    sendAuthError(res, err);
  }
};

export const optionalAuth: RequestHandler = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const token = extractTokenFromRequest(req, jwtConfig.cookies.accessName);
  if (!token) {
    next();
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = toAuthenticatedUser(payload);
    req.authToken = token;
  } catch {
    // Invalid or expired optional tokens are ignored rather than blocking public routes.
  }

  next();
};

export function requireRole(...allowedRoles: UserRole[]): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        code: "MISSING_TOKEN",
        message: "Authentication required.",
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        code: "FORBIDDEN",
        message: "You do not have permission to access this resource.",
      });
      return;
    }

    next();
  };
}

export const requireRefreshAuth: RequestHandler = (
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  try {
    const cookieToken = extractTokenFromRequest(req, jwtConfig.cookies.refreshName);
    const body = req.body as Record<string, unknown> | undefined;
    const bodyToken =
      typeof body?.["refreshToken"] === "string" ? body["refreshToken"].trim() : null;

    const token = cookieToken || bodyToken;
    if (!token) {
      throw new JwtAuthError("MISSING_TOKEN", "Refresh token is required.", 401);
    }

    const payload = verifyRefreshToken(token);
    req.user = toAuthenticatedUser(payload);
    req.authToken = token;
    next();
  } catch (err) {
    sendAuthError(res, err);
  }
};

export function socketAuthMiddleware(
  socket: Socket,
  next: (err?: ExtendedError) => void
): void {
  try {
    const token = extractTokenFromSocket(socket);
    if (!token) {
      next(new JwtAuthError("MISSING_TOKEN", "Authentication token is required.", 401));
      return;
    }

    const payload = verifyAccessToken(token);
    socket.data.user = toAuthenticatedUser(payload);
    next();
  } catch (err) {
    if (err instanceof Error) {
      next(err);
      return;
    }
    next(new JwtAuthError("INVALID_TOKEN", "Socket authentication failed.", 401));
  }
}
