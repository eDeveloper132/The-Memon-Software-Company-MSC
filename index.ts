import fs from "node:fs";
import { createServer } from "node:http";
import type { Server as HttpServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import chalk from "chalk";
import "dotenv/config";
import express from "express";
import type { Express, NextFunction, Request, Response } from "express";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { validateJwtConfig } from "./config/jwt.config.js";
import {
  applyErrorMiddlewares,
  applySecurityMiddlewares,
} from "./middlewares/security.middleware.js";
import publicRouter from "./routes/public.routes.js";
import { closeEmailTransporter } from "./services/email.service.js";
import { closeSocketServer, initSocketServer } from "./services/socket.service.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveProjectRoot(): string {
  const candidates = [
    process.cwd(),
    __dirname,
    path.resolve(__dirname, ".."),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(path.join(candidate, "public"))) {
      return candidate;
    }
  }
  return path.basename(__dirname) === "dist"
    ? path.resolve(__dirname, "..")
    : __dirname;
}

const PROJECT_ROOT = resolveProjectRoot();
const PUBLIC_DIR = path.join(PROJECT_ROOT, "public");
const LOGO_DIR = path.join(PROJECT_ROOT, "storage", "logo");
const INFO_PAGE_PATH = path.join(PUBLIC_DIR, "index.html");

let serverlessDbPromise: Promise<unknown> | null = null;

function ensureServerlessDatabase(): Promise<unknown> {
  if (!serverlessDbPromise) {
    serverlessDbPromise = connectDatabase().catch((err) => {
      serverlessDbPromise = null;
      throw err;
    });
  }
  return serverlessDbPromise;
}

export function createApp(): Express {
  const app = express();

  // 1. Centralized security baseline (Helmet, CORS, Cookies, Body Limits, Sanitization, API Rate Limit)
  applySecurityMiddlewares(app);

  // 2. Lazily initialize isolated MongoDB connection on Vercel serverless invocations
  if (process.env.VERCEL) {
    app.use((_req: Request, _res: Response, next: NextFunction): void => {
      ensureServerlessDatabase()
        .then(() => next())
        .catch(next);
    });
  }

  // 3. Prevent raw TypeScript source files inside public/ from being served directly
  app.use((req: Request, res: Response, next: NextFunction): void => {
    if (req.path.endsWith(".ts") || req.path.endsWith(".map")) {
      res.status(404).json({
        success: false,
        code: "NOT_FOUND",
        message: "Resource not found.",
      });
      return;
    }
    next();
  });

  // 3. Public static assets (unprotected)
  app.use("/assets/logo", express.static(LOGO_DIR, { maxAge: "7d" }));
  app.use(express.static(PUBLIC_DIR, { index: false }));

  // 4. Unprotected public API & health routes
  app.use(publicRouter);

  // 5. Unprotected Information Page routes
  app.get(["/", "/info", "/information"], (_req: Request, res: Response): void => {
    res.sendFile(INFO_PAGE_PATH);
  });

  // 6. Centralized 404 & global error handling
  applyErrorMiddlewares(app);

  return app;
}

export interface RunningServer {
  app: Express;
  httpServer: HttpServer;
  port: number;
}

export async function startServer(): Promise<RunningServer> {
  try {
    validateJwtConfig();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "JWT config warning";
    console.warn(chalk.yellow(`[Security] ${msg}`));
  }

  // Connects to isolated MSC database (never touches default 'test' DB on shared Atlas cluster)
  await connectDatabase();

  const app = createApp();
  const httpServer = createServer(app);

  // Initialize centralized Socket.IO server attached to HTTP server
  initSocketServer(httpServer);

  const rawPort = process.env.PORT?.trim();
  const port = rawPort ? Number.parseInt(rawPort, 10) || 3000 : 3000;

  await new Promise<void>((resolve) => {
    httpServer.listen(port, () => {
      console.log(
        chalk.green.bold(
          `[MSC Server] Running at http://localhost:${port} (Info page: / and /info)`
        )
      );
      resolve();
    });
  });

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    console.log(chalk.yellow(`\n[MSC Server] Received ${signal}, shutting down gracefully...`));
    try {
      await closeSocketServer();
      closeEmailTransporter();
      await disconnectDatabase();
      await new Promise<void>((resolve) => httpServer.close(() => resolve()));
      console.log(chalk.green("[MSC Server] Shutdown complete."));
      process.exit(0);
    } catch (err) {
      console.error(chalk.red("[MSC Server] Error during shutdown:"), err);
      process.exit(1);
    }
  };

  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));

  return { app, httpServer, port };
}

const isDirectEntry =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectEntry) {
  startServer().catch((err) => {
    console.error(chalk.red("[MSC Server] Fatal startup error:"), err);
    process.exit(1);
  });
}

export const app = createApp();

export default app;
