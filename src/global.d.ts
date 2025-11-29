// src/types/global.d.ts   ← ONLY THIS FILE
// Fix for Express Request.id
import "express";


declare global {
  var _proxyConfigured: boolean | undefined;
}


declare global {
  namespace Express {
    interface Request {
      id: string;
    }
  }
}

export {};