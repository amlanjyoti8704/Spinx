import { Response } from "express";
import { AuthRequest } from "../auth/auth.middleware.js";
import path from "path";
import {
  extractText,
  extractDeveloperProfile,
} from "./resume.service.js";
import { User } from "../../models/user.model.js";
import { generateProfileEmbeddings } from "../embedding/embedding.service.js";
import { upsertDeveloperVectors } from "../embedding/vector.service.js";

export async function uploadResume(req: AuthRequest, res: Response) {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Resume is required",
    });
  }

  try {
    const parsedText = await extractText(path.resolve(req.file.path));

    const developerProfile = await extractDeveloperProfile(parsedText);

    const skills = [
      ...developerProfile.skills.languages,
      ...developerProfile.skills.frameworks,
      ...developerProfile.skills.databases,
      ...developerProfile.skills.tools,
    ];

    const user = await User.findByIdAndUpdate(
      req.userId,
      {
        resumeUrl: req.file.path,
        parsedText,
        skills,
        developerProfile,
      },
      { returnDocument: "after", runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Generate and store profile embeddings
    try {
      const embeddings = await generateProfileEmbeddings(developerProfile);

      await upsertDeveloperVectors(
        String(user._id),
        embeddings
      );

      console.log("Developer embeddings stored in Qdrant");
    } catch (error) {
      console.error("Embedding generation/storage failed:", error);
    }

    return res.json({
      success: true,
      message: "Resume uploaded and developer profile extracted successfully",
      data: {
        fileName: req.file.filename,
        profile: user,
      },
    });
  } catch (error) {
    console.error("Resume processing failed:", error);

    return res.status(500).json({
      success: false,
      message: "Resume processing failed. Please try again.",
    });
  }
}
