import chalk from "chalk";
import "dotenv/config";
import mongoose from "mongoose";

export interface DatabaseConnectionResult {
  connected: boolean;
  dbName: string;
  reason?: string;
}

function resolveMongoDbName(): string {
  const configured = process.env.MONGO_DB_NAME?.trim();
  // Always use a dedicated MSC database name so this project never collides
  // with another project sharing the same MongoDB Atlas cluster.
  return configured || "msc_app";
}

function resolveMongoUri(): string | null {
  const explicitUri = process.env.MONGODB_URI?.trim();
  if (explicitUri) {
    return explicitUri;
  }

  const username =
    process.env.MONGO_USERNAME?.trim() || process.env.username?.trim();
  const password =
    process.env.MONGO_PASSWORD?.trim() || process.env.userpass?.trim();

  if (!username || !password) {
    return null;
  }

  const encodedUser = encodeURIComponent(username);
  const encodedPass = encodeURIComponent(password);
  const hosts =
    process.env.MONGO_HOSTS?.trim() ||
    "ac-nlxrvfb-shard-00-00.hu2spvx.mongodb.net:27017,ac-nlxrvfb-shard-00-01.hu2spvx.mongodb.net:27017,ac-nlxrvfb-shard-00-02.hu2spvx.mongodb.net:27017";
  const replicaSet = process.env.MONGO_REPLICA_SET?.trim() || "atlas-cyh3oj-shard-0";

  return `mongodb://${encodedUser}:${encodedPass}@${hosts}/?ssl=true&replicaSet=${encodeURIComponent(replicaSet)}&authSource=admin`;
}

export function getDatabaseStatus(): "connected" | "connecting" | "disconnecting" | "disconnected" {
  switch (mongoose.connection.readyState) {
    case 1:
      return "connected";
    case 2:
      return "connecting";
    case 3:
      return "disconnecting";
    default:
      return "disconnected";
  }
}

export async function connectDatabase(): Promise<DatabaseConnectionResult> {
  const dbName = resolveMongoDbName();

  if (dbName.toLowerCase() === "test") {
    throw new Error(
      "Refusing to connect to the default 'test' database on a shared MongoDB cluster. Set MONGO_DB_NAME to a dedicated MSC database name."
    );
  }

  const uri = resolveMongoUri();
  if (!uri) {
    const reason =
      "MongoDB credentials not configured (set MONGODB_URI or MONGO_USERNAME/MONGO_PASSWORD).";
    console.warn(chalk.yellow(`[Database] ${reason} Server will run without DB.`));
    return { connected: false, dbName, reason };
  }

  try {
    await mongoose.connect(uri, {
      dbName,
      serverSelectionTimeoutMS: 5_000,
    });
    console.log(
      chalk.green(`[Database] Connected to MongoDB (isolated dbName: "${dbName}")`)
    );
    return { connected: true, dbName };
  } catch (err) {
    const reason = err instanceof Error ? err.message : "Unknown MongoDB connection error";
    console.error(chalk.red(`[Database] Connection failed: ${reason}`));
    return { connected: false, dbName, reason };
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
