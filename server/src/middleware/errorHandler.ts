import { NextFunction, Request, Response } from "express";
import { AppError } from "../errors/AppError.js";
import { env } from "../config/env.js";
import { MulterError } from "multer";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Resume must be 5 MB or smaller."
        : err.message;

    return res.status(400).json({
      success: false,
      message,
    });
  }

  if (err.message === "Only PDF resumes are allowed.") {
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }
  
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
    });
  }

  if (env.NODE_ENV !== "test") {
    console.error(err);
  }

  return res.status(500).json({
    success: false,
    message: "Internal Server Error",
  });
}
