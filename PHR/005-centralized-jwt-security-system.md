# PHR-005: Configure Centralized JWT Security System

- **Date:** 2026-12-16
- **Stage:** Security & Authentication
- **Status:** Completed

## User Prompt
- *"configure centralized jwt security system"*

## Summary of Changes
1. **Dependencies Installed:**
   - Added `jsonwebtoken` (`dependencies`) and `@types/jsonwebtoken` (`devDependencies`).
2. **Centralized Configuration (`config/jwt.config.ts`):**
   - Reads `JWT_SECRET` with backwards-compatible fallback to `jwt_secret` (already present in `.env`).
   - Supports optional dedicated `JWT_REFRESH_SECRET` and `JWT_RESET_SECRET`; when omitted, derives domain-separated keys via HMAC-SHA256 so refresh and password-reset tokens cannot verify as access tokens.
   - Centralizes algorithm (`HS256`), issuer (`msc-api`), audience (`msc-client`), token lifetimes (`15m` access, `7d` refresh, `15m` password reset), hardened HTTP-only cookie defaults (`httpOnly: true`, `sameSite: "lax"`, `secure` in production), and startup validation (`validateJwtConfig()`).
3. **Centralized Token Service (`services/jwt.service.ts`):**
   - Provides typed `signAccessToken`, `signRefreshToken`, `signPasswordResetToken`, `signTokenPair`, `verifyAccessToken`, `verifyRefreshToken`, and `verifyPasswordResetToken`.
   - Enforces algorithm allowlisting (`["HS256"]`), issuer/audience checks, unique `jti` (`crypto.randomUUID()`), and strict `tokenType` validation.
   - Includes unified token extractors for Express (`Authorization: Bearer` + cookies) and Socket.IO (`handshake.auth.token`, header, cookies), plus `setAuthCookies` / `clearAuthCookies` helpers and a typed `JwtAuthError` class.
4. **Centralized Auth Middleware (`middlewares/auth.middleware.ts`):**
   - Adds Express `Request` typing (`req.user`, `req.authToken`).
   - Exports `requireAuth`, `optionalAuth`, `requireRole(...roles)`, `requireRefreshAuth`, and `socketAuthMiddleware` for Socket.IO.
5. **Project Config & Verification:**
   - Updated `tsconfig.json` (`"types": ["node"]`) so `@types/node` resolves cleanly.
   - Updated `.env.example` with optional JWT override variables.
   - Verified with `tsc --noEmit` (0 errors) and an isolated runtime smoke test confirming signing, verification, and cross-token rejection.

## Files Modified / Created
- Created `config/jwt.config.ts`
- Created `services/jwt.service.ts`
- Created `middlewares/auth.middleware.ts`
- Updated `tsconfig.json`
- Updated `.env.example`
- Updated `package.json` & `package-lock.json`
- Created `PHR/005-centralized-jwt-security-system.md`
