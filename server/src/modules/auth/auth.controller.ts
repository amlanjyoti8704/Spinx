import { Request, Response } from "express";
import { AuthRequest } from "./auth.middleware.js";
import * as authService from "./auth.service.js";
import { setAuthCookie, clearAuthCookie } from "../../utils/cookies.js";
import { successResponse } from "../../utils/apiResponse.js";
import { generateSocketToken } from "../../utils/jwt.js";

export const signupHandler = async (req: Request, res: Response) => {
  const result = await authService.signup(req.body);

  setAuthCookie(res, result.token);

  res.status(201).json({
    success: true,
    data: result.user,
  });
};

export const loginHandler = async (req: Request, res: Response) => {
  const result = await authService.login(req.body);

  setAuthCookie(res, result.token);

  res.json({
    success: true,
    data: result.user,
  });
};

export const logoutHandler = (req: Request, res: Response) => {
  clearAuthCookie(res);

  res.json({
    success: true,
  });
};

export const meHandler = async (req: AuthRequest, res: Response) => {
  const user = await authService.getMe(req.userId!);

  res.json({
    success: true,
    data: user,
  });
};

export async function getMyProfile(req: AuthRequest, res: Response) {
  const profile = await authService.getMyProfile(req.userId!);

  return successResponse(res, "Profile fetched successfully", profile);
}

export async function updateMyProfile(req: AuthRequest, res: Response) {
  const profile = await authService.updateMyProfile(req.userId!, req.body);

  return successResponse(res, "Profile updated successfully", profile);
}

export async function getSkillsOverview(req: AuthRequest, res: Response) {
  const overview = await authService.getSkillsOverview(req.userId!);

  return successResponse(
    res,
    "Skills overview fetched successfully",
    overview
  );
}

export const socketTokenHandler = (req: AuthRequest, res: Response) => {
  const token = generateSocketToken(req.userId!);

  return res.json({
    success: true,
    data: { token },
  });
};

export async function getPublicProfile(
  req: AuthRequest,
  res: Response
) {
  const profile = await authService.getPublicProfile(req.params.userId as string);

  return successResponse(
    res,
    "Developer profile fetched successfully",
    profile
  );
}