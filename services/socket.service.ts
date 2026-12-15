import { randomUUID } from "node:crypto";
import type { Server as HttpServer } from "node:http";
import chalk from "chalk";
import { Server } from "socket.io";
import type { ExtendedError, ServerOptions, Socket } from "socket.io";
import { socketConfig } from "../config/socket.config.js";
import { socketAuthMiddleware } from "../middlewares/auth.middleware.js";
import {
  extractTokenFromSocket,
  toAuthenticatedUser,
  verifyAccessToken,
} from "./jwt.service.js";
import type { AuthenticatedUser, UserRole } from "./jwt.service.js";

export type NotificationType = "info" | "success" | "warning" | "error";

export interface NotificationPayload {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  createdAt: string;
  meta?: Record<string, unknown>;
}

export interface PresencePayload {
  userId: string;
  status: "online" | "offline";
  onlineCount: number;
}

export interface RoomMessagePayload {
  room: string;
  senderId: string;
  senderEmail: string;
  content: string;
  sentAt: string;
}

export interface SocketErrorPayload {
  code: string;
  message: string;
}

export interface ServerToClientEvents {
  notification: (payload: NotificationPayload) => void;
  "presence:update": (payload: PresencePayload) => void;
  "room:joined": (payload: { room: string }) => void;
  "room:left": (payload: { room: string }) => void;
  "message:receive": (payload: RoomMessagePayload) => void;
  "system:error": (payload: SocketErrorPayload) => void;
}

export interface ClientToServerEvents {
  "room:join": (
    room: string,
    ack?: (res: { ok: boolean; error?: string }) => void
  ) => void;
  "room:leave": (room: string, ack?: (res: { ok: boolean }) => void) => void;
  "message:send": (
    payload: { room: string; content: string },
    ack?: (res: { ok: boolean; error?: string }) => void
  ) => void;
  "ping:check": (ack?: (res: { ok: boolean; timestamp: string }) => void) => void;
}

export interface InterServerEvents {
  ping: () => void;
}

export interface SocketData {
  user?: AuthenticatedUser;
  connectedAt: string;
}

export type MscSocketServer = Server<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

export type MscSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

export interface InitSocketOptions {
  requireAuth?: boolean;
  serverOptions?: Partial<ServerOptions>;
  silent?: boolean;
}

const RESERVED_ROOM_PREFIXES = ["user:", "role:"];
const VALID_ROOM_PATTERN = /^[a-zA-Z0-9:_-]{1,64}$/;
const MAX_MESSAGE_LENGTH = 4000;

let ioInstance: MscSocketServer | null = null;
const onlineUsers = new Map<string, Set<string>>();

export function userRoom(userId: string): string {
  return `user:${userId}`;
}

export function roleRoom(role: UserRole): string {
  return `role:${role}`;
}

function isReservedRoom(room: string): boolean {
  return RESERVED_ROOM_PREFIXES.some((prefix) => room.startsWith(prefix));
}

function optionalSocketAuthMiddleware(
  socket: Socket,
  next: (err?: ExtendedError) => void
): void {
  const token = extractTokenFromSocket(socket);
  if (token) {
    try {
      const payload = verifyAccessToken(token);
      socket.data.user = toAuthenticatedUser(payload);
    } catch {
      // Optional mode allows unauthenticated connections while ignoring invalid tokens.
    }
  }
  next();
}

function registerOnlineSocket(userId: string, socketId: string): boolean {
  const existing = onlineUsers.get(userId);
  if (existing) {
    existing.add(socketId);
    return false;
  }
  onlineUsers.set(userId, new Set([socketId]));
  return true;
}

function unregisterOnlineSocket(userId: string, socketId: string): boolean {
  const existing = onlineUsers.get(userId);
  if (!existing) {
    return false;
  }
  existing.delete(socketId);
  if (existing.size === 0) {
    onlineUsers.delete(userId);
    return true;
  }
  return false;
}

function attachSocketHandlers(io: MscSocketServer, silent: boolean): void {
  io.on("connection", (socket: MscSocket) => {
    socket.data.connectedAt = new Date().toISOString();
    const user = socket.data.user;

    if (user) {
      void socket.join(userRoom(user.id));
      void socket.join(roleRoom(user.role));

      const becameOnline = registerOnlineSocket(user.id, socket.id);
      if (becameOnline) {
        io.emit("presence:update", {
          userId: user.id,
          status: "online",
          onlineCount: onlineUsers.size,
        });
      }

      if (!silent) {
        console.log(
          chalk.cyan(`[Socket.IO] Connected: ${user.email} (${socket.id})`)
        );
      }
    } else if (!silent) {
      console.log(chalk.cyan(`[Socket.IO] Guest connected (${socket.id})`));
    }

    socket.on("ping:check", (ack) => {
      ack?.({ ok: true, timestamp: new Date().toISOString() });
    });

    socket.on("room:join", (rawRoom, ack) => {
      const room = typeof rawRoom === "string" ? rawRoom.trim() : "";
      if (!VALID_ROOM_PATTERN.test(room)) {
        const error = "Invalid room name.";
        socket.emit("system:error", { code: "INVALID_ROOM", message: error });
        ack?.({ ok: false, error });
        return;
      }

      if (isReservedRoom(room)) {
        const error = "Cannot manually join a reserved room.";
        socket.emit("system:error", { code: "FORBIDDEN_ROOM", message: error });
        ack?.({ ok: false, error });
        return;
      }

      void socket.join(room);
      socket.emit("room:joined", { room });
      ack?.({ ok: true });
    });

    socket.on("room:leave", (rawRoom, ack) => {
      const room = typeof rawRoom === "string" ? rawRoom.trim() : "";
      if (room && !isReservedRoom(room)) {
        void socket.leave(room);
        socket.emit("room:left", { room });
      }
      ack?.({ ok: true });
    });

    socket.on("message:send", (payload, ack) => {
      const currentUser = socket.data.user;
      if (!currentUser) {
        const error = "Authentication required to send messages.";
        socket.emit("system:error", { code: "UNAUTHORIZED", message: error });
        ack?.({ ok: false, error });
        return;
      }

      const room = typeof payload?.room === "string" ? payload.room.trim() : "";
      const content =
        typeof payload?.content === "string" ? payload.content.trim() : "";

      if (!room || !socket.rooms.has(room) || isReservedRoom(room)) {
        const error = "Join a valid room before sending messages.";
        socket.emit("system:error", { code: "INVALID_ROOM", message: error });
        ack?.({ ok: false, error });
        return;
      }

      if (!content || content.length > MAX_MESSAGE_LENGTH) {
        const error = `Message must be between 1 and ${MAX_MESSAGE_LENGTH} characters.`;
        socket.emit("system:error", { code: "INVALID_MESSAGE", message: error });
        ack?.({ ok: false, error });
        return;
      }

      io.to(room).emit("message:receive", {
        room,
        senderId: currentUser.id,
        senderEmail: currentUser.email,
        content,
        sentAt: new Date().toISOString(),
      });
      ack?.({ ok: true });
    });

    socket.on("disconnect", (reason) => {
      if (user) {
        const becameOffline = unregisterOnlineSocket(user.id, socket.id);
        if (becameOffline) {
          io.emit("presence:update", {
            userId: user.id,
            status: "offline",
            onlineCount: onlineUsers.size,
          });
        }
        if (!silent) {
          console.log(
            chalk.yellow(
              `[Socket.IO] Disconnected: ${user.email} (${socket.id}) — ${reason}`
            )
          );
        }
      } else if (!silent) {
        console.log(
          chalk.yellow(`[Socket.IO] Guest disconnected (${socket.id}) — ${reason}`)
        );
      }
    });
  });
}

export function initSocketServer(
  httpServer: HttpServer,
  options: InitSocketOptions = {}
): MscSocketServer {
  if (ioInstance) {
    return ioInstance;
  }

  const mergedOptions: Partial<ServerOptions> = {
    ...socketConfig.getServerOptions(),
    ...options.serverOptions,
  };

  const io: MscSocketServer = new Server(httpServer, mergedOptions);
  const requireAuth = options.requireAuth ?? socketConfig.requireAuth;

  io.use(requireAuth ? socketAuthMiddleware : optionalSocketAuthMiddleware);
  attachSocketHandlers(io, options.silent ?? false);

  ioInstance = io;
  return io;
}

export function isSocketServerInitialized(): boolean {
  return ioInstance !== null;
}

export function getSocketServer(): MscSocketServer {
  if (!ioInstance) {
    throw new Error(
      "Socket.IO server has not been initialized. Call initSocketServer(httpServer) during startup."
    );
  }
  return ioInstance;
}

export async function closeSocketServer(): Promise<void> {
  if (!ioInstance) {
    return;
  }
  const serverToClose = ioInstance;
  ioInstance = null;
  onlineUsers.clear();
  await new Promise<void>((resolve, reject) => {
    serverToClose.close((err) => {
      if (err && (err as NodeJS.ErrnoException).code !== "ERR_SERVER_NOT_RUNNING") {
        reject(err);
        return;
      }
      resolve();
    });
  });
}

export function emitToUser<E extends keyof ServerToClientEvents>(
  userId: string,
  event: E,
  ...args: Parameters<ServerToClientEvents[E]>
): void {
  getSocketServer().to(userRoom(userId)).emit(event, ...args);
}

export function emitToRole<E extends keyof ServerToClientEvents>(
  role: UserRole,
  event: E,
  ...args: Parameters<ServerToClientEvents[E]>
): void {
  getSocketServer().to(roleRoom(role)).emit(event, ...args);
}

export function emitToRoom<E extends keyof ServerToClientEvents>(
  room: string,
  event: E,
  ...args: Parameters<ServerToClientEvents[E]>
): void {
  getSocketServer().to(room).emit(event, ...args);
}

export function broadcastEvent<E extends keyof ServerToClientEvents>(
  event: E,
  ...args: Parameters<ServerToClientEvents[E]>
): void {
  getSocketServer().emit(event, ...args);
}

export function sendUserNotification(
  userId: string,
  input: {
    title: string;
    message: string;
    type?: NotificationType;
    meta?: Record<string, unknown>;
  }
): NotificationPayload {
  const payload: NotificationPayload = {
    id: randomUUID(),
    title: input.title,
    message: input.message,
    type: input.type ?? "info",
    createdAt: new Date().toISOString(),
    ...(input.meta !== undefined ? { meta: input.meta } : {}),
  };
  emitToUser(userId, "notification", payload);
  return payload;
}

export function isUserOnline(userId: string): boolean {
  const sockets = onlineUsers.get(userId);
  return Boolean(sockets && sockets.size > 0);
}

export function getOnlineUserIds(): string[] {
  return Array.from(onlineUsers.keys());
}

export function getOnlineCount(): number {
  return onlineUsers.size;
}

export function disconnectUser(userId: string): void {
  if (!ioInstance) {
    return;
  }
  ioInstance.in(userRoom(userId)).disconnectSockets(true);
  onlineUsers.delete(userId);
}
