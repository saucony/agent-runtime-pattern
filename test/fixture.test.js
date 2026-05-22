import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createToySupportTriageEvents } from "../src/examples/toy-support-triage.js";

test("checked-in JSONL fixture matches generated toy support events", async () => {
  const body = await readFile("examples/toy_support_triage/expected-events.jsonl", "utf8");
  const fixtureEvents = body
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => JSON.parse(line));

  assert.deepEqual(fixtureEvents, createToySupportTriageEvents());
});
