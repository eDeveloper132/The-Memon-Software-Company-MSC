# PHR-010: Fix Vercel CLI 69 Native Express Routing & Asset Bundling

- **Date:** 2026-12-16
- **Stage:** Deployment Troubleshooting & Optimization
- **Status:** Completed

## Trigger
- Vercel CLI 69.2.0 build log reported:
  `WARNING! Internal rewrites in backend framework projects now route requests using the rewritten destination path.`
- Root cause: Vercel CLI 69 detected `index.ts` natively as an Express backend framework, so the catch-all rewrite `/(.*) -> /api` in `vercel.json` would overwrite incoming request paths to `/api` before reaching Express routes.

## Summary of Changes
1. **Updated `vercel.json`:**
   - Removed the conflicting catch-all `rewrites` block and `functions["api/index.ts"]` override so Vercel's native Express backend routing preserves original URLs (`/`, `/info`, `/health`, `/api/info`, `/api/public/contact`).
   - Kept `installCommand`, `buildCommand` (`npm run build`), and CDN cache `headers`.
2. **Removed Redundant `api/index.ts` Wrapper:**
   - Deleted `api/index.ts` and removed `"api/**/*.ts"` from `tsconfig.json`.
   - Moved lazy warm-invocation MongoDB initialization (`ensureServerlessDatabase()`) directly into `index.ts` gated on `process.env.VERCEL`.
3. **Guaranteed Logo Asset Delivery on Vercel CDN:**
   - Added `build:assets` script to `package.json` copying `storage/logo/` -> `public/assets/logo/` during `npm run build`.
   - Added `public/assets/` to `.gitignore` so `storage/logo/logo.jpg` remains the single tracked source while Vercel serves `/assets/logo/logo.jpg` directly from Edge CDN.

## Notes on Remaining Non-Blocking Build Log Warnings
- `npm warn Unknown env config "cache-dir"` — comes from Vercel's own build environment variables, harmless.
- `npm warn install-scripts: bcrypt@6.0.0 (node-gyp-build)` — informational warning for native prebuild lookup; `bcrypt@6.0.0` installs cleanly with 0 vulnerabilities.

## Files Modified / Created / Deleted
- Updated `vercel.json`, `index.ts`, `package.json`, `tsconfig.json`, `.gitignore`
- Deleted `api/index.ts`
- Created `PHR/010-fix-vercel-express-routing-and-assets.md`
