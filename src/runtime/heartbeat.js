export const HEARTBEAT_TTL_MS = 5 * 60 * 1000;

export function parseTime(value, label = "time") {
  const ms = Date.parse(value);
  if (typeof value !== "string" || value.length !== 24 || !Number.isFinite(ms) ||
      new Date(ms).toISOString() !== value) {
    throw new Error(`${label} must be a valid timestamp in YYYY-MM-DDTHH:mm:ss.sssZ format`);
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
