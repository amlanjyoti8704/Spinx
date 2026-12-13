
import { Response } from "express";
import { env } from "../config/env.js";

export function setAuthCookie(res: Response, token: string) {
  // console.log("Setting auth cookie...");

  res.cookie("token", token, {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 1000 * 60 * 60 * 24 * 7,
  });

  // console.log("Set-Cookie header:", res.getHeader("Set-Cookie"));
}

export function clearAuthCookie(res: Response) {
  res.clearCookie("token", {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.NODE_ENV === "production" ? "none" : "lax",
  });
}
