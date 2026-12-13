import assert from "node:assert/strict";
import test from "node:test";
import { createToySupportTriageEvents } from "../src/examples/toy-support-triage.js";
import { replayEvents } from "../src/runtime/replay.js";

test("same preview ID, edited reply, original approval cannot reach proof", () => {
  const events = createToySupportTriageEvents();
  assert.equal(replayEvents(events).stage, "proof_written");
  events.find(event => event.type === "previewed").diff = "Your export was deleted.";
  assert.throws(() => replayEvents(events), /digest mismatch/);
});
