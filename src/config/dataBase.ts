import "dotenv/config";
import mongoose from "mongoose";
import { env } from "./config.js";

export async function dataBaseConnect(): Promise<void> {
  const maxAttempts = process.env.NODE_ENV === "production" ? 5 : 1;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      if (!env.mongodbUri) {
        throw new Error("MONGODB_URI is not defined");
      }
      await mongoose.connect(env.mongodbUri, {
        maxPoolSize: 10,
        minPoolSize: 2,
        serverSelectionTimeoutMS: 5000,
      });
      console.log("MongoDB connected!");
      return; // После успешного подключения повторные попытки больше не нужны.
    } catch (error) {
      console.error(error);
      if (attempt === maxAttempts) {
        throw new Error("Failed to connect to MongoDB", { cause: error });
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

export function isDBHealthy(): boolean {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}
export async function closeDB(): Promise<void> {
  await mongoose.disconnect();
}
