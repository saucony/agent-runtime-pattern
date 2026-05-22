export const HEARTBEAT_TTL_MS = 5 * 60 * 1000;

export function parseTime(value, label = "time") {
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) {
    throw new Error(`Invalid ${label}: ${value}`);
  }
  return ms;
}

export function isHeartbeatFresh(lastHeartbeatAt, now, ttlMs = HEARTBEAT_TTL_MS) {
  if (!lastHeartbeatAt) {
    return false;
  }

  const last = parseTime(lastHeartbeatAt, "lastHeartbeatAt");
  const current = parseTime(now, "now");
  return current >= last && current - last <= ttlMs;
}
