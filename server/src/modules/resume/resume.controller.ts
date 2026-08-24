import { Response } from "express";
import { AuthRequest } from "../auth/auth.middleware.js";
import path from "path";
import { extractText } from "./resume.service.js";
import { User } from "../../models/user.model.js";
import { extractSkills } from "../../utils/extractSkills.js";

export async function uploadResume(req: AuthRequest, res: Response) {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Resume is required",
    });
  }

  const parsedText = await extractText(path.resolve(req.file.path));

  const skills = extractSkills(parsedText);

  const user = await User.findByIdAndUpdate(
    req.userId,
    {
      resumeUrl: req.file.path,
      parsedText,
      skills,
    },
    { returnDocument: "after" }
  ).select("-password");

  return res.json({
    success: true,
    message: "Resume uploaded and skills extracted successfully",
    data: {
      fileName: req.file.filename,
      profile: user,
    },
  });
}