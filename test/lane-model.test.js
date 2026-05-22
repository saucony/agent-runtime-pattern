import assert from "node:assert/strict";
import test from "node:test";
import { createToySupportTriageEvents } from "../src/examples/toy-support-triage.js";
import { groupEventsByLane, isAuthorityEvent, laneForEvent } from "../src/runtime/lanes.js";

test("events map to logical runtime lanes", () => {
  const groups = groupEventsByLane(createToySupportTriageEvents());

  assert.equal(groups.liveness.length, 1);
  assert.equal(groups.control.length, 1);
  assert.equal(groups.observation.length, 2);
  assert.equal(groups.recommendation.length, 1);
  assert.equal(groups.authority.length, 3);
  assert.equal(groups.action.length, 1);
  assert.equal(groups.reconciliation.length, 1);
  assert.equal(groups.proof.length, 1);
});

test("acknowledgement is a control event, not an authority event", () => {
  const acknowledged = createToySupportTriageEvents().find((event) => event.type === "acknowledged");

  assert.equal(laneForEvent(acknowledged), "control");
  assert.equal(isAuthorityEvent(acknowledged), false);
});
