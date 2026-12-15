import "dotenv/config";
import type { ServerOptions } from "socket.io";

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  if (!raw?.trim()) {
    return fallback;
  }
  const parsed = Number.parseInt(raw.trim(), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function resolveSocketCorsOrigin(): string | string[] | boolean {
  const raw =
    process.env.SOCKET_CORS_ORIGIN?.trim() || process.env.CORS_ORIGIN?.trim();

  if (!raw) {
    return process.env.NODE_ENV === "production"
      ? false
      : ["http://localhost:3000", "http://localhost:5173"];
  }

  if (raw === "*") {
    return "*";
  }

  const origins = raw
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

  return origins.length === 1 ? (origins[0] ?? false) : origins;
}

export const socketConfig = {
  path: process.env.SOCKET_PATH?.trim() || "/socket.io",
  requireAuth: process.env.SOCKET_REQUIRE_AUTH?.trim().toLowerCase() !== "false",
  pingInterval: parsePositiveInt(process.env.SOCKET_PING_INTERVAL, 25_000),
  pingTimeout: parsePositiveInt(process.env.SOCKET_PING_TIMEOUT, 20_000),
  maxHttpBufferSize: parsePositiveInt(process.env.SOCKET_MAX_BUFFER_BYTES, 1_000_000),
  getServerOptions(): Partial<ServerOptions> {
    return {
      path: this.path,
      pingInterval: this.pingInterval,
      pingTimeout: this.pingTimeout,
      maxHttpBufferSize: this.maxHttpBufferSize,
      cors: {
        origin: resolveSocketCorsOrigin(),
        methods: ["GET", "POST"],
        credentials: true,
      },
    };
  },
} as const;
