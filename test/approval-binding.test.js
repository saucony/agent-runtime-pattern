import assert from "node:assert/strict";
import test from "node:test";
import { actionDigest, applyEvent, assertCanExecute } from "../src/index.js";
import { createToySupportTriageEvents } from "../src/examples/toy-support-triage.js";
import { replayEvents } from "../src/runtime/replay.js";

test("same preview ID, edited reply, original approval cannot reach proof", () => {
  const events = createToySupportTriageEvents();
  assert.equal(replayEvents(events).stage, "proof_written");
  events.find(event => event.type === "previewed").diff = "Your export was deleted.";
  assert.throws(() => replayEvents(events), /digest mismatch/);
});

for (const field of ["target", "context", "operationId", "diff"]) {
  test(`same preview ID cannot borrow an approval after changing ${field}`, () => {
    const events = createToySupportTriageEvents();
    const preview = events[4];
    preview[field] += " ";
    events[5].digest = actionDigest(preview, 1);
    assert.throws(() => replayEvents(events.slice(0, 8)), /digest mismatch/);
    events[7].digest = events[5].digest;
    assert.throws(() => replayEvents(events), /digest mismatch/);
    events[8].digest = events[5].digest;
    assert.ok(replayEvents(events).completed);
  });
}

test("edit then undo revokes approval, including after re-request", () => {
  const events = createToySupportTriageEvents();
  const approved = replayEvents(events.slice(0, 8));
  const at = approved.lastEventAt;
  const edit = applyEvent(approved, { ...events[4], diff: "New reply", at });
  assert.equal(edit.approvedDigest, null);
  assert.throws(() => applyEvent(edit, events[8]), /not been approved/);
  const undo = applyEvent(edit, { ...events[4], at });
  const digest = actionDigest(events[4], 3);
  const requested = applyEvent(undo, { ...events[5], digest, at });
  assert.throws(() => applyEvent(requested, events[7]), /digest mismatch/);
  const fresh = applyEvent(requested, { ...events[7], digest });
  assert.equal(applyEvent(fresh, { ...events[8], digest }).stage, "executed_stub");
});

test("frozen snapshot, stable field order and closed schema", () => {
  const events = createToySupportTriageEvents();
  const state = replayEvents(events.slice(0, 8));
  const reversed = Object.fromEntries(Object.entries(events[4]).reverse());
  assert.equal(actionDigest(reversed, 1), state.approvedDigest);
  events[4].diff = "Different";
  assert.notEqual(state.action.diff, events[4].diff);
  assert.throws(() => { state.action.target = "public"; }, TypeError);
  assert.throws(() => applyEvent(state, { ...events[8], target: "public" }), /Unexpected field/);
  delete events[7].digest;
  assert.throws(() => applyEvent(replayEvents(createToySupportTriageEvents().slice(0, 7)), events[7]), /digest/);
});

test("the public gate rejects a second payload and a non-execution event", () => {
  const events = createToySupportTriageEvents();
  const state = replayEvents(events.slice(0, 8));
  assert.doesNotThrow(() => assertCanExecute(state, events[8]));
  assert.throws(() => assertCanExecute(state, { ...events[8], diff: "Other" }), /Unexpected/);
  assert.throws(() => assertCanExecute(state, events[7]), /execution event/);
});
