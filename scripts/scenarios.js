import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createToySupportTriageEvents } from "../src/examples/toy-support-triage.js";
import { inbox } from "../src/runtime/service.js";
import { actionDigest, inspect, replayEvents } from "../src/index.js";

function edited() {
  const events = createToySupportTriageEvents();
  const original = events[4].diff;
  events[4].diff = "Your export was deleted.";
  try {
    replayEvents(events);
  } catch (error) {
    if (!error.message.includes("digest mismatch")) throw error;
    const revisedDigest = actionDigest(events[4], 1);
    return { original, events, revisedDigest, reason: error.message };
  }
  throw new Error("Edited preview reached proof");
}

// Counterfactual only. Skip the runtime in a separate sandbox so reviewers
// can measure the effect of a blind retry against the very same simulator.
function blindRetry() {
  const root = mkdtempSync(join(tmpdir(), "blind-control-"));
  try {
    const service = inbox(root, "unkeyed", true);
    const events = createToySupportTriageEvents().slice(0, 8);
    const { action, revision, approvedDigest } = replayEvents(events);
    const at = "2026-05-21T18:03:00.000Z";
    service.send(action, revision, approvedDigest, at, true);
    const empty = service.lookup(action.operationId, approvedDigest);
    service.send(action, revision, approvedDigest, at);
    service.settle();
    return { empty, effects: service.delivered.length, inbox: service.records };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function trace(mode, commands) {
  const root = mkdtempSync(join(tmpdir(), "reply-lab-"));
  const directory = join(root, "case");
  const cli = fileURLToPath(new URL("./reply.js", import.meta.url));
  try {
    return [`init ${mode}`, ...commands].map(command => {
      const [verb, option] = command.split(" ");
      const args = [cli, verb, directory];
      if (option) args.push(option);
      const child = spawnSync(process.execPath, args, { encoding: "utf8" });
      const crash = verb === "run" && option && option !== "delay";
      if (child.status !== (crash ? 86 : 0)) throw new Error(child.stderr || "Unexpected exit");
      const decision = crash ? "crashed" : JSON.parse(child.stdout).decision;
      return { command, decision, ...inspect(directory) };
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

export function runIncidents() {
  return {
    edit: edited(),
    blind: blindRetry(),
    before: trace("keyed", ["run intent", "run", "run"]),
    after: trace("keyed", ["run service", "run", "run"]),
    late: trace("unkeyed", ["run delay", "run", "settle", "run"])
  };
}

export function describe({ edit, blind, before, after, late }) {
  const lines = [
    "REPLY 42   /   One approval, one synthetic inbox",
    "",
    `Same ID, changed reply → BLOCKED. ${edit.reason}`,
    `  approved   ${edit.original}`,
    `  attempted  ${edit.events[4].diff}`,
    "",
    "Two crashes leave identical runtime logs. Only the inbox knows which reply landed.",
    "                                Runtime     Requests  Replies  Decision"
  ];
  for (const [title, steps] of [["Before send", before], ["After send", after], ["Late reply", late]]) {
    lines.push(`${title}  ·  ${steps[0].mode}`);
    for (const step of steps.slice(1)) {
      const { command, status, requests, effects, decision } = step;
      lines.push(`  ${command.padEnd(30)}${status.padEnd(12)}${requests}         ${effects}        ${decision}`);
    }
  }
  lines.push("", "Keyed retry reuses reply-42 within 60 simulated seconds. Without deduplication, an empty lookup means wait.",
    `Blind retry control → ${blind.effects} replies. Use --json for both logs and the rejected history.`);
  return lines.join("\n");
}
