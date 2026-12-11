
import { QdrantClient } from "@qdrant/js-client-rest";

const qdrantUrl = process.env.QDRANT_URL || "http://localhost:6333";

export const qdrant = new QdrantClient({
  url: qdrantUrl,
});

const COLLECTION = process.env.QDRANT_COLLECTION || "developers";

export async function initializeQdrant() {
  const collections = await qdrant.getCollections();

  const exists = collections.collections.some(
    (collection) => collection.name === COLLECTION
  );

  if (!exists) {
    await qdrant.createCollection(COLLECTION, {
      vectors: {
        skills: {
          size: 768,
          distance: "Cosine",
        },
        projects: {
          size: 768,
          distance: "Cosine",
        },
        experience: {
          size: 768,
          distance: "Cosine",
        },
      },
    });

    console.log(`Qdrant collection '${COLLECTION}' created`);
  } else {
    console.log(`Qdrant collection '${COLLECTION}' already exists`);
  }
}
