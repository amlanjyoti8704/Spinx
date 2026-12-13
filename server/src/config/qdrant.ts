
import { QdrantClient } from "@qdrant/js-client-rest";
import "dotenv/config";

const qdrantUrl = process.env.QDRANT_URL || "http://localhost:6333";

const qdrantApiKey = process.env.QDRANT_API_KEY;

export const qdrant = new QdrantClient({
  url: qdrantUrl,
  ...(qdrantApiKey ? { apiKey: qdrantApiKey } : {}),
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

  await qdrant.createPayloadIndex(COLLECTION, {
    field_name: "userId",
    field_schema: "keyword",
  });

  console.log("Qdrant userId payload index ready");
}
