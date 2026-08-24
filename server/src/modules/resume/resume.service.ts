import fs from "fs/promises";
import { PDFParse } from "pdf-parse";

export async function extractText(filePath: string) {
  const buffer = await fs.readFile(filePath);

  const parser = new PDFParse({ data: buffer });
  const parsed = await parser.getText();

  return parsed.text;
}