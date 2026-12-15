import { User } from "../../models/user.model.js";
import { AppError } from "../../errors/AppError.js";
import { SignupInput, LoginInput } from "./auth.validation.js";
import { hashPassword, comparePassword } from "../../utils/password.js";
import { generateToken } from "../../utils/jwt.js";
import { SKILL_ALIASES } from "../../lib/skillAliases.js";
import mongoose from "mongoose";

export async function signup(data: SignupInput) {
  const existing = await User.findOne({
    email: data.email,
  });

  if (existing) {
    throw new AppError("Email already exists", 409);
  }

  const password = await hashPassword(data.password);

  const user = await User.create({
    ...data,
    password,
  });

  const token = generateToken(user.id);

  const safeUser = user.toObject() as any;

  delete safeUser.password;

  return {
    user: safeUser,
    token,
  };
}

export async function login(data: LoginInput) {
  const user = await User.findOne({
    email: data.email,
  });

  if (!user) {
    throw new AppError("Invalid credentials", 401);
  }

  const valid = await comparePassword(
    data.password,
    user.password
  );

  if (!valid) {
    throw new AppError("Invalid credentials", 401);
  }

  const token = generateToken(user.id);

  const safeUser = user.toObject() as any;

  delete safeUser.password;

  return {
    user: safeUser,
    token,
  };
}

export async function getMe(userId: string) {
  const user = await User.findById(userId).select("-password");

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
}

export async function getMyProfile(userId: string) {
  return User.findById(userId).select(
    "headline bio resumeUrl skills"
  );
}

export async function updateMyProfile(
  userId: string,
  data: { headline?: string; bio?: string }
) {
  return User.findByIdAndUpdate(
    userId,
    { $set: data },
    { returnDocument: "after", runValidators: true }
  ).select("headline bio resumeUrl skills");
}

export async function getSkillsOverview(userId: string) {
  const users = await User.aggregate([
    {
      $project: {
        skills: {
          $setUnion: [
            { $ifNull: ["$skills", []] },
            { $ifNull: ["$developerProfile.skills.languages", []] },
            { $ifNull: ["$developerProfile.skills.frameworks", []] },
            { $ifNull: ["$developerProfile.skills.databases", []] },
            { $ifNull: ["$developerProfile.skills.tools", []] },
          ],
        },
      },
    },
  ]);

  const normalizeSkill = (skill: string) => {
    const trimmed = skill.trim();
    return SKILL_ALIASES[trimmed.toLowerCase()] ?? trimmed;
  };

  const skillCounts = new Map<string, number>();
  const commonCounts = new Map<string, number>();
  const currentSkills = new Set<string>();
  const displayNames = new Map<string, string>();

  for (const user of users) {
    const userSkills = new Set<string>(
      user.skills
        .filter((skill: unknown): skill is string =>
          typeof skill === "string"
        )
        .map(normalizeSkill)
        .filter(Boolean)
        .map((skill: string) => skill.toLowerCase())
    );

    const isCurrentUser = user._id.toString() === userId;

    if (isCurrentUser) {
      userSkills.forEach((skill) => currentSkills.add(skill));
    }

    userSkills.forEach((skill) => {
      skillCounts.set(skill, (skillCounts.get(skill) ?? 0) + 1);

      if (!displayNames.has(skill)) {
        displayNames.set(skill, normalizeSkill(
          user.skills.find(
            (s: string) => normalizeSkill(s).toLowerCase() === skill
          ) ?? skill
        ));
      }

      // if (!isCurrentUser && currentSkills.has(skill)) {
      //   commonCounts.set(skill, (commonCounts.get(skill) ?? 0) + 1);
      // }
    });
  }

  // Count common skills after identifying the current user's skills.
  for (const user of users) {
    if (user._id.toString() === userId) continue;

    const userSkills = new Set<string>(
      user.skills
        .filter((skill: unknown): skill is string =>
          typeof skill === "string"
        )
        .map(normalizeSkill)
        .filter(Boolean)
        .map((skill: string) => skill.toLowerCase())
    );

    userSkills.forEach((skill) => {
      if (currentSkills.has(skill)) {
        commonCounts.set(skill, (commonCounts.get(skill) ?? 0) + 1);
      }
    });
  }

  const popularSkills = [...skillCounts.entries()]
    .map(([skill, count]) => ({
      skill: displayNames.get(skill) ?? skill,
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const commonSkills = [...commonCounts.entries()]
    .map(([skill, count]) => ({
      skill: displayNames.get(skill) ?? skill,
      count,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  return { popularSkills, commonSkills };
}
export async function getPublicProfile(userId: string) {
  if (!mongoose.isValidObjectId(userId)) {
    throw new AppError("Invalid user ID", 400);
  }

  const user = await User.findById(userId).select(
    "name avatar headline bio skills developerProfile.skills"
  );

  if (!user) {
    throw new AppError("Developer not found", 404);
  }

  const profile = user.toObject();

  const structuredSkills = profile.developerProfile?.skills ?? {languages: [], frameworks: [], databases: [], tools: []};

  return {
    name: profile.name,
    avatar: profile.avatar,
    headline: profile.headline,
    bio: profile.bio,
    skills: {
      languages: structuredSkills?.languages ?? [],
      frameworks: structuredSkills?.frameworks ?? [],
      databases: structuredSkills?.databases ?? [],
      tools: structuredSkills?.tools ?? [],
      other: profile.skills ?? [],
    },
  };
}