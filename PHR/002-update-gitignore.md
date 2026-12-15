# PHR-002: Update .gitignore

- **Date:** 2026-12-16
- **Stage:** Repository Configuration
- **Status:** Completed

## User Prompt
- *"update .gitignore"*

## Summary of Changes
- Expanded `.gitignore` from the initial 2-line file (`node_modules`, `.env`) to cover:
  - Dependencies (`node_modules/`)
  - Environment files (`.env`, `.env.*`, allowing `!.env.example`)
  - TypeScript & build outputs (`dist/`, `build/`, `*.tsbuildinfo`)
  - Vercel local metadata (`.vercel/`)
  - Logs (`logs/`, `*.log`, npm/yarn/pnpm debug logs)
  - Coverage & caches (`coverage/`, `.cache/`, `.tmp/`)
  - OS & IDE metadata (`.DS_Store`, `Thumbs.db`, `Desktop.ini`, `.vscode/`, `.idea/`, swap files)
  - Local agent runtime directory (`.github/modernize/.runtime/`)

## Files Modified / Created
- Updated `.gitignore`
- Created `PHR/002-update-gitignore.md`
