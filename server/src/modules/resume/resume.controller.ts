import { Response } from "express";
import { AuthRequest } from "../auth/auth.middleware.js";
import {
  extractText,
  extractDeveloperProfile,
} from "./resume.service.js";
import { User } from "../../models/user.model.js";
import {
  uploadResumeToCloudinary,
  deleteResumeFromCloudinary,
} from "../../config/cloudinary.js";
import { generateProfileEmbeddings } from "../embedding/embedding.service.js";
import { upsertDeveloperVectors } from "../embedding/vector.service.js";

export async function uploadResume(req: AuthRequest, res: Response) {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Resume is required",
    });
  }

  let uploadedResume: {
    publicId: string;
    secureUrl: string;
  } | null = null;

  try {
    const existingUser = await User.findById(req.userId).select(
      "resumePublicId"
    );

    if (!existingUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const oldResumePublicId = existingUser.resumePublicId;

    // Extract text and generate structured profile
    const parsedText = await extractText(req.file.buffer);
    const developerProfile = await extractDeveloperProfile(parsedText);

    const skills = [
      ...developerProfile.skills.languages,
      ...developerProfile.skills.frameworks,
      ...developerProfile.skills.databases,
      ...developerProfile.skills.tools,
    ];

    // Upload the PDF to Cloudinary
    uploadedResume = await uploadResumeToCloudinary(
      req.file.buffer,
      String(req.userId)
    );

    // Save the new resume and extracted profile
    const user = await User.findByIdAndUpdate(
      req.userId,
      {
        resumeUrl: uploadedResume.secureUrl,
        resumePublicId: uploadedResume.publicId,
        resumeOriginalName: req.file.originalname,
        parsedText,
        skills,
        developerProfile,
      },
      { returnDocument: "after", runValidators: true }
    ).select("-password");

    if (!user) {
      throw new Error("User not found while saving resume");
    }

    // Delete the previous resume after successful database update
    if (
      oldResumePublicId &&
      oldResumePublicId !== uploadedResume.publicId
    ) {
      try {
        await deleteResumeFromCloudinary(oldResumePublicId);
      } catch (error) {
        console.error("Previous resume deletion failed:", error);
      }
    }

    // Generate and store profile embeddings
    try {
      const embeddings = await generateProfileEmbeddings(developerProfile);

      await upsertDeveloperVectors(String(user._id), embeddings);

      console.log("Developer embeddings stored in Qdrant");
    } catch (error) {
      console.error("Embedding generation/storage failed:", error);
    }

    return res.json({
      success: true,
      message: "Resume uploaded and developer profile extracted successfully",
      data: {
        fileName: req.file.originalname,
        profile: user,
      },
    });
  } catch (error) {
    console.error("Resume processing failed:", error);

    // Remove the newly uploaded file if processing/database update fails
    if (uploadedResume) {
      try {
        await deleteResumeFromCloudinary(uploadedResume.publicId);
      } catch (deleteError) {
        console.error("Failed to clean up uploaded resume:", deleteError);
      }
    }

    return res.status(500).json({
      success: false,
      message: "Resume processing failed. Please try again.",
    });
  }
}