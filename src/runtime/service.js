import { actionDigest } from "./action.js";
import { journal } from "./journal.js";
import { parseTime } from "./heartbeat.js";

// Fixture time only. The first delivery starts the provider's retention clock.
export const KEY_TTL_MS = 60_000;

export function retention(mode) {
  if (mode === "keyed") return KEY_TTL_MS;
  if (mode === "unkeyed") return 0;
  throw new Error("Unknown inbox contract");
}

// A separate synthetic inbox. Each delivered record IS one visible reply.
// The service owns deduplication. A queued request can land after an empty lookup.
export function inbox(directory, mode, create = false) {
  const ttl = retention(mode);
  const log = journal(directory, "inbox", create);
  if (create) log.append({ mode, ttl });
  if (log.records[0]?.mode !== mode || log.records[0].ttl !== ttl) throw new Error("Inbox contract mismatch");

  const delivered = [];
  const pending = [];
  for (const record of log.records.slice(1)) {
    const { kind, action, revision, digest, at } = record;
    if (actionDigest(action, revision) !== digest) throw new Error("Inbox digest mismatch");
    if (mode === "keyed") {
      const expected = retainedReceipt(action.operationId, digest, at) ? "duplicate" : "delivered";
      if (kind !== expected) throw new Error("Invalid keyed inbox history");
      if (kind === "delivered") delivered.push(record);
    } else if (kind === "queued") pending.push(record);
    else if (kind === "delivered") delivered.push(record);
    else if (kind === "settled" && pending[0]?.digest === digest) {
      pending.shift();
      delivered.push(record);
    } else {
      throw new Error("Invalid inbox history");
    }
  }

  // The key cache can expire and start over. Reconciliation still checks
  // the complete delivery history, including effects from older periods.
  function retainedReceipt(operationId, digest, at) {
    const now = parseTime(at);
    const index = delivered.findLastIndex(row => row.action.operationId === operationId);
    if (index < 0) return null;
    const age = now - parseTime(delivered[index].at);
    if (age < 0) throw new Error("Inbox clock moved backwards");
    if (age >= ttl) return null;
    if (delivered[index].digest !== digest) throw new Error("Inbox conflict");
    return { operationId, digest, id: `reply-${index + 1}` };
  }

  function lookup(operationId, digest) {
    const matches = delivered.filter(row => row.action.operationId === operationId);
    if (!matches.length) return null;
    if (matches.length !== 1 || matches[0].digest !== digest) throw new Error("Inbox conflict");
    return { operationId, digest, id: `reply-${delivered.indexOf(matches[0]) + 1}` };
  }

  function send(action, revision, digest, at, delay = false) {
    if (actionDigest(action, revision) !== digest) throw new Error("Inbox digest mismatch");
    const entry = { action, revision, digest, at };
    if (mode === "keyed") {
      if (delay) throw new Error("Delay only supported for unkeyed requests");
      const existing = retainedReceipt(action.operationId, digest, at);
      if (existing) {
        log.append({ kind: "duplicate", ...entry });
        return existing;
      }
    }
    const row = { kind: delay ? "queued" : "delivered", ...entry };
    log.append(row);
    if (delay) {
      pending.push(row);
      return null;
    }
    delivered.push(row);
    return { operationId: action.operationId, digest, id: `reply-${delivered.length}` };
  }

  function settle() {
    if (!pending.length) throw new Error("No pending reply");
    const row = { ...pending.shift(), kind: "settled" };
    log.append(row);
    delivered.push(row);
  }

  return { send, lookup, settle, records: log.records, delivered, pending };
}
