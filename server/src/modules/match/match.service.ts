import { User } from "../../models/user.model.js";
import { calculateMatchScore } from "../../utils/calculateMatchScore.js";
import { findSimilarDevelopers } from "../embedding/vector.service.js";

const WEIGHTS = {
  skills: 0.40,
  projects: 0.35,
  experience: 0.25,
};

function normalizeSimilarity(score: number | undefined): number {
  if (score === undefined) return 0;

  // Keep cosine similarity within the 0–100 range.
  return Math.max(0, Math.min(1, score)) * 100;
}

export async function getMatches(userId: string) {
  const current = await User.findById(userId).select(
    "skills developerProfile"
  );

  if (!current) return [];

  const profile = current.developerProfile;

  const hasSkills = current.skills.length > 0;
  const hasProjects = (profile?.projects?.length ?? 0) > 0;
  const hasExperience = (profile?.experience?.length ?? 0) > 0;

  if (!hasSkills && !hasProjects && !hasExperience) return [];

  // Retrieve semantically similar developers from Qdrant.
  const candidates = await findSimilarDevelopers(userId, 30);

  if (candidates.length === 0) return [];

  const candidateMap = new Map(
    candidates.map((candidate) => [candidate.userId, candidate])
  );

  // Fetch actual developer profiles from MongoDB.
  const users = await User.find({
    _id: { $in: candidates.map((candidate) => candidate.userId) },
  }).select("name avatar skills headline bio developerProfile");

  const matches = users.map((user) => {
    const candidate = candidateMap.get(String(user._id))!;

    const overlap = calculateMatchScore(
      current.skills,
      user.skills
    );

    const skillScore = hasSkills
      ? 0.7 * normalizeSimilarity(candidate.scores.skills) +
        0.3 * overlap.score
      : 0;

    const projectScore = normalizeSimilarity(
      candidate.scores.projects
    );

    const experienceScore = normalizeSimilarity(
      candidate.scores.experience
    );

    let weightedScore = 0;
    let totalWeight = 0;

    if (hasSkills) {
      weightedScore += WEIGHTS.skills * skillScore;
      totalWeight += WEIGHTS.skills;
    }

    if (hasProjects) {
      weightedScore += WEIGHTS.projects * projectScore;
      totalWeight += WEIGHTS.projects;
    }

    if (hasExperience) {
      weightedScore += WEIGHTS.experience * experienceScore;
      totalWeight += WEIGHTS.experience;
    }

    const score = Math.round(weightedScore / totalWeight);

    return {
      user,
      score,
      commonSkills: overlap.commonSkills,
    };
  });

  return matches
    .filter((match) => match.score > 0)
    .sort((a, b) => b.score - a.score);
}
