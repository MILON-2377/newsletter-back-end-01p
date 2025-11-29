// src/middleware/health.middleware.ts

import { Request, Response } from "express";
import os from "os";

interface HealthStatus {
  status: "healthy" | "degraded" | "unhealthy";
  uptime: number;
  timestamp: string;
  service: string;
  version: string;
  environment: string;
  memory: {
    rss: string;
    heapTotal: string;
    heapUsed: string;
    external: string;
    usage: number; // %
  };
  cpu: {
    loadAvg: number[]; // 1, 5, 15 min
    usage: number; // %
  };
  checks?: Record<string, "pass" | "fail" | "warn">;
}

export class HealthController {
  private static startTime = Date.now();
  private static appVersion = process.env.npm_package_version || "1.0.0";
  private static serviceName = process.env.SERVICE_NAME || "api-service";

  // Simple /health (for load balancers)
  static liveness(_req: Request, res: Response) {
    res.status(200).send("OK");
  }

  // Detailed /healthz (for Kubernetes, monitoring)
  static readiness(req: Request, res: Response) {
    const uptime = process.uptime();
    const memory = process.memoryUsage();

    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMemPercent = ((totalMem - freeMem) / totalMem) * 100;

    const loadAvg = os.loadavg();
    const cpuCount = os.cpus().length;
    const cpuUsage = loadAvg[0] / cpuCount; // rough estimate

    const health: HealthStatus = {
      status: "healthy",
      uptime: Number(uptime.toFixed(2)),
      timestamp: new Date().toISOString(),
      service: HealthController.serviceName,
      version: HealthController.appVersion,
      environment: process.env.NODE_ENV || "development",
      memory: {
        rss: `${(memory.rss / 1024 / 1024).toFixed(2)} MB`,
        heapTotal: `${(memory.heapTotal / 1024 / 1024).toFixed(2)} MB`,
        heapUsed: `${(memory.heapUsed / 1024 / 1024).toFixed(2)} MB`,
        external: `${(memory.external / 1024 / 1024).toFixed(2)} MB`,
        usage: Number(usedMemPercent.toFixed(2)),
      },
      cpu: {
        loadAvg: loadAvg.map((v) => Number(v.toFixed(2))),
        usage: Number((cpuUsage * 100).toFixed(2)),
      },
    };

    // Optional: Add real checks (DB, Redis, external API)
    // Example:
    // if (!dbConnected) health.status = "degraded";

    const statusCode = health.status === "healthy" ? 200 : health.status === "degraded" ? 503 : 500;

    res.status(statusCode).json(health);
  }
}

// Register routes
import { Router } from "express";

export const healthRouter = Router();

healthRouter.get("/health", HealthController.liveness);        // → OK (for ALB/health checks)
healthRouter.get("/healthz", HealthController.readiness);     // → detailed JSON
healthRouter.get("/ready", HealthController.readiness);        // Kubernetes ready
healthRouter.get("/live", HealthController.liveness);          // Kubernetes live