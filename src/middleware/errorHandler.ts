import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";

const ValidationError = mongoose.Error.ValidationError;
const CastError = mongoose.Error.CastError;

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (res.headersSent) {
    return _next(error);
  }
  if (
    error instanceof SyntaxError &&
    "type" in error &&
    error.type === "entity.parse.failed"
  ) {
    console.error({ name: error.name, type: error.type });
    res.status(400).json({
      success: false,
      error: "INVALID_JSON",
      message: "Invalid JSON body",
    });
    return;
  }

  if (error instanceof ValidationError) {
    const details = Object.values(error.errors).map((item) => {
      const rawValue: unknown = item.value;

      return {
        field: item.path,
        message: item.path === "password" ? "Invalid password" : item.message,
        value: item.path === "password" ? null : (rawValue ?? null),
      };
    });

    console.error({ name: error.name, details });

    res.status(400).json({
      success: false,
      error: "VALIDATION_ERROR",
      message: "Validation failed",
      details,
    });

    return;
  }

  console.error(error);

  if (error instanceof CastError) {
    res.status(400).json({
      success: false,
      error: "INVALID_FIELD_VALUE",
      message: "Invalid field value",
      details: [
        {
          field: error.path,
          message: "Invalid value format",
        },
      ],
    });
    return;
  }

  let statusCode = 500;

  if (
    typeof error === "object" &&
    error !== null &&
    "statusCode" in error &&
    typeof error.statusCode === "number" &&
    error.statusCode >= 400 &&
    error.statusCode <= 599
  ) {
    statusCode = error.statusCode;
  }

  let message = "Internal Server Error";

  if (
    statusCode < 500 &&
    error !== null &&
    typeof error === "object" &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    message = error.message;
  }
  res.status(statusCode).json({
    success: false,
    error: statusCode >= 500 ? "INTERNAL_SERVER_ERROR" : "REQUEST_ERROR",
    message,
    ...(process.env.NODE_ENV === "development" &&
      error instanceof Error && {
        stack: error.stack,
      }),
  });
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({
    success: false,
    error: "NOT_FOUND",
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}
