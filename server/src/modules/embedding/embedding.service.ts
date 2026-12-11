
import { GoogleGenAI } from "@google/genai";
import type { DeveloperProfile } from "../resume/resume.service.js";

export interface ProfileEmbeddings {
  skills: number[] | null;
  projects: number[] | null;
  experience: number[] | null;
}

const ai = new GoogleGenAI({
  apiKey: process.env.EMBEDDING_KEY!,
});

const MODEL =
  process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";

const DIMENSIONS = 768;

async function generateEmbedding(
  text: string
): Promise<number[] | null> {
  if (!text.trim()) return null;

  const response = await ai.models.embedContent({
    model: MODEL,
    contents: text,
    config: {
      taskType: "SEMANTIC_SIMILARITY",
      outputDimensionality: DIMENSIONS,
    },
  });

  const values = response.embeddings?.[0]?.values;

  if (!values || values.length !== DIMENSIONS) {
    throw new Error("Invalid embedding returned by Gemini");
  }

  return values;
}

export async function generateProfileEmbeddings(
  profile: DeveloperProfile
): Promise<ProfileEmbeddings> {

  const skillsText = [
    ...profile.skills.languages,
    ...profile.skills.frameworks,
    ...profile.skills.databases,
    ...profile.skills.tools,
  ].join(", ");

  const projectsText = profile.projects
    .map(
      (project) =>
        `${project.name}. ${project.domain}. ${project.description}. Technologies: ${project.technologies.join(", ")}`
    )
    .join("\n");

  const experienceText = profile.experience
    .map(
      (exp) =>
        `${exp.role}. ${exp.domain}. Responsibilities: ${exp.responsibilities.join(", ")}. Achievements: ${exp.achievements.join(", ")}`
    )
    .join("\n");

  const skills = await generateEmbedding(skillsText);
  const projects = await generateEmbedding(projectsText);
  const experience = await generateEmbedding(experienceText);

  return {
    skills,
    projects,
    experience,
  };
}
