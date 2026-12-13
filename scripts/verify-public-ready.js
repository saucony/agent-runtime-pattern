import { spawnSync } from "node:child_process";

const COMMANDS = [
  ["node", ["--test"]],
  ["node", ["scripts/build-replay.js", "--check"]],
  ["node", ["scripts/generate-sample-proof.js"]],
  ["node", ["scripts/redaction-scan.js"]],
  ["node", ["scripts/no-dependency-install-artifacts.js"]]
];

for (const [command, args] of COMMANDS) {
  const label = [command, ...args].join(" ");
  console.log(`\n> ${label}`);
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    env: process.env,
    stdio: "inherit"
  });

  if (result.status !== 0) {
    console.error(`\nPublic-ready verification failed at: ${label}`);
    process.exit(result.status ?? 1);
  }
}

console.log("\nPublic-ready verification passed.");
