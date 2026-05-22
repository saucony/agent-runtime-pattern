import assert from "node:assert/strict";
import test from "node:test";
import { createToySupportTriageEvents } from "../src/examples/toy-support-triage.js";
import { applyEvent, assertComplete, createInitialState } from "../src/runtime/state-machine.js";

test("valid flow reaches proof_written and completion", () => {
  const state = createToySupportTriageEvents().reduce(
    (current, event) => applyEvent(current, event),
    createInitialState()
  );

  assert.equal(state.stage, "proof_written");
  assert.equal(state.completed, true);
  assert.equal(state.proofPath, "examples/toy_support_triage/sample-proof.md");
  assert.doesNotThrow(() => assertComplete(state));
});

test("completion without proof fails", () => {
  const events = createToySupportTriageEvents().filter((event) => event.type !== "proof_written");
  const state = events.reduce((current, event) => applyEvent(current, event), createInitialState());

  assert.equal(state.stage, "reconciled");
  assert.throws(() => assertComplete(state), /not complete/);
});

test("recommendation is not permission", () => {
  const events = createToySupportTriageEvents();
  const beforeExecution = events.filter((event) => !["approval_requested", "approved", "executed_stub", "reconciled", "proof_written"].includes(event.type));
  const state = beforeExecution.reduce((current, event) => applyEvent(current, event), createInitialState());

  assert.equal(state.stage, "previewed");
  assert.throws(
    () => applyEvent(state, {
      type: "executed_stub",
      ticketId: "ticket-demo-001",
      previewId: "preview-demo-001",
      result: "Attempted execution without approval.",
      at: "2026-05-21T18:02:20.000Z"
    }),
    /not been approved/
  );
});
