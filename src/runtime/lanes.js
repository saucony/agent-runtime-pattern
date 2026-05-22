const EVENT_LANE_BY_TYPE = Object.freeze({
  heartbeat: "liveness",
  acknowledged: "control",
  observed: "observation",
  researched: "observation",
  recommended: "recommendation",
  previewed: "authority",
  approval_requested: "authority",
  approved: "authority",
  rejected: "authority",
  executed_stub: "action",
  reconciled: "reconciliation",
  proof_written: "proof"
});

export const LANES = Object.freeze([...new Set(Object.values(EVENT_LANE_BY_TYPE))]);

export function laneForEvent(event) {
  const lane = EVENT_LANE_BY_TYPE[event.type];
  if (!lane) {
    throw new Error(`No lane is defined for event type: ${event.type}`);
  }
  return lane;
}

export function groupEventsByLane(events) {
  return events.reduce((groups, event) => {
    const lane = laneForEvent(event);
    groups[lane] ??= [];
    groups[lane].push(event);
    return groups;
  }, {});
}

export function isAuthorityEvent(event) {
  return laneForEvent(event) === "authority";
}
