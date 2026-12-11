
import "dotenv/config";
import { qdrant } from "../../config/qdrant.js";
import { upsertDeveloperVectors } from "./vector.service.js";
import type { ProfileEmbeddings } from "./embedding.service.js";

const COLLECTION = process.env.QDRANT_COLLECTION || "developers";

async function testVectorStorage() {
  try {
    // Dummy 768-dimensional vectors for testing
    const embeddings: ProfileEmbeddings = {
      skills: Array.from({ length: 768 }, (_, i) => i === 0 ? 1 : 0),
      projects: Array.from({ length: 768 }, (_, i) => i === 1 ? 1 : 0),
      experience: Array.from({ length: 768 }, (_, i) => i === 2 ? 1 : 0),
    };

    const userId = "test-user-vector-001";

    console.log("Storing vectors...");

    const pointId = await upsertDeveloperVectors(userId, embeddings);

    console.log("Point stored:", pointId);

    // Retrieve the stored point
    const points = await qdrant.retrieve(COLLECTION, {
      ids: [pointId],
      with_payload: true,
      with_vector: true,
    });

    if (points.length === 0) {
      throw new Error("Point was not found in Qdrant");
    }

    const point = points[0];

    console.log("Point retrieved successfully!");
    console.log("Payload:", point.payload);
    console.log(
      "Vector names:",
      Object.keys(point.vector as Record<string, unknown>)
    );

    // Remove the temporary test point
    await qdrant.delete(COLLECTION, {
      points: [pointId],
      wait: true,
    });

    console.log("Test point deleted successfully.");
  } catch (error) {
    console.error("Vector storage test failed:", error);
  }
}

testVectorStorage();
