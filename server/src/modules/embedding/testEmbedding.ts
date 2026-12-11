
import "dotenv/config";
import { generateProfileEmbeddings } from "./embedding.service.js";
import type { DeveloperProfile } from "../resume/resume.service.js";

const profile: DeveloperProfile = {
  skills: {
    languages: ["C++", "JavaScript", "TypeScript"],
    frameworks: ["React", "Node.js", "Express"],
    databases: ["MongoDB", "PostgreSQL"],
    tools: ["Git", "Docker"],
  },

  projects: [
    {
      name: "SPINX",
      domain: "Developer Networking",
      description:
        "A platform that matches developers based on their technical skills and project experience.",
      technologies: ["Next.js", "Node.js", "MongoDB", "Socket.IO"],
    },
  ],

  experience: [
    {
      role: "Full Stack Developer",
      domain: "Web Development",
      responsibilities: [
        "Building REST APIs",
        "Managing MongoDB databases",
        "Developing frontend applications",
      ],
      achievements: [],
    },
  ],

  interests: ["Backend Development", "System Design"],
};

async function test() {
  try {
    console.log("Generating embeddings...");

    const embeddings = await generateProfileEmbeddings(profile);

    for (const [key, vector] of Object.entries(embeddings)) {
      if (!vector) {
        console.log(`${key}: No data available`);
        continue;
      }

      const valid =
        vector.length === 768 &&
        vector.every(Number.isFinite);

      console.log(
        `${key}: ${vector.length} dimensions | Valid: ${valid}`
      );

      if (!valid) {
        throw new Error(`Invalid ${key} embedding`);
      }
    }

    console.log("Embedding generation successful!");
  } catch (error) {
    console.error("Embedding test failed:", error);
  }
}

test();
