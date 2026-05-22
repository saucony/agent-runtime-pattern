import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export async function writeJsonl(filePath, events) {
  await mkdir(dirname(filePath), { recursive: true });
  const body = events.map((event) => JSON.stringify(event)).join("\n");
  await writeFile(filePath, `${body}\n`, "utf8");
}

export async function readJsonl(filePath) {
  const body = await readFile(filePath, "utf8");
  return body
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}
