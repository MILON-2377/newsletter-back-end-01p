// src/server.ts

import "./config/proxy.config";
import "./config/firebase.config";
import app from "./app";
import MongoDB from "./config/mongodb.config";
import Logger from "./logger/winston.logger";
import "dotenv/config";

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "0.0.0.0";

const startServer = async () => {
  try {
    // 1. Connect to MongoDB first
    await MongoDB.connect();

    // 2. Start Express server
    const server = app.listen(PORT, HOST, () => {
      const serverUrl = `http://localhost:${PORT}`;

      Logger.info("Server is running", {
        url: serverUrl,
        host: HOST,
        port: PORT,
        environment: process.env.NODE_ENV || "development",
        version: process.env.npm_package_version || "1.0.0",
        pid: process.pid,
      });

      if (process.env.NODE_ENV !== "production") {
        const origins = process.env.CORS_ALLOWED_ORIGINS?.split(",").map(o => o.trim()) || ["http://localhost:5173"];
        Logger.info("CORS enabled", { allowedOrigins: origins });
      }
    });

    // ────────────────────── Graceful Shutdown ──────────────────────
    const gracefulShutdown = async (signal: string) => {
      Logger.warn(`Received ${signal}. Starting graceful shutdown...`);

      server.close(async (err) => {
        if (err) {
          Logger.error("Error during server close", { error: err });
          process.exit(1);
        }

        try {
          await MongoDB.disconnect();
          Logger.info("MongoDB disconnected successfully");
        } catch (dbErr: any) {
          Logger.error("Error disconnecting MongoDB", { error: dbErr.message });
        }

        Logger.info("Server shut down gracefully");
        process.exit(0);
      });

      // Force exit if connections don't close
      setTimeout(() => {
        Logger.error("Force shutdown after 10s timeout");
        process.exit(1);
      }, 10_000);
    };

    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));   // Docker/K8s
    process.on("SIGINT", () => gracefulShutdown("SIGINT"));     // Ctrl+C
    process.on("SIGUSR2", () => gracefulShutdown("SIGUSR2"));   // nodemon restart

    process.on("uncaughtException", (err: Error) => {
      Logger.error("UNCAUGHT EXCEPTION - shutting down", {
        error: err.message,
        stack: err.stack,
      });
      gracefulShutdown("uncaughtException");
    });

    process.on("unhandledRejection", (reason: any) => {
      Logger.error("UNHANDLED REJECTION - shutting down", {
        reason: reason?.message || String(reason),
        stack: reason?.stack,
      });
      gracefulShutdown("unhandledRejection");
    });

  } catch (error: any) {
    Logger.error("Failed to start server", {
      error: error.message,
      stack: error.stack,
    });
    process.exit(1);
  }
};

// Start the app
startServer();