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
      digest: createToySupportTriageEvents()[7].digest,
      ticketId: "ticket-demo-001",
      previewId: "preview-demo-001",
      result: "Attempted execution without approval.",
      at: "2026-05-21T18:02:20.000Z"
    }),
    /not been approved/
  );
});

test("acknowledgement is not approval or completion", () => {
  const events = createToySupportTriageEvents();
  const throughAcknowledgement = events.slice(0, events.findIndex((event) => event.type === "approved"));
  const state = throughAcknowledgement.reduce((current, event) => applyEvent(current, event), createInitialState());

  assert.equal(state.stage, "approval_requested");
  assert.equal(state.ackCount, 1);
  assert.equal(state.completed, false);
  assert.throws(() => assertComplete(state), /not complete/);
  assert.throws(
    () => applyEvent(state, {
      type: "executed_stub",
      digest: createToySupportTriageEvents()[7].digest,
      ticketId: "ticket-demo-001",
      previewId: "preview-demo-001",
      result: "Attempted execution after acknowledgement but before approval.",
      at: "2026-05-21T18:02:25.000Z"
    }),
    /not been approved/
  );
});

test("events must be timestamp-monotonic", () => {
  const state = createToySupportTriageEvents()
    .slice(0, 2)
    .reduce((current, event) => applyEvent(current, event), createInitialState());

  assert.throws(
    () => applyEvent(state, {
      type: "researched",
      ticketId: "ticket-demo-001",
      sources: ["docs/navigation.md"],
      at: "2026-05-21T17:59:59.000Z"
    }),
    /time moved backwards/
  );
});

test("acknowledgement after completion is rejected", () => {
  const state = createToySupportTriageEvents().reduce(
    (current, event) => applyEvent(current, event),
    createInitialState()
  );

  assert.throws(
    () => applyEvent(state, {
      type: "acknowledged",
      ticketId: "ticket-demo-001",
      message: "Late acknowledgement after completion.",
      at: "2026-05-21T18:04:00.000Z"
    }),
    /after completion/
  );
});
