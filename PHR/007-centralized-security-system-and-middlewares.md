# PHR-007: Create Centralized Security System & Middlewares

- **Date:** 2026-12-16
- **Stage:** Security & Express Middlewares
- **Status:** Completed

## User Prompt
- *"Create centralized security system and middlewares"*

## Summary of Changes

1. **Dependencies Installed:**
   - Added `helmet` and `express-rate-limit` (`dependencies`), plus `@types/bcrypt` (`devDependencies`).

2. **Centralized Security Policy (`config/security.config.ts`):**
   - Configures strict CORS allowlist (`CORS_ORIGIN`, `credentials: true`, `CorsOriginError`).
   - Configures Helmet HTTP security headers (CSP allowing self-hosted assets + Google Maps embeds + WebSocket connections, `Referrer-Policy`, production HSTS, `X-Powered-By` disabled).
   - Centralizes `trust proxy`, JSON/URL-encoded body size limits (`100kb`), bcrypt salt rounds (`12`) / password bounds (8–72 bytes), and global/auth/contact rate-limit budgets.

3. **Cryptographic & Password Helpers (`helpers/security.helper.ts`):**
   - `validatePasswordStrength`, `hashPassword`, `verifyPassword` (bcrypt with 72-byte upper-bound guard).
   - `generateSecureToken`, `generateNumericOtp` (`crypto.randomInt`), `hashTokenSha256`, `timingSafeCompare` (`crypto.timingSafeEqual`).

4. **Centralized Middlewares (`middlewares/`):**
   - `rateLimit.middleware.ts`: `globalRateLimiter`, `authRateLimiter`, `contactRateLimiter`, and `createRateLimiter()` factory with `draft-8` headers and uniform JSON `429` responses.
   - `sanitize.middleware.ts`: Express 5-safe in-place sanitizer (`sanitizeRequest`, `sanitizeInPlace`) stripping MongoDB operator keys (`$*`, keys containing `.`), prototype-pollution keys (`__proto__`, `constructor`, `prototype`), and NUL bytes (`\0`) across `req.body`, `req.params`, and read-only `req.query`; plus `validateObjectId(paramName)`.
   - `error.middleware.ts`: `AppError`, `asyncHandler`, `notFoundHandler` (`404`), and `globalErrorHandler` normalizing `AppError`, `JwtAuthError`, `EmailServiceError`, `CorsOriginError`, malformed JSON, and Mongoose `ValidationError` / `CastError` / duplicate key `11000` errors while hiding stack/internal details in production.
   - `security.middleware.ts`: One-call `applySecurityMiddlewares(app)` and `applyErrorMiddlewares(app)` bootstrapper, `requestIdMiddleware` (`X-Request-Id`), and unified barrel re-exports of all security middlewares (including `auth.middleware.ts`).

5. **Configuration & Verification:**
   - Documented optional security overrides in `.env.example`.
   - Verified with `tsc --noEmit` (0 errors) and runtime checks confirming password hashing/verification, OTP generation, constant-time comparison, NoSQL/prototype sanitization (including Express 5 read-only `req.query`), `validateObjectId`, `X-Request-Id`, `notFoundHandler`, and `x-powered-by` removal.

## Files Modified / Created
- Created `config/security.config.ts`
- Created `helpers/security.helper.ts`
- Created `middlewares/rateLimit.middleware.ts`
- Created `middlewares/sanitize.middleware.ts`
- Created `middlewares/error.middleware.ts`
- Created `middlewares/security.middleware.ts`
- Updated `.env.example`
- Updated `package.json` & `package-lock.json`
- Created `PHR/007-centralized-security-system-and-middlewares.md`
