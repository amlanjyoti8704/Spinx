
import { qdrant } from "../../config/qdrant.js";
import type { ProfileEmbeddings } from "./embedding.service.js";
import { createHash } from "crypto";

const COLLECTION =
  process.env.QDRANT_COLLECTION || "developers";

// Convert MongoDB ObjectId into a deterministic UUID
export function getDeveloperPointId(userId: string): string {
  const hash = createHash("sha256").update(userId).digest("hex");
  const hex = hash.slice(0, 32).split("");

  hex[12] = "5";
  hex[16] = ((parseInt(hex[16], 16) & 3) | 8).toString(16);

  const value = hex.join("");

  return [
    value.slice(0, 8),
    value.slice(8, 12),
    value.slice(12, 16),
    value.slice(16, 20),
    value.slice(20),
  ].join("-");
}

export async function upsertDeveloperVectors(
  userId: string,
  embeddings: ProfileEmbeddings
) {
  const vectors: Record<string, number[]> = {};

  if (embeddings.skills) {
    vectors.skills = embeddings.skills;
  }

  if (embeddings.projects) {
    vectors.projects = embeddings.projects;
  }

  if (embeddings.experience) {
    vectors.experience = embeddings.experience;
  }

  if (Object.keys(vectors).length === 0) {
    throw new Error("No embeddings available for Qdrant upsert");
  }

  const pointId = getDeveloperPointId(userId);

  await qdrant.upsert(COLLECTION, {
    wait: true,
    points: [
      {
        id: pointId,
        vector: vectors,
        payload: {
          userId,
          updatedAt: new Date().toISOString(),
        },
      },
    ],
  });

  return pointId;
}


type VectorName = "skills" | "projects" | "experience";

interface DeveloperCandidate {
  userId: string;
  scores: Partial<Record<VectorName, number>>;
}

export async function findSimilarDevelopers(
  userId: string,
  limit = 30
): Promise<DeveloperCandidate[]> {
  const pointId = getDeveloperPointId(userId);

  // Retrieve the current developer's stored vectors
  const points = await qdrant.retrieve(COLLECTION, {
    ids: [pointId],
    with_vector: true,
    with_payload: false,
  });

  if (points.length === 0) {
    throw new Error("Developer embeddings not found in Qdrant");
  }

  const vectors = points[0].vector as Record<string, number[]>;

  const vectorNames: VectorName[] = [
    "skills",
    "projects",
    "experience",
  ];

  const candidates = new Map<string, DeveloperCandidate>();

  for (const vectorName of vectorNames) {
    // Skip sections without an embedding
    if (!vectors[vectorName]) continue;

    const result = await qdrant.query(COLLECTION, {
      query: pointId,
      using: vectorName,
      limit,
      with_payload: ["userId"],
      filter: {
        must_not: [
          {
            key: "userId",
            match: { value: userId },
          },
        ],
      },
    });

    for (const point of result.points) {
      const candidateId = point.payload?.userId;

      if (typeof candidateId !== "string") continue;

      const existing = candidates.get(candidateId) || {
        userId: candidateId,
        scores: {},
      };

      existing.scores[vectorName] = point.score;
      candidates.set(candidateId, existing);
    }
  }

  return Array.from(candidates.values());
}

