import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createToySupportTriageEvents } from "../src/examples/toy-support-triage.js";
import { readJsonl, writeJsonl } from "../src/runtime/event-log.js";
import { replayEvents } from "../src/runtime/replay.js";

test("replay reconstructs final runtime state", () => {
  const state = replayEvents(createToySupportTriageEvents());

  assert.equal(state.stage, "proof_written");
  assert.equal(state.ticketId, "ticket-demo-001");
  assert.equal(state.currentPreviewId, "preview-demo-001");
  assert.equal(state.approvedPreviewId, "preview-demo-001");
  assert.equal(state.completed, true);
  assert.equal(state.eventCount, 10);
});

test("JSONL event log round-trips through local filesystem", async () => {
  const directory = await mkdtemp(join(tmpdir(), "agent-runtime-pattern-"));
  const filePath = join(directory, "events.jsonl");

  try {
    const events = createToySupportTriageEvents();
    await writeJsonl(filePath, events);
    const readBack = await readJsonl(filePath);

    assert.deepEqual(readBack, events);
    assert.equal(replayEvents(readBack).completed, true);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
