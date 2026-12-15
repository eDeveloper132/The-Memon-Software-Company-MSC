import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import type { JwtPayload, SignOptions, VerifyOptions } from "jsonwebtoken";
import type { CookieOptions, Request, Response } from "express";
import type { Socket } from "socket.io";
import {
  getAccessSecret,
  getPasswordResetSecret,
  getRefreshSecret,
  jwtConfig,
} from "../config/jwt.config.js";

export type TokenType = "access" | "refresh" | "password_reset";
export type UserRole = "user" | "member" | "admin" | (string & {});

export interface TokenUserInput {
  id: string;
  email: string;
  role?: UserRole;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  tokenId: string;
}

export interface MscJwtPayload extends JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  tokenType: TokenType;
  jti: string;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export type JwtErrorCode =
  | "MISSING_TOKEN"
  | "EXPIRED_TOKEN"
  | "INVALID_TOKEN"
  | "INVALID_TOKEN_TYPE"
  | "CONFIG_ERROR";

export class JwtAuthError extends Error {
  readonly code: JwtErrorCode;
  readonly statusCode: number;

  constructor(code: JwtErrorCode, message: string, statusCode = 401) {
    super(message);
    this.name = "JwtAuthError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

function getSecretForType(tokenType: TokenType): string {
  try {
    switch (tokenType) {
      case "access":
        return getAccessSecret();
      case "refresh":
        return getRefreshSecret();
      case "password_reset":
        return getPasswordResetSecret();
    }
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "JWT secret configuration error.";
    throw new JwtAuthError("CONFIG_ERROR", message, 500);
  }
}

function getExpiryForType(tokenType: TokenType): NonNullable<SignOptions["expiresIn"]> {
  switch (tokenType) {
    case "access":
      return jwtConfig.expiresIn.access;
    case "refresh":
      return jwtConfig.expiresIn.refresh;
    case "password_reset":
      return jwtConfig.expiresIn.passwordReset;
  }
}

function signToken(user: TokenUserInput, tokenType: TokenType): string {
  const secret = getSecretForType(tokenType);
  const tokenId = randomUUID();
  const payload = {
    email: user.email,
    role: user.role ?? "user",
    tokenType,
  };

  const options: SignOptions = {
    algorithm: jwtConfig.algorithm,
    expiresIn: getExpiryForType(tokenType),
    issuer: jwtConfig.issuer,
    audience: jwtConfig.audience,
    subject: user.id,
    jwtid: tokenId,
  };

  return jwt.sign(payload, secret, options);
}

function isMscJwtPayload(decoded: string | JwtPayload): decoded is MscJwtPayload {
  return (
    typeof decoded === "object" &&
    decoded !== null &&
    typeof decoded.sub === "string" &&
    typeof decoded["email"] === "string" &&
    typeof decoded["role"] === "string" &&
    typeof decoded["tokenType"] === "string" &&
    typeof decoded.jti === "string"
  );
}

function verifyToken(token: string, expectedType: TokenType): MscJwtPayload {
  if (!token || !token.trim()) {
    throw new JwtAuthError("MISSING_TOKEN", "Authentication token is required.", 401);
  }

  const secret = getSecretForType(expectedType);
  const options: VerifyOptions = {
    algorithms: [jwtConfig.algorithm],
    issuer: jwtConfig.issuer,
    audience: jwtConfig.audience,
  };

  try {
    const decoded = jwt.verify(token, secret, options);

    if (!isMscJwtPayload(decoded)) {
      throw new JwtAuthError("INVALID_TOKEN", "Malformed authentication token.", 401);
    }

    if (decoded.tokenType !== expectedType) {
      throw new JwtAuthError(
        "INVALID_TOKEN_TYPE",
        `Expected a ${expectedType} token.`,
        401
      );
    }

    return decoded;
  } catch (err) {
    if (err instanceof JwtAuthError) {
      throw err;
    }
    if (err instanceof jwt.TokenExpiredError) {
      throw new JwtAuthError("EXPIRED_TOKEN", "Authentication token has expired.", 401);
    }
    throw new JwtAuthError("INVALID_TOKEN", "Invalid authentication token.", 401);
  }
}

export function signAccessToken(user: TokenUserInput): string {
  return signToken(user, "access");
}

export function signRefreshToken(user: TokenUserInput): string {
  return signToken(user, "refresh");
}

export function signPasswordResetToken(user: TokenUserInput): string {
  return signToken(user, "password_reset");
}

export function signTokenPair(user: TokenUserInput): TokenPair {
  return {
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user),
  };
}

export function verifyAccessToken(token: string): MscJwtPayload {
  return verifyToken(token, "access");
}

export function verifyRefreshToken(token: string): MscJwtPayload {
  return verifyToken(token, "refresh");
}

export function verifyPasswordResetToken(token: string): MscJwtPayload {
  return verifyToken(token, "password_reset");
}

export function toAuthenticatedUser(payload: MscJwtPayload): AuthenticatedUser {
  return {
    id: payload.sub,
    email: payload.email,
    role: payload.role,
    tokenId: payload.jti,
  };
}

function parseBearerHeader(headerValue: string | undefined): string | null {
  if (!headerValue) {
    return null;
  }
  const [scheme, token] = headerValue.trim().split(/\s+/);
  if (scheme?.toLowerCase() !== "bearer" || !token) {
    return null;
  }
  return token;
}

function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) {
    return cookies;
  }
  for (const part of cookieHeader.split(";")) {
    const eqIndex = part.indexOf("=");
    if (eqIndex === -1) {
      continue;
    }
    const key = part.slice(0, eqIndex).trim();
    const rawValue = part.slice(eqIndex + 1).trim();
    if (!key) {
      continue;
    }
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  }
  return cookies;
}

export function extractTokenFromRequest(
  req: Request,
  cookieName: string = jwtConfig.cookies.accessName
): string | null {
  const bearerToken = parseBearerHeader(req.headers.authorization);
  if (bearerToken) {
    return bearerToken;
  }

  const parsedCookies = req.cookies as Record<string, unknown> | undefined;
  const cookieToken = parsedCookies?.[cookieName];
  if (typeof cookieToken === "string" && cookieToken.trim()) {
    return cookieToken.trim();
  }

  const fallbackCookies = parseCookieHeader(req.headers.cookie);
  const rawCookieToken = fallbackCookies[cookieName];
  return rawCookieToken?.trim() || null;
}

export function extractTokenFromSocket(socket: Socket): string | null {
  const authToken = socket.handshake.auth?.["token"];
  if (typeof authToken === "string" && authToken.trim()) {
    return authToken.trim().replace(/^Bearer\s+/i, "");
  }

  const authHeader = socket.handshake.headers.authorization;
  const bearerToken = parseBearerHeader(
    typeof authHeader === "string" ? authHeader : undefined
  );
  if (bearerToken) {
    return bearerToken;
  }

  const cookies = parseCookieHeader(socket.handshake.headers.cookie);
  return cookies[jwtConfig.cookies.accessName]?.trim() || null;
}

export function setAuthCookies(res: Response, tokens: TokenPair): void {
  const accessCookieOptions: CookieOptions = {
    ...jwtConfig.cookies.baseOptions,
    maxAge: jwtConfig.cookies.accessMaxAgeMs,
  };

  const refreshCookieOptions: CookieOptions = {
    ...jwtConfig.cookies.baseOptions,
    path: jwtConfig.cookies.refreshPath,
    maxAge: jwtConfig.cookies.refreshMaxAgeMs,
  };

  res.cookie(jwtConfig.cookies.accessName, tokens.accessToken, accessCookieOptions);
  res.cookie(jwtConfig.cookies.refreshName, tokens.refreshToken, refreshCookieOptions);
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie(jwtConfig.cookies.accessName, jwtConfig.cookies.baseOptions);
  res.clearCookie(jwtConfig.cookies.refreshName, {
    ...jwtConfig.cookies.baseOptions,
    path: jwtConfig.cookies.refreshPath,
  });
}
