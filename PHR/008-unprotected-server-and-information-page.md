# PHR-008: Create Unprotected Server & MSC Information Page

- **Date:** 2026-12-16
- **Stage:** Server Entry Point & Public Information Frontend
- **Status:** Completed

## User Prompt
- *"create server and information page that are unprotected"*

## Summary of Changes

### 1. Build System & Isolated Database Connector
- Updated `tsconfig.json` to compile backend TypeScript to `dist/` (excluding `public/`).
- Created `tsconfig.client.json` to compile `public/ts/**/*.ts` and `public/components/**/*.ts` into browser ES modules under `public/js/`.
- Updated `package.json` with `build:server`, `build:client`, `build`, `typecheck`, `start`, and `dev` scripts (`main: "dist/index.js"`).
- Added `public/js/` to `.gitignore` and documented `PORT` and `MONGO_DB_NAME` in `.env.example`.
- Created `config/database.ts` with strict database isolation (`MONGO_DB_NAME`, defaulting to `msc_app` and explicitly refusing `test` to protect data on the shared MongoDB Atlas cluster).

### 2. Unprotected Express + Socket.IO Server
- Created `controllers/public.controller.ts` and `routes/public.routes.ts` exposing unprotected public endpoints:
  - `GET /health` — live server uptime, DB status, and Socket.IO status.
  - `GET /api/info` — structured MSC company profile, services, projects, URLs, team, and office info.
  - `POST /api/public/contact` — rate-limited (`contactRateLimiter`), sanitized contact form submission wired to `services/email.service.ts` and Socket.IO admin notifications.
- Implemented `index.ts` (`createApp()`, `startServer()`):
  - Applies `applySecurityMiddlewares(app)` and `applyErrorMiddlewares(app)`.
  - Blocks raw `.ts` / `.map` source exposure under `public/`.
  - Serves `public/` static assets and mounts `storage/logo` read-only at `/assets/logo`.
  - Serves the unprotected information page at `GET /`, `GET /info`, and `GET /information`.
  - Initializes isolated MongoDB connection and Socket.IO (`initSocketServer`) with graceful `SIGINT`/`SIGTERM` shutdown.

### 3. Unprotected MSC Information Page & Modular Frontend Components
- Built `public/index.html` and `public/css/global.css` (dark-navy & electric-blue MSC brand theme matching `storage/logo/logo.jpg`).
- Implemented all 7 modular TypeScript UI components and page bootstrapper:
  - `public/components/header.ts` (responsive sticky navbar with MSC logo and portal links)
  - `public/components/projects_gallery.ts` (category-filterable project showcase)
  - `public/components/project_urls.ts` (repository, API, and portal links)
  - `public/components/team_pictures_gallery.ts` (leadership & engineering team cards)
  - `public/components/embed_map.ts` (office details + Google Maps embed)
  - `public/components/contact_form.ts` (validated form wired to `POST /api/public/contact`)
  - `public/components/footer.ts` (multi-column branded footer)
  - `public/ts/global.ts` (hydrates all components from `/api/info` with fallback and live `/health` status badge)

### 4. Verification
- `npm run build` (`build:server` + `build:client`) succeeded with 0 errors.
- Verified `dist/index.js` (`createApp()`), `getHealth`, `getCompanyInfo`, and compiled browser bundles in `public/js/`.

## Files Modified / Created
- Created `config/database.ts`, `tsconfig.client.json`, `controllers/public.controller.ts`, `routes/public.routes.ts`
- Updated `index.ts`, `tsconfig.json`, `package.json`, `.gitignore`, `.env.example`
- Populated `public/index.html`, `public/css/global.css`, `public/ts/global.ts`, and all 7 files in `public/components/`
- Created `PHR/008-unprotected-server-and-information-page.md`
