import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

export async function appendJsonlEvent(filePath, event) {
  await mkdir(dirname(filePath), { recursive: true });
  await appendFile(filePath, `${JSON.stringify(event)}\n`, "utf8");
}

export async function appendJsonlEvents(filePath, events) {
  if (events.length === 0) {
    return;
  }

  await mkdir(dirname(filePath), { recursive: true });
  const body = events.map((event) => JSON.stringify(event)).join("\n");
  await appendFile(filePath, `${body}\n`, "utf8");
}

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
