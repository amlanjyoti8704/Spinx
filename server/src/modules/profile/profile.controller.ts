import { Response } from "express";

import { AuthRequest } from "../auth/auth.middleware.js";
import { successResponse } from "../../utils/apiResponse.js";
import { profileService } from "./profile.service.js";

export async function getMyProfile(req: AuthRequest, res: Response) {
  const profile = await profileService.getMyProfile(req.userId!);

  return successResponse(res, "Profile fetched successfully", profile);
}

export async function updateMyProfile(req: AuthRequest, res: Response) {
  const profile = await profileService.updateMyProfile(req.userId!, req.body);

  return successResponse(res, "Profile updated successfully", profile);
}