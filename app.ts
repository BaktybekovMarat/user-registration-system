import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import { dataBaseConnect, isDBHealthy, closeDB } from "./src/config/dataBase.js";
import mongoose from "mongoose";
import type { Server } from "node:http";
import { pathToFileURL } from "node:url";
import express from "express";
import "dotenv/config";
import authRouter from "./src/routes/auth.js";
import adminRouter from "./src/routes/admin.js";
import profileRouter from "./src/routes/profile.js";
import todoRouter from "./src/routes/protectedTodos.js";
import { errorHandler, notFoundHandler } from "./src/middleware/errorHandler.js";
import { env } from "./src/config/config.js";
import { UserModel } from "./src/models/User.js";
const app = express();
const PORT = env.port || 3001;
app.use(helmet());
app.use(cors({ origin: "http://localhost:5173" }));
app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api/auth", authRouter);
app.use("/api/admin", adminRouter);
app.use("/api/profile", profileRouter);
app.use("/api/protected/todos", todoRouter)
app.get("/", (_req, res) => {
  res.status(200).json({
    name: "User resgister system",
    version: "1.0.0",
    links: {
      auth: "/api/auth",
      DBhealth: "/DBhealth",
    },
  });
});
app.get("/DBhealth", (_req, res) => {
  const isDBhealthy = isDBHealthy();
  if (!isDBhealthy) {
    res.status(503).json({
      success: false,
      error: "DATABASE_UNAVAILABLE",
      message: "Database is disconnected",
      status: "error",
      dataBase: "disconnected",
    });
    return;
  }
  res.status(200).json({ status: true, dataBase: "connected" });
});

let server: Server | undefined;
let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown === true) return;

  isShuttingDown = true;

  console.log(`${signal} received, shutting down...`);
  const currentServer = server;
  try {
    if (currentServer) {
      //если сервер есть
      await new Promise<void>((resolve, reject) => {
        currentServer.close((err) => {
          if (err) {
            reject(err); //если сервер завершиться с ошибка Reject
            return;
          }
          resolve(); //если успешно Resolve
        });
      });
    }
  } finally {
    //в любом случаем отключаемся от базы данных
    await closeDB();
  }
  process.exitCode = 0; //ОП сообщает об успешном завершении процесса
}

app.use(notFoundHandler);
app.use(errorHandler);

async function start(): Promise<void> {
  await dataBaseConnect();
  console.log("Database:", mongoose.connection.name);
  console.log("Collection:", UserModel.collection.name);
  await new Promise<void>((resolve, reject) => {
    server = app.listen(PORT, (err) => {
      if (err) {
        reject(err);
        return;
      }
      resolve();
    });
  });

  console.log(`Server: http://localhost:${PORT}`);
}

// Только прямой запуск открывает HTTP-порт и регистрирует обработчики сигналов.
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  process.on("SIGINT", () => {
    void shutdown("SIGINT").catch((err: unknown) => {
      console.error("Shutdown failed:", err);
      process.exitCode = 1;
    });
  });
  process.on("SIGTERM", () => {
    void shutdown("SIGTERM").catch((err: unknown) => {
      console.error("Shutdown failed:", err);
      process.exitCode = 1;
    });
  });

  void start().catch(async (err: unknown) => {
    console.error("StartUp is failed:", err);
    process.exitCode = 1;

    try {
      await closeDB();
    } catch (dbErr) {
      console.error("Database cleanup failed:", dbErr);
    }
  });
}

export default app;
