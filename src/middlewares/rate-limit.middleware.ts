// src/middleware/rate-limiter.middleware.ts

import rateLimit from "express-rate-limit";
import Logger from "../logger/winston.logger";
import type { Request, Response, NextFunction } from "express";
import { TooManyRequestsError } from "../utils/ApiError";

// Optional: different limits per route
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100,                 // 100 requests per IP
  standardHeaders: true,    // Return rate limit info in headers
  legacyHeaders: false,     // Disable X-RateLimit-* headers

  // Custom key generator (you can use user ID if authenticated)
  keyGenerator: (req: Request): string => {
    return req.ip || "unknown-ip";
  },

  // Custom handler — uses your CustomError + logs properly
  handler: (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || "unknown";
    const reqId = (req as any).id || "-";

    // Log the abuse
    Logger.warn("Rate limit exceeded", {
      reqId,
      ip,
      method: req.method,
      url: req.originalUrl,
      userAgent: req.get("User-Agent"),
    });

    // Throw your custom error so global handler picks it up
    next(new TooManyRequestsError("Too many requests, please try again later."));
  },
});

// Stricter for sensitive routes (login, register, etc.)
export const authLimiter = rateLimit({
  windowMs: 10 * 60 * 1000, // 10 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req: Request) => req.ip || "unknown-ip",
  handler: (req: Request, _res: Response, next: NextFunction) => {
    Logger.warn("Auth route rate limited", {
      reqId: (req as any).id,
      ip: req.ip,
      url: req.originalUrl,
    });
    next(new TooManyRequestsError("Too many login attempts. Try again later."));
  },
});