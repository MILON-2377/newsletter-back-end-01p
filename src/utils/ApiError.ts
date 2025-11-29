// src/errors/CustomError.ts

export class CustomError extends Error {
  public readonly statusCode: number;
  public readonly data?: unknown;
  public readonly timestamp: string = new Date().toISOString();
  public readonly isOperational: boolean = true;

  constructor(
    message: string,
    statusCode: number,
    data?: unknown,
    cause?: unknown
  ) {
    // This is the ONLY way that works in ALL TypeScript + Node versions
    super(message);

    // Manually set cause if provided (works even in older Node/TS)
    if (cause !== undefined) {
      (this as any).cause = cause;
    }

    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.data = data;

    // Fix prototype chain — required in TypeScript
    Object.setPrototypeOf(this, CustomError.prototype);

    // Best stack trace possible
    Error.captureStackTrace?.(this, this.constructor);
  }
}

// ──────────────────────────────────────
// 4xx — Client Errors (safe to expose)
// ──────────────────────────────────────
export class BadRequestError extends CustomError {
  constructor(message = "Bad Request", data?: unknown) {
    super(message, 400, data);
  }
}

export class UnauthorizedError extends CustomError {
  constructor(message = "Unauthorized", data?: unknown) {
    super(message, 401, data);
  }
}

export class ForbiddenError extends CustomError {
  constructor(message = "Forbidden", data?: unknown) {
    super(message, 403, data);
  }
}

export class NotFoundError extends CustomError {
  constructor(message = "Not Found", data?: unknown) {
    super(message, 404, data);
  }
}

export class ConflictError extends CustomError {
  constructor(message = "Conflict", data?: unknown) {
    super(message, 409, data);
  }
}

export class UnprocessableEntityError extends CustomError {
  constructor(message = "Unprocessable Entity", data?: unknown) {
    super(message, 422, data);
  }
}

export class TooManyRequestsError extends CustomError {
  constructor(message = "Too Many Requests", data?: unknown) {
    super(message, 429, data);
  }
}

// ──────────────────────────────────────
// 5xx — Server Errors
// ──────────────────────────────────────
export class InternalServerError extends CustomError {
  public override readonly isOperational = false;

  constructor(message = "Internal Server Error", cause?: unknown) {
    super(message, 500, undefined, cause);
  }
}

export class NotImplementedError extends CustomError {
  constructor(message = "Not Implemented") {
    super(message, 501);
  }
}

export class ServiceUnavailableError extends CustomError {
  constructor(message = "Service Unavailable", data?: unknown) {
    super(message, 503, data);
  }
}