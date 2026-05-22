import { access, readFile } from "node:fs/promises";
import { constants } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const FORBIDDEN_PATHS = [
  "node_modules",
  "package-lock.json",
  "pnpm-lock.yaml",
  "yarn.lock",
  "bun.lockb",
  "uv.lock",
  "requirements.txt",
  "pyproject.toml",
  ".github/workflows"
];

const findings = [];

for (const relativePath of FORBIDDEN_PATHS) {
  if (await exists(join(ROOT, relativePath))) {
    findings.push(relativePath);
  }
}

const packageJson = JSON.parse(await readFile(join(ROOT, "package.json"), "utf8"));
if (Object.keys(packageJson.dependencies ?? {}).length > 0) {
  findings.push("package.json dependencies must stay empty");
}
if (Object.keys(packageJson.devDependencies ?? {}).length > 0) {
  findings.push("package.json devDependencies must stay empty");
}

if (findings.length > 0) {
  console.error("Dependency artifact check failed:");
  for (const finding of findings) {
    console.error(`- ${finding}`);
  }
  process.exit(1);
}

console.log("Dependency artifact check passed.");

async function exists(path) {
  try {
    await access(path, constants.F_OK);
    return true;
  } catch {
    return false;
  }
}
