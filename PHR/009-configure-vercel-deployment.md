# PHR-009: Configure Vercel Deployment (`vercel.json` & Serverless Entry)

- **Date:** 2026-12-16
- **Stage:** Deployment Configuration
- **Status:** Completed

## User Prompt
- *"update vercel.json"*

## Summary of Changes
1. **Updated `vercel.json`:**
   - Configured modern Vercel v2 settings (avoiding deprecated `builds` / `routes`).
   - Set `buildCommand: "npm run build"` so both backend (`dist/`) and browser ES modules (`public/js/`) compile on deploy.
   - Configured `functions["api/index.ts"]` with `maxDuration: 30` and `includeFiles: "{public/**,storage/logo/**}"` so Express can serve the info page and company logo from the serverless bundle.
   - Added catch-all rewrite `/(.*)` -> `/api` and cache headers for `/assets/logo/*`, `/css/*`, and `/js/*`.
2. **Created Serverless Entry Point (`api/index.ts`):**
   - Lazily establishes and caches the isolated MongoDB connection (`connectDatabase()`, never using default `test` DB) across warm invocations and forwards HTTP requests to the Express `app`.
3. **Hardened `index.ts` & `tsconfig.json` for Serverless Compatibility:**
   - Changed default export of `index.ts` from the `createApp` factory to the Express `app` instance (`export const app = createApp(); export default app;`).
   - Updated `PROJECT_ROOT` resolution in `index.ts` to check `process.cwd()` first so `public/` and `storage/logo/` resolve reliably in both local and Vercel runtimes.
   - Included `api/**/*.ts` in `tsconfig.json`.
4. **Verification:**
   - Verified `npm run build` succeeds with 0 errors and validated `vercel.json` and compiled `dist/index.js` + `dist/api/index.js` exports.

## Deployment Notes
- Set `MONGO_DB_NAME` (dedicated MSC database name, never `test`), `MONGO_USERNAME`/`MONGO_PASSWORD` (or `MONGODB_URI`), `JWT_SECRET`, `EMAIL_USER`/`EMAIL_PASS`, and `CORS_ORIGIN` in Vercel Project Environment Variables.
- Vercel Serverless Functions do not support persistent Socket.IO WebSocket connections; host Socket.IO on a stateful Node runtime (e.g., Railway, Render, Fly.io, or VPS) if persistent WebSockets are required in production.

## Files Modified / Created
- Populated `vercel.json`
- Created `api/index.ts`
- Updated `index.ts`
- Updated `tsconfig.json`
- Created `PHR/009-configure-vercel-deployment.md`
