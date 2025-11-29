// src/types/express.d.ts   ← create this file
import "express";

declare global {
  namespace Express {
    interface Request {
      id: string;
    }
  }
}