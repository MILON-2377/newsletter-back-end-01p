import { Request, Response, NextFunction } from "express";
import Logger from "../logger/winston.logger";

const asyncHandler = (
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
  return (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(fn(req, res, next)).catch((error) => {
      Logger.error("Async handler caugth error", {
        reqId: (req as any).id,
        method: req.method,
        url: req.originalUrl,
        errorMessage: error.message,
        stack: error.stack,
      });
      next(error);
    });
};


export default asyncHandler;
