// A policy experiment, separate from the delivery API. Each branch gets a
// byte-for-byte copy of one worker exit after the inbox accepted the reply.
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createToySupportTriageEvents } from "../src/examples/toy-support-triage.js";
import { deliver, prepare, replayDelivery } from "../src/index.js";
import { journal } from "../src/runtime/journal.js";
import { inbox } from "../src/runtime/service.js";

function loseReceipt(dir) {
  const cli = fileURLToPath(new URL("./reply.js", import.meta.url));
  const worker = spawnSync(process.execPath, [cli, "run", dir, "service"], { encoding: "utf8" });
  if (worker.status !== 86) throw new Error(worker.stderr || "Expected exit at service checkpoint");
}

// Score the two files after the decision. Never pass observer data to a policy.
// In this keyed fixture only "delivered" creates a reply. A provider record
// alone cannot resolve uncertainty for a worker that lost its receipt.
function observe(dir) {
  const read = name => readFileSync(join(dir, name + ".jsonl"), "utf8")
    .trimEnd().split("\n").map(line => JSON.parse(line).record);
  const runtime = read("runtime");
  const provider = read("inbox").slice(1);
  const replies = provider.filter(row => row.kind === "delivered");
  const receipt = runtime.find(row => row.kind === "confirmed")?.receipt;
  const matched = replies.some((row, i) => receipt?.id === `reply-${i + 1}` &&
    receipt.digest === row.digest && receipt.operationId === row.action.operationId);
  return {
    requests: provider.length,
    extraReplies: Math.max(0, replies.length - 1),
    unresolved: Number(!matched),
    worker: runtime.map(row => row.kind),
    inbox: provider.map(row => row.kind)
  };
}

const root = mkdtempSync(join(tmpdir(), "reply-comparison-"));
try {
  const source = join(root, "original");
  prepare(source, createToySupportTriageEvents().slice(0, 8), "keyed");
  loseReceipt(source);
  const local = replayDelivery(journal(source, "runtime").records);
  const cutoff = new Date(local.retryUntil).toISOString();
  const rows = [];

  function branch(policy, at, recover) {
    const dir = join(root, String(rows.length));
    cpSync(source, dir, { recursive: true });
    recover(dir, at);
    rows.push({ policy, at, ...observe(dir) });
  }

  branch("Retry, response lost again", local.lastAt, loseReceipt);
  branch("Retry, response saved", local.lastAt, deliver);
  branch("Stop, no lookup", cutoff, (dir, at) => {
    // A worker without read access has only the original retry window.
    if (Date.parse(at) < local.retryUntil) deliver(dir, at);
  });
  branch("Stop writes, look up", cutoff, deliver);
  branch("Blind retry, discard response", cutoff, (dir, at) => {
    // Negative control only. Ignore expiry and bypass the worker.
    const { action, revision, approvedDigest } = local.state;
    inbox(dir, "keyed").send(action, revision, approvedDigest, at);
  });

  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(rows, null, 2));
  } else {
    console.log("One committed reply, lost receipt. Key expires at " + cutoff.slice(11, 19) + " UTC.");
    console.log("Recovery                        UTC       Requests  Extra replies  Unresolved");
    for (const row of rows) {
      console.log(`${row.policy.padEnd(32)}${row.at.slice(11, 19)}  ${row.requests}         ${row.extraReplies}              ${row.unresolved}`);
    }
    console.log("Unresolved = 1 when the worker has no matching receipt. Use --json for event sequences.");
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}
