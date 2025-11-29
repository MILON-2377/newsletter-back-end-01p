// src/middleware/ErrorHandler.middleware.ts

import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { MulterError } from "multer";
import Logger from "../logger/winston.logger";
import { ApiResponseBuilder } from "../utils/ApiResponse";
import { CustomError, InternalServerError } from "../utils/ApiError";

type ExpressError = Error & { status?: number; code?: string };

export class ErrorHandler {
  private constructor() {}

  static handle(
    err: unknown,
    req: Request,
    res: Response,
    _next: NextFunction
  ): Response {
    const reqId = (req as any).id || "-";
    const ip = req.ip || req.socket.remoteAddress || "-";
    const userId = (req as any).user?._id || (req as any).user?.id;

    // ─────────────────────────────────────────────────────────────
    // 1. Normalize error → always work with CustomError
    // ─────────────────────────────────────────────────────────────
    let error: CustomError;

    if (err instanceof CustomError) {
      error = err;
    } else if (err instanceof ZodError) {
      error = new CustomError("Validation failed", 400, {
        errors: err.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
          code: i.code,
        })),
      });
    } else if (err instanceof MulterError) {
      const message =
        err.code === "LIMIT_FILE_SIZE"
          ? "File too large"
          : err.code === "LIMIT_FILE_COUNT"
          ? "Too many files"
          : "File upload error";
      error = new CustomError(message, 400, { field: err.field });
    } else if ((err as any)?.name === "ValidationError") {
      // Mongoose validation
      const errors = Object.values((err as any).errors).map((e: any) => ({
        path: e.path,
        message: e.message,
      }));
      error = new CustomError("Validation Error", 400, { errors });
    } else if ((err as any)?.name === "CastError") {
      error = new CustomError("Invalid ID format", 400);
    } else if ((err as any)?.name === "JsonWebTokenError") {
      error = new CustomError("Invalid token", 401);
    } else if ((err as any)?.name === "TokenExpiredError") {
      error = new CustomError("Token expired", 401);
    } else if ((err as any)?.code === 11000) {
      // Mongo duplicate key
      const field = Object.keys((err as any).keyValue)[0];
      error = new CustomError(`Duplicate field: ${field}`, 409);
    } else {
      // Unknown error → convert to InternalServerError
      const message = (err as Error)?.message || "Internal Server Error";
      error = new InternalServerError(message, err);
    }

    // ─────────────────────────────────────────────────────────────
    // 2. Log appropriately
    // ─────────────────────────────────────────────────────────────
    const logData = {
      reqId,
      method: req.method,
      url: req.originalUrl || req.url,
      ip,
      userId,
      statusCode: error.statusCode,
      errorName: error.name,
    } as const;

    if (error instanceof InternalServerError) {
      Logger.error("UNHANDLED EXCEPTION", {
        ...logData,
        stack: error.stack,
        cause: (error as any).cause,
      });
    } else {
      Logger.warn("Client error", logData);
    }

    // ─────────────────────────────────────────────────────────────
    // 3. Send clean response using ApiResponseBuilder
    // ─────────────────────────────────────────────────────────────
    return res.status(error.statusCode).json(ApiResponseBuilder.fail(error));
  }
}

// Export as middleware
export const errorHandler = (
  err: unknown,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  ErrorHandler.handle(err, req, res, next);
};
