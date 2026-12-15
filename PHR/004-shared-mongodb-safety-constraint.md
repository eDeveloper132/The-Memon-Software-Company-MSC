# PHR-004: Shared MongoDB Cluster Data Safety Constraint

- **Date:** 2026-12-16
- **Stage:** Database Safety & Configuration
- **Status:** Active Constraint

## User Note
- *"Remember this mongodb is used in another project also so be alert about data."*

## Safety Rules Going Forward
1. **Strict Database Isolation:** MSC must always connect to its own dedicated database name (e.g., `msc` via `MONGO_DB_NAME` / `dbName` option) and never rely on MongoDB's default `test` database.
2. **No Destructive Operations:** Never run `dropDatabase()`, `dropCollection()`, `deleteMany({})`, or broad schema migrations/seeding scripts without explicit user confirmation and verification of the target database name.
3. **Never Log or Commit Credentials:** Keep `.env` untracked and never record live credentials or connection secrets in PHRs, logs, or source files.

## Immediate Risks Identified During Inspection
- `config/mongo_uri.ts` currently omits a database name in the connection string (`/?ssl=true...`), which causes Mongoose to default to the `test` database—creating a collision risk if the other project also uses `test`.
- `.env.example` uses `username` / `userpass` while `config/mongo_uri.ts` reads `MONGO_USERNAME` / `MONGO_PASSWORD`.
- `config/mongo_uri.ts` does not yet validate that `MONGO_USERNAME` and `MONGO_PASSWORD` are defined or URL-encode them (`encodeURIComponent`).
