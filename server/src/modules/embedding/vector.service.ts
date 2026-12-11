
import { qdrant } from "../../config/qdrant.js";
import type { ProfileEmbeddings } from "./embedding.service.js";
import { createHash } from "crypto";

const COLLECTION =
  process.env.QDRANT_COLLECTION || "developers";

// Convert MongoDB ObjectId into a deterministic UUID
function toPointId(userId: string): string {
  const hash = createHash("sha256")
    .update(userId)
    .digest("hex");

  const hex = hash.slice(0, 32).split("");

  // Set UUID version and variant bits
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

  const pointId = toPointId(userId);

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
