const REQUIRED_BY_TYPE = {
  heartbeat: ["at"],
  acknowledged: ["ticketId", "message", "at"],
  observed: ["ticketId", "summary", "at"],
  researched: ["ticketId", "sources", "at"],
  recommended: ["ticketId", "recommendation", "at"],
  previewed: ["ticketId", "previewId", "diff", "at"],
  approval_requested: ["ticketId", "previewId", "at"],
  approved: ["ticketId", "previewId", "operator", "at"],
  rejected: ["ticketId", "previewId", "operator", "reason", "at"],
  executed_stub: ["ticketId", "previewId", "result", "at"],
  reconciled: ["ticketId", "result", "at"],
  proof_written: ["ticketId", "proofPath", "at"]
};

export const EVENT_TYPES = Object.freeze(Object.keys(REQUIRED_BY_TYPE));

export function validateEvent(event) {
  if (!event || typeof event !== "object" || Array.isArray(event)) {
    throw new Error("Event must be an object");
  }

  if (!EVENT_TYPES.includes(event.type)) {
    throw new Error(`Unsupported event type: ${event.type}`);
  }

  for (const field of REQUIRED_BY_TYPE[event.type]) {
    if (!(field in event)) {
      throw new Error(`Missing required field '${field}' for ${event.type}`);
    }
  }

  for (const field of REQUIRED_BY_TYPE[event.type]) {
    if (field === "sources") {
      continue;
    }

    if (typeof event[field] !== "string" || event[field].trim() === "") {
      throw new Error(`${field} must be a non-empty string`);
    }
  }

  if (Number.isNaN(Date.parse(event.at))) {
    throw new Error("at must be a valid timestamp");
  }

  if (event.type === "researched") {
    if (!Array.isArray(event.sources) || event.sources.some((source) => typeof source !== "string" || source.trim() === "")) {
      throw new Error("sources must be non-empty strings");
    }
  }

  return event;
}
