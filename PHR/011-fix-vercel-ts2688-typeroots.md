# PHR-011: Fix Vercel TypeScript 7 `TS2688` (`Cannot find type definition file for 'node'`)

- **Date:** 2026-12-16
- **Stage:** Deployment Troubleshooting
- **Status:** Completed

## Trigger
- Vercel build failed with:
  `error TS2688: Cannot find type definition file for 'node'. The file is in the program because: Entry point of type library 'node' specified in compilerOptions`

## Root Cause
- During Vercel builds, Vercel's backend builder generates a temporary `tsconfig.json` inside the OS temp directory that `extends` the project's `tsconfig.json`.
- Under TypeScript 7 (`typescript@7.0.2`), when `typeRoots` is omitted, `"types": ["node"]` is resolved relative to the temp directory instead of the project root's `node_modules/@types`, causing `TS2688`.
- Reproduced locally by extending `tsconfig.json` from `os.tmpdir()` and running `tsc --noEmit`.

## Fix Applied
- Added `"typeRoots": ["./node_modules/@types"]` to `tsconfig.json` so TypeScript resolves type definitions relative to the project's `tsconfig.json` regardless of where an extending temp config is located.

## Verification
- Re-ran the `os.tmpdir()` extending `tsconfig.json` reproduction: exited with code 0 (0 errors).
- Re-ran `npm run build` (`build:server`, `build:client`, `build:assets`): exited with code 0.

## Files Modified / Created
- Updated `tsconfig.json`
- Created `PHR/011-fix-vercel-ts2688-typeroots.md`
