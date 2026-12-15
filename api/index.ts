import type { IncomingMessage, ServerResponse } from "node:http";
import { connectDatabase } from "../config/database.js";
import app from "../index.js";

let dbConnectPromise: Promise<unknown> | null = null;

function ensureDatabaseConnected(): Promise<unknown> {
  if (!dbConnectPromise) {
    dbConnectPromise = connectDatabase().catch((err) => {
      dbConnectPromise = null;
      throw err;
    });
  }
  return dbConnectPromise;
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  await ensureDatabaseConnected();
  app(req, res);
}
