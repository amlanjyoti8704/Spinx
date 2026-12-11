import "dotenv/config";
import { findSimilarDevelopers } from "./vector.service.js";

const userId = "6a88d05bd10bc575ff00ebde";

async function testMatching() {
  try {
    console.log("Searching for similar developers...\n");

    const matches = await findSimilarDevelopers(userId, 30);

    console.log(`Found ${matches.length} candidates:\n`);

    console.dir(matches, { depth: null });
  } catch (error) {
    console.error("Matching test failed:", error);
  }
}

testMatching();