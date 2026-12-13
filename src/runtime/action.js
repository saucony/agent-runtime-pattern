import { createHash } from "node:crypto";

// Fixed-order, versioned JSON tuple. No implicit defaults or string normalization.
export const ACTION_FIELDS = Object.freeze([
  "operationId", "ticketId", "previewId", "target", "context", "diff"
]);

export function actionFrom(preview) {
  return Object.freeze(Object.fromEntries(ACTION_FIELDS.map(field => {
    const value = preview[field];
    if (typeof value !== "string" || !value.trim()) {
      throw new Error(`${field} must be a non-empty string`);
    }
    return [field, value];
  })));
}

export function actionDigest(preview, revision) {
  if (!Number.isSafeInteger(revision) || revision < 1) throw new Error("Invalid revision");
  const action = actionFrom(preview);
  const bytes = JSON.stringify(["support.reply/v1", revision, ...Object.values(action)]);
  return createHash("sha256").update(bytes, "utf8").digest("hex");
}

export function checkDigest(state, event) {
  if (event.digest !== actionDigest(state.action, state.revision)) {
    throw new Error("Action digest mismatch: review this revision again");
  }
}
