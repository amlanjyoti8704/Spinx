import { Response } from "express";
import { AuthRequest } from "../auth/auth.middleware.js";
import { getMatches } from "./match.service.js";

export async function getMatchesHandler(req: AuthRequest, res: Response) {
  const matches = await getMatches(req.userId!);

  return res.json({
    success: true,
    data: matches,
  });
}