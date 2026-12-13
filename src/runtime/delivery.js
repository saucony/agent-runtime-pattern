import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { assertCanExecute } from "./authority-gate.js";
import { journal } from "./journal.js";
import { replayEvents } from "./replay.js";
import { inbox } from "./service.js";
import { parseTime } from "./heartbeat.js";

export function prepare(directory, events, mode) {
  if (!["keyed", "unkeyed"].includes(mode)) throw new Error("Unknown inbox contract");
  const state = replayEvents(events);
  if (state.stage !== "approved") throw new Error("Expected an approved history");
  mkdirSync(directory);
  inbox(directory, mode, true);
  journal(directory, "runtime", true).append({ kind: "opened", mode, events });
}

function validateAttempt(state, attempt, lastAt) {
  if (parseTime(attempt.at) < parseTime(lastAt)) throw new Error("Clock moved backwards");
  assertCanExecute(state, attempt);
}

function checkReceipt(state, receipt) {
  if (receipt?.operationId !== state.action.operationId ||
      receipt.digest !== state.approvedDigest || typeof receipt.id !== "string" ||
      !/^reply-[1-9]\d*$/.test(receipt.id)) {
    throw new Error("Receipt does not match approved action");
  }
}

// Pure replay has no access to inbox state. Unknown includes both sides
// of the dispatch boundary, even if the observer can see a delivered reply.
export function replayDelivery(records) {
  const [opened, ...rest] = records;
  if (opened?.kind !== "opened" || !["keyed", "unkeyed"].includes(opened.mode)) {
    throw new Error("Expected a delivery history");
  }
  const { mode, events } = opened;
  const state = replayEvents(events);
  if (state.stage !== "approved") throw new Error("Expected an approved history");
  let lastAt = state.lastEventAt;
  let attempts = 0;
  let receipt = null;
  for (const row of rest) {
    if (receipt) throw new Error("Record after receipt");
    if (row.kind === "dispatch" && (!attempts || mode === "keyed")) {
      validateAttempt(state, row, lastAt);
      lastAt = row.at;
      attempts++;
    } else if (row.kind === "confirmed" && attempts) {
      checkReceipt(state, row.receipt);
      receipt = row.receipt;
    } else {
      throw new Error("Invalid delivery transition");
    }
  }
  const status = receipt ? "confirmed" : attempts ? "unknown" : "ready";
  return { status, mode, attempts, receipt, state, lastAt };
}

export function deliver(directory, at, { delay = false, checkpoint = () => {} } = {}) {
  const log = journal(directory, "runtime");
  const { status, mode, state, lastAt, receipt } = replayDelivery(log.records);
  if (receipt) return "already-confirmed";
  if (delay && mode !== "unkeyed") throw new Error("Delay requires unkeyed mode");
  const service = inbox(directory, mode);
  const { action, revision, approvedDigest: digest } = state;
  const { operationId, ticketId, previewId } = action;
  let result;
  let decision;
  if (status === "unknown" && mode === "unkeyed") {
    result = service.lookup(operationId, digest);
    if (!result) return "wait";
    decision = "reconciled";
  } else {
    const attempt = { kind: "dispatch", ticketId, previewId, digest, at };
    validateAttempt(state, attempt, lastAt);
    if (mode === "unkeyed") {
      // A retained single-use marker also blocks a restored pre-dispatch
      // journal + tip. A crash before the append can strand this case.
      writeFileSync(join(directory, "dispatch.once"), digest, { flag: "wx", mode: 0o600 });
    }
    log.append(attempt);
    checkpoint("intent");
    result = service.send(action, revision, digest, delay);
    checkpoint("service");
    if (!result) return "wait";
    decision = status === "ready" ? "sent" : "retried";
  }
  checkReceipt(state, result);
  log.append({ kind: "confirmed", receipt: result });
  checkpoint("receipt");
  return decision;
}

// Observer only. Recovery must never take a shortcut through this view.
export function inspect(directory) {
  const runtime = journal(directory, "runtime").records;
  const { status, mode, attempts, receipt, state } = replayDelivery(runtime);
  const service = inbox(directory, mode);
  const observed = service.lookup(state.action.operationId, state.approvedDigest);
  if (receipt && receipt.id !== observed?.id) throw new Error("Receipt missing from inbox");
  return {
    status, mode, attempts, receipt,
    requests: service.records.slice(1).filter(row => row.kind !== "settled").length,
    effects: service.delivered.length, pending: service.pending.length,
    runtime, inbox: service.records
  };
}

export function settle(directory) {
  const { mode } = replayDelivery(journal(directory, "runtime").records);
  inbox(directory, mode).settle();
}
