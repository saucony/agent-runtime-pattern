import { parseTime } from "./heartbeat.js";
import { ACTION_FIELDS } from "./action.js";

const REQUIRED_BY_TYPE = {
  heartbeat: ["at"],
  acknowledged: ["ticketId", "message", "at"],
  observed: ["ticketId", "summary", "at"],
  researched: ["ticketId", "sources", "at"],
  recommended: ["ticketId", "recommendation", "at"],
  previewed: [...ACTION_FIELDS, "at"],
  approval_requested: ["ticketId", "previewId", "digest", "at"],
  approved: ["ticketId", "previewId", "operator", "digest", "at"],
  rejected: ["ticketId", "previewId", "operator", "reason", "digest", "at"],
  executed_stub: ["ticketId", "previewId", "result", "digest", "at"],
  reconciled: ["ticketId", "result", "at"],
  proof_written: ["ticketId", "proofPath", "at"]
};

export const EVENT_TYPES = Object.freeze(Object.keys(REQUIRED_BY_TYPE));

export function validateEvent(event) {
  if (!event || typeof event !== "object" || Array.isArray(event)) {
    throw new Error("Event must be an object");
  }

  if (!Object.hasOwn(event, "type") || !EVENT_TYPES.includes(event.type)) {
    throw new Error(`Unsupported event type: ${event.type}`);
  }

  return validateFields(event, "type", REQUIRED_BY_TYPE[event.type]);
}

export function validateDispatch(event) {
  if (event.kind !== "dispatch") throw new Error("Expected dispatch");
  return validateFields(event, "kind", ["ticketId", "previewId", "digest", "at"]);
}

function validateFields(event, tag, required) {
  for (const field of required) {
    if (!Object.hasOwn(event, field)) {
      throw new Error(`Missing required field '${field}' for ${event[tag]}`);
    }
  }

  for (const field of required) {
    if (field === "sources") {
      continue;
    }

    if (typeof event[field] !== "string" || event[field].trim() === "") {
      throw new Error(`${field} must be a non-empty string`);
    }
  }

  for (const field of Object.keys(event)) {
    if (field !== tag && !required.includes(field)) {
      throw new Error(`Unexpected field '${field}' for ${event[tag]}`);
    }
  }

  parseTime(event.at, "at");

  if (event.type === "researched") {
    if (!Array.isArray(event.sources) || event.sources.some((source) => typeof source !== "string" || source.trim() === "")) {
      throw new Error("sources must be non-empty strings");
    }
  }

  return event;
}
