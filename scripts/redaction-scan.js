import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const IGNORED_DIRECTORIES = new Set([".git", "node_modules", ".DS_Store"]);
const secretWord = "SEC" + "RET";
const tokenWord = "TOK" + "EN";
const passwordWord = "PASS" + "WORD";
const apiKeyWord = "API" + "_KEY";
const privateNamePattern = [
  "Saig" + "har",
  "build" + "OS",
  "Open" + "Clizzy",
  "Khor" + "ram"
].join("|");

const RULES = [
  {
    name: "absolute local user path",
    pattern: /\/Users\/[A-Za-z0-9._-]+/g
  },
  {
    name: "environment file reference with assignment",
    pattern: /\.env[^\\n\\r]*=/g
  },
  {
    name: "secret-like assignment",
    pattern: new RegExp(`\\b[A-Z0-9_]*(${secretWord}|${tokenWord}|${passwordWord}|${apiKeyWord})[A-Z0-9_]*\\s*=`, "g")
  },
  {
    name: "private key marker",
    pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g
  },
  {
    name: "GitHub token",
    pattern: /gh[pousr]_[A-Za-z0-9_]{20,}/g
  },
  {
    name: "OpenAI-style secret key",
    pattern: /sk-[A-Za-z0-9_-]{20,}/g
  },
  {
    name: "AWS access key",
    pattern: /AKIA[0-9A-Z]{16}/g
  },
  {
    name: "private source family name",
    pattern: new RegExp(`\\b(${privateNamePattern})\\b`, "gi")
  }
];

const findings = [];

for await (const filePath of walk(ROOT)) {
  const content = await readFile(filePath, "utf8");
  for (const rule of RULES) {
    const matches = content.matchAll(rule.pattern);
    for (const match of matches) {
      findings.push({
        filePath,
        rule: rule.name,
        match: match[0]
      });
    }
  }
}

if (findings.length > 0) {
  console.error("Redaction scan failed:");
  for (const finding of findings) {
    console.error(`- ${finding.rule}: ${relative(finding.filePath)} -> ${finding.match}`);
  }
  process.exit(1);
}

console.log("Redaction scan passed.");

async function* walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORED_DIRECTORIES.has(entry.name)) {
      continue;
    }

    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      yield* walk(fullPath);
    } else if (entry.isFile() && isTextFile(entry.name)) {
      yield fullPath;
    }
  }
}

function isTextFile(fileName) {
  return /\.(js|json|jsonl|md|txt|yml|yaml|css|html|svg)$/.test(fileName) || fileName === "LICENSE";
}

function relative(filePath) {
  return filePath.replace(ROOT, "");
}
