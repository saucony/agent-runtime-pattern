import assert from "node:assert/strict";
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
      ticketId: "ticket-demo-001",
      previewId: "preview-demo-001",
      result: "Attempted execution after heartbeat expiration.",
      at: "2026-05-21T18:07:01.000Z"
    }),
    /heartbeat/
  );
});

test("rejected preview cannot execute", () => {
  const events = [
    {
      type: "heartbeat",
      at: "2026-05-21T18:00:00.000Z"
    },
    {
      type: "observed",
      ticketId: "ticket-demo-002",
      summary: "Synthetic ticket.",
      at: "2026-05-21T18:00:10.000Z"
    },
    {
      type: "researched",
      ticketId: "ticket-demo-002",
      sources: ["docs/demo.md"],
      at: "2026-05-21T18:00:20.000Z"
    },
    {
      type: "recommended",
      ticketId: "ticket-demo-002",
      recommendation: "Synthetic recommendation.",
      at: "2026-05-21T18:00:30.000Z"
    },
    {
      type: "previewed",
      ticketId: "ticket-demo-002",
      previewId: "preview-demo-002",
      diff: "Synthetic diff.",
      at: "2026-05-21T18:00:40.000Z"
    },
    {
      type: "approval_requested",
      ticketId: "ticket-demo-002",
      previewId: "preview-demo-002",
      at: "2026-05-21T18:00:50.000Z"
    },
    {
      type: "rejected",
      ticketId: "ticket-demo-002",
      previewId: "preview-demo-002",
      operator: "demo-operator",
      reason: "Synthetic rejection.",
      at: "2026-05-21T18:01:00.000Z"
    }
  ];

  const rejectedState = events.reduce((state, event) => applyEvent(state, event), createInitialState());

  assert.throws(
    () => applyEvent({ ...rejectedState, stage: "approved", approvedPreviewId: "preview-demo-002" }, {
      type: "executed_stub",
      ticketId: "ticket-demo-002",
      previewId: "preview-demo-002",
      result: "Attempted execution after rejection.",
      at: "2026-05-21T18:01:30.000Z"
    }),
    /rejected/
  );
});

test("new preview after rejection must be separately approved before execution", () => {
  const rejectedEvents = [
    {
      type: "heartbeat",
      at: "2026-05-21T18:00:00.000Z"
    },
    {
      type: "observed",
      ticketId: "ticket-demo-003",
      summary: "Synthetic ticket.",
      at: "2026-05-21T18:00:10.000Z"
    },
    {
      type: "researched",
      ticketId: "ticket-demo-003",
      sources: ["docs/demo.md"],
      at: "2026-05-21T18:00:20.000Z"
    },
    {
      type: "recommended",
      ticketId: "ticket-demo-003",
      recommendation: "Synthetic recommendation.",
      at: "2026-05-21T18:00:30.000Z"
    },
    {
      type: "previewed",
      ticketId: "ticket-demo-003",
      previewId: "preview-demo-003-a",
      diff: "Synthetic diff A.",
      at: "2026-05-21T18:00:40.000Z"
    },
    {
      type: "approval_requested",
      ticketId: "ticket-demo-003",
      previewId: "preview-demo-003-a",
      at: "2026-05-21T18:00:50.000Z"
    },
    {
      type: "rejected",
      ticketId: "ticket-demo-003",
      previewId: "preview-demo-003-a",
      operator: "demo-operator",
      reason: "Synthetic rejection.",
      at: "2026-05-21T18:01:00.000Z"
    }
  ];

  const rejectedState = rejectedEvents.reduce((state, event) => applyEvent(state, event), createInitialState());
  const revisedPreviewState = applyEvent(rejectedState, {
    type: "previewed",
    ticketId: "ticket-demo-003",
    previewId: "preview-demo-003-b",
    diff: "Synthetic diff B.",
    at: "2026-05-21T18:01:10.000Z"
  });

  assert.throws(
    () => applyEvent(revisedPreviewState, {
      type: "executed_stub",
      ticketId: "ticket-demo-003",
      previewId: "preview-demo-003-b",
      result: "Attempted execution before renewed approval.",
      at: "2026-05-21T18:01:20.000Z"
    }),
    /not been approved/
  );

  const approvedState = [
    {
      type: "approval_requested",
      ticketId: "ticket-demo-003",
      previewId: "preview-demo-003-b",
      at: "2026-05-21T18:01:30.000Z"
    },
    {
      type: "approved",
      ticketId: "ticket-demo-003",
      previewId: "preview-demo-003-b",
      operator: "demo-operator",
      at: "2026-05-21T18:01:40.000Z"
    }
  ].reduce((state, event) => applyEvent(state, event), revisedPreviewState);

  assert.doesNotThrow(() => applyEvent(approvedState, {
    type: "executed_stub",
    ticketId: "ticket-demo-003",
    previewId: "preview-demo-003-b",
    result: "Stubbed send only; no external system was contacted.",
    at: "2026-05-21T18:01:50.000Z"
  }));
});
