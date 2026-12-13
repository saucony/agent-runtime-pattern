import { validateDispatch, validateEvent } from "./validator.js";
import { checkDigest } from "./action.js";
import { isHeartbeatFresh } from "./heartbeat.js";

export function assertCanExecute(state, event) {
  if (event.kind === "dispatch") {
    validateDispatch(event);
  } else {
    validateEvent(event);
    if (event.type !== "executed_stub") throw new Error("Expected execution event");
  }
  if (Date.parse(event.at) < Date.parse(state.lastEventAt)) throw new Error("Clock moved backwards");

  if (state.stage !== "approved") {
    throw new Error("Execution denied: action has not been approved");
  }

  if (!state.currentPreviewId || event.previewId !== state.currentPreviewId) {
    throw new Error("Execution denied: preview mismatch");
  }

  if (state.approvedPreviewId !== event.previewId) {
    throw new Error("Execution denied: approval does not match preview");
  }

  if (state.rejectedPreviewIds.includes(event.previewId)) {
    throw new Error("Execution denied: preview was rejected");
  }

  checkDigest(state, event);
  if (event.digest !== state.approvedDigest || event.ticketId !== state.ticketId) {
    throw new Error("Execution denied: approval binding mismatch");
  }

  if (!isHeartbeatFresh(state.lastHeartbeatAt, event.at)) {
    throw new Error("Execution denied: heartbeat is missing or stale");
  }
}
