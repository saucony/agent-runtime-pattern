import assert from "node:assert/strict";
import { actionDigest } from "../src/runtime/action.js";
import test from "node:test";
import { createToySupportTriageEvents } from "../src/examples/toy-support-triage.js";
import { applyEvent, createInitialState } from "../src/runtime/state-machine.js";

function reduceUntil(type) {
  const events = [];
  for (const event of createToySupportTriageEvents()) {
    events.push(event);
    if (event.type === type) {
      break;
    }
  }
  return events.reduce((state, event) => applyEvent(state, event), createInitialState());
}

test("approval is scoped to one exact preview", () => {
  const state = reduceUntil("approved");

  assert.throws(
    () => applyEvent(state, {
      type: "executed_stub",
      digest: createToySupportTriageEvents()[7].digest,
      ticketId: "ticket-demo-001",
      previewId: "preview-demo-002",
      result: "Attempted execution with a different preview.",
      at: "2026-05-21T18:03:00.000Z"
    }),
    /preview mismatch|approval does not match/
  );
});

test("stale heartbeat blocks execution", () => {
  const state = reduceUntil("approved");

  assert.throws(
    () => applyEvent(state, {
      type: "executed_stub",
      digest: createToySupportTriageEvents()[7].digest,
      ticketId: "ticket-demo-001",
      previewId: "preview-demo-001",
      result: "Attempted execution after heartbeat expiration.",
      at: "2026-05-21T18:07:01.000Z"
    }),
    /heartbeat/
  );
});

function rejected() {
  const events = createToySupportTriageEvents().slice(0, 8);
  events[7] = { ...events[7], type: "rejected", reason: "Revise the reply" };
  return events.reduce(applyEvent, createInitialState());
}

test("rejected preview cannot execute or be reused", () => {
  const state = rejected();
  const events = createToySupportTriageEvents();
  assert.throws(() => applyEvent({ ...state, stage: "approved", approvedPreviewId: state.currentPreviewId },
    events[8]), /rejected/);
  assert.throws(() => applyEvent(state, { ...events[4], at: state.lastEventAt }), /reuse a rejected/);
});

test("new preview after rejection must be separately approved before execution", () => {
  const state = rejected();
  const events = createToySupportTriageEvents();
  const patch = { previewId: "replacement", at: state.lastEventAt };
  const preview = { ...events[4], ...patch, diff: "Try More actions." };
  const revised = applyEvent(state, preview);
  const bind = event => ({ ...event, ...patch, digest: actionDigest(preview, 2) });
  assert.throws(() => applyEvent(revised, bind(events[8])), /not been approved/);
  const approved = [events[5], events[7]].map(bind).reduce(applyEvent, revised);
  assert.equal(applyEvent(approved, bind(events[8])).stage, "executed_stub");
});
