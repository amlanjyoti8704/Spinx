import { User } from "../../models/user.model.js";
import { calculateMatchScore } from "../../utils/calculateMatchScore.js";

export async function getMatches(userId: string) {
  const current = await User.findById(userId).select("skills");

  if (!current || current.skills.length === 0) return [];

  const users = await User.find({
    _id: { $ne: userId },
    skills: { $exists: true, $ne: [] },
  }).select("name email avatar skills headline bio");

  const matches = users
    .map((user) => {
      const result = calculateMatchScore(current.skills, user.skills);

      return {
        user,
        score: result.score,
        commonSkills: result.commonSkills,
      };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score);

  return matches;
}