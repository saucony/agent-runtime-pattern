import { actionFrom, checkDigest } from "./action.js";
import { assertCanExecute } from "./authority-gate.js";
import { validateEvent } from "./validator.js";

export function createInitialState() {
  return {
    stage: "idle",
    ticketId: null,
    action: null,
    revision: 0,
    approvedDigest: null,
    currentPreviewId: null,
    approvedPreviewId: null,
    rejectedPreviewIds: [],
    lastHeartbeatAt: null,
    lastEventAt: null,
    ackCount: 0,
    proofPath: null,
    eventCount: 0,
    completed: false
  };
}

export function applyEvent(previousState, event) {
  validateEvent(event);

  const state = cloneState(previousState);
  assertMonotonicEventTime(state, event);

  if (event.type === "heartbeat") {
    state.lastHeartbeatAt = event.at;
    return recordEvent(state, event);
  }

  assertTicketConsistency(state, event);

  switch (event.type) {
    case "observed":
      requireStage(state, "idle", event.type);
      state.stage = "observed";
      state.ticketId = event.ticketId;
      break;
    case "acknowledged":
      if (state.stage === "idle") {
        throw new Error("Cannot acknowledge before observation");
      }
      if (state.completed) {
        throw new Error("Cannot acknowledge after completion");
      }
      state.ackCount += 1;
      break;
    case "researched":
      requireStage(state, "observed", event.type);
      state.stage = "researched";
      break;
    case "recommended":
      requireStage(state, "researched", event.type);
      state.stage = "recommended";
      break;
    case "previewed":
      requireOneOfStages(state, ["recommended", "previewed", "approval_requested", "approved", "rejected"], event.type);
      if (state.rejectedPreviewIds.includes(event.previewId)) {
        throw new Error("Cannot reuse a rejected preview");
      }
      if (state.action && state.action.operationId !== event.operationId) {
        throw new Error("Cannot change operationId within one history");
      }
      state.action = actionFrom(event);
      state.revision += 1;
      state.approvedDigest = null;
      state.stage = "previewed";
      state.currentPreviewId = event.previewId;
      state.approvedPreviewId = null;
      break;
    case "approval_requested":
      requireStage(state, "previewed", event.type);
      assertPreviewMatches(state, event);
      state.stage = "approval_requested";
      break;
    case "approved":
      requireStage(state, "approval_requested", event.type);
      assertPreviewMatches(state, event);
      state.stage = "approved";
      state.approvedDigest = event.digest;
      state.approvedPreviewId = event.previewId;
      break;
    case "rejected":
      requireStage(state, "approval_requested", event.type);
      assertPreviewMatches(state, event);
      state.stage = "rejected";
      state.rejectedPreviewIds = [...state.rejectedPreviewIds, event.previewId];
      break;
    case "executed_stub":
      assertCanExecute(state, event);
      state.stage = "executed_stub";
      break;
    case "reconciled":
      requireStage(state, "executed_stub", event.type);
      state.stage = "reconciled";
      break;
    case "proof_written":
      if (state.stage !== "reconciled" && state.stage !== "rejected") {
        throw new Error("Proof can only be written after reconciliation or rejection");
      }
      state.stage = "proof_written";
      state.proofPath = event.proofPath;
      state.completed = true;
      break;
    default:
      throw new Error(`Unhandled event type: ${event.type}`);
  }

  return recordEvent(state, event);
}

function recordEvent(state, event) {
  state.lastEventAt = event.at;
  state.eventCount += 1;
  return state;
}

export function assertComplete(state) {
  if (state.stage !== "proof_written" || !state.proofPath || !state.completed) {
    throw new Error("Runtime is not complete until proof is written");
  }
}

function cloneState(state) {
  return {
    ...state,
    rejectedPreviewIds: [...state.rejectedPreviewIds]
  };
}

function assertMonotonicEventTime(state, event) {
  if (state.lastEventAt && Date.parse(event.at) < Date.parse(state.lastEventAt)) {
    throw new Error(`Event time moved backwards: ${event.at} is before ${state.lastEventAt}`);
  }
}

function requireStage(state, expected, eventType) {
  if (state.stage !== expected) {
    throw new Error(`Cannot apply ${eventType} while stage is ${state.stage}; expected ${expected}`);
  }
}

function requireOneOfStages(state, expectedStages, eventType) {
  if (!expectedStages.includes(state.stage)) {
    throw new Error(`Cannot apply ${eventType} while stage is ${state.stage}; expected one of ${expectedStages.join(", ")}`);
  }
}

function assertTicketConsistency(state, event) {
  if (!state.ticketId) {
    return;
  }

  if (event.ticketId !== state.ticketId) {
    throw new Error(`Event ticketId ${event.ticketId} does not match runtime ticketId ${state.ticketId}`);
  }
}

function assertPreviewMatches(state, event) {
  checkDigest(state, event);
  if (event.previewId !== state.currentPreviewId) {
    throw new Error(`Preview mismatch: ${event.previewId} does not match ${state.currentPreviewId}`);
  }
}
