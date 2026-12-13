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
  const requests = log.records.slice(1);
  for (const record of requests) {
    const { kind, action, revision, digest } = record;
    if (actionDigest(action, revision) !== digest) throw new Error("Inbox digest mismatch");
    if (kind === "queued") pending.push(record);
    else if (kind === "delivered") delivered.push(record);
    else if (kind === "settled" && pending[0]?.digest === digest) {
      pending.shift();
      delivered.push(record);
    } else if (kind !== "duplicate" || !lookup(action.operationId, digest)) {
      throw new Error("Invalid inbox history");
    }
  }

  function lookup(operationId, digest) {
    const matches = delivered.filter(row => row.action.operationId === operationId);
    if (!matches.length) return null;
    if (matches.length !== 1 || matches[0].digest !== digest) throw new Error("Inbox conflict");
    return { operationId, digest, id: `reply-${delivered.indexOf(matches[0]) + 1}` };
  }

  function send(action, revision, digest, at, delay = false) {
    if (actionDigest(action, revision) !== digest) throw new Error("Inbox digest mismatch");
    const now = parseTime(at);
    const entry = { action, revision, digest, at };
    if (mode === "keyed") {
      if (delay) throw new Error("Delay only supported for unkeyed requests");
      const prior = delivered.find(row => row.action.operationId === action.operationId);
      if (prior && now - parseTime(prior.at) < ttl) {
        const existing = lookup(action.operationId, digest);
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
