import assert from "node:assert/strict";
import test from "node:test";
import { validateEvent } from "../src/runtime/validator.js";

test("validator rejects unsupported event types", () => {
  assert.throws(
    () => validateEvent({
      type: "executed",
      ticketId: "ticket-demo-001",
      at: "2026-05-21T18:00:00.000Z"
    }),
    /Unsupported event type/
  );
});

test("validator rejects missing required fields", () => {
  assert.throws(
    () => validateEvent({
      type: "approved",
      ticketId: "ticket-demo-001",
      previewId: "preview-demo-001",
      at: "2026-05-21T18:00:00.000Z"
    }),
    /Missing required field 'operator'/
  );
});

test("validator rejects invalid timestamps", () => {
  assert.throws(
    () => validateEvent({
      type: "heartbeat",
      at: "not-a-time"
    }),
    /at must be a valid timestamp/
  );
});

test("validator rejects malformed sources", () => {
  assert.throws(
    () => validateEvent({
      type: "researched",
      ticketId: "ticket-demo-001",
      sources: ["docs/demo.md", ""],
      at: "2026-05-21T18:00:00.000Z"
    }),
    /sources must be non-empty strings/
  );
});
