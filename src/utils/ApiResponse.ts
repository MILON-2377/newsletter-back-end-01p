// src/responses/api-response.ts

import {
  CustomError,
  InternalServerError,
} from "./ApiError"

// ──────────────────────────────────────────────────────────────────────
// Types (no name clash with the class)
// ──────────────────────────────────────────────────────────────────────
export type ApiSuccessResponse<T = unknown> = {
  success: true;
  data: T;
  message?: string;
  meta?: {
    timestamp: string;
    requestId?: string;
    pagination?: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
};

export type ApiErrorResponse = {
  success: false;
  error: {
    name: string;
    message: string;
    statusCode: number;
    timestamp: string;
    data?: unknown;
    cause?: unknown; // only in development
  };
};

export type ApiResponse<T = unknown> =
  | ApiSuccessResponse<T>
  | ApiErrorResponse;

// ──────────────────────────────────────────────────────────────────────
// Builder class (static only)
// ──────────────────────────────────────────────────────────────────────
export class ApiResponseBuilder {
  private constructor() {
    /* static only */
  }

  static ok<T>(
    data: T,
    options?: {
      message?: string;
      pagination?: { page: number; limit: number; total: number };
      requestId?: string;
    }
  ): ApiSuccessResponse<T> {
    const meta: NonNullable<ApiSuccessResponse<T>["meta"]> = {
      timestamp: new Date().toISOString(),
    };

    if (options?.requestId) meta.requestId = options.requestId;

    if (options?.pagination) {
      const { page, limit, total } = options.pagination;
      meta.pagination = {
        page,
        limit,
        total,
        totalPages: limit > 0 ? Math.ceil(total / limit) : 0,
      };
    }

    return {
      success: true,
      data,
      ...(options?.message && { message: options.message }),
      ...(Object.keys(meta).length > 1 ? { meta } : {}),
    };
  }

  static fail(error: CustomError): ApiErrorResponse {
    const isProd = process.env.NODE_ENV === "production";
    const isServerError = error.statusCode >= 500;

    // Hide everything for unexpected 5xx in production
    if (isProd && isServerError && error instanceof InternalServerError) {
      return {
        success: false,
        error: {
          name: "InternalServerError",
          message: "Something went wrong. Please try again later.",
          statusCode: 500,
          timestamp: error.timestamp,
        },
      };
    }

    const resp: ApiErrorResponse = {
      success: false,
      error: {
        name: error.name,
        message: error.message,
        statusCode: error.statusCode,
        timestamp: error.timestamp,
      },
    };

    if (error.data !== undefined) {
      resp.error.data = error.data;
    }

    // Show cause only in dev
    if (!isProd && (error as any).cause) {
      resp.error.cause = (error as any).cause;
    }

    return resp;
  }
}