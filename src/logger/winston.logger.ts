// src/logger/winston.logger.ts

import winston from "winston";
import DailyRotateFile from "winston-daily-rotate-file";

const customFormat = winston.format.combine(
  winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss.SSS" }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  process.env.NODE_ENV !== "production"
    ? winston.format.printf(({ timestamp, level, message, stack, ...meta }) => {
        const reqId = (meta as any).req?.id || meta.reqId || "";
        const prefix = reqId ? `[${reqId}]` : "";
        const msg = stack || message;
        const metaStr = Object.keys(meta).length && !meta.req ? JSON.stringify(meta, null, 2) : "";
        return `${timestamp} ${level.toUpperCase()} ${prefix} ${msg} ${metaStr}`.trim();
      })
    : winston.format.json()
);

const transports: winston.transport[] = [
  new winston.transports.Console(),

  ...(process.env.NODE_ENV === "production"
    ? [
        new DailyRotateFile({
          filename: "logs/application-%DATE%.log",
          datePattern: "YYYY-MM-DD",
          zippedArchive: true,
          maxSize: "20m",
          maxFiles: "14d",
          level: "info",
        }),
        new DailyRotateFile({
          filename: "logs/error-%DATE%.log",
          datePattern: "YYYY-MM-DD",
          zippedArchive: true,
          maxSize: "20m",
          maxFiles: "30d",
          level: "error",
        }),
      ]
    : []),
];

class Logger {
  private static instance: winston.Logger;

  private constructor() {}

  static getInstance(): winston.Logger {
    if (!Logger.instance) {
      Logger.instance = winston.createLogger({
        level: process.env.LOG_LEVEL || "info",
        format: customFormat,
        transports,
      });
    }
    return Logger.instance;
  }

  static info(msg: string, meta?: any) { this.getInstance().info(msg, meta); }
  static warn(msg: string, meta?: any) { this.getInstance().warn(msg, meta); }
  static error(msg: string, meta?: any) { this.getInstance().error(msg, meta); }
  static debug(msg: string, meta?: any) { this.getInstance().debug(msg, meta); }
}

export default Logger;