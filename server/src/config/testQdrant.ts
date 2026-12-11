
import "dotenv/config";
import { initializeQdrant, qdrant } from "./qdrant.js";

async function test() {
  try {
    await initializeQdrant();

    const collections = await qdrant.getCollections();

    console.log("Qdrant connected successfully!");
    console.log("Collections:", collections.collections);
  } catch (error) {
    console.error("Qdrant connection failed:", error);
  }
}

test();
