import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createToySupportTriageEvents } from "../src/examples/toy-support-triage.js";
import { appendJsonlEvent, appendJsonlEvents, readJsonl } from "../src/runtime/event-log.js";

test("appendJsonlEvent appends one event without rewriting earlier events", async () => {
  const directory = await mkdtemp(join(tmpdir(), "agent-runtime-pattern-"));
  const filePath = join(directory, "events.jsonl");
  const [first, second] = createToySupportTriageEvents();

  try {
    await appendJsonlEvent(filePath, first);
    await appendJsonlEvent(filePath, second);

    const body = await readFile(filePath, "utf8");
    assert.equal(body.split("\n").filter(Boolean).length, 2);
    assert.deepEqual(await readJsonl(filePath), [first, second]);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test("appendJsonlEvents appends a batch in event order", async () => {
  const directory = await mkdtemp(join(tmpdir(), "agent-runtime-pattern-"));
  const filePath = join(directory, "events.jsonl");
  const events = createToySupportTriageEvents().slice(0, 4);

  try {
    await appendJsonlEvents(filePath, events.slice(0, 2));
    await appendJsonlEvents(filePath, events.slice(2));

    assert.deepEqual(await readJsonl(filePath), events);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
