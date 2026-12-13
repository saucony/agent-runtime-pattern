import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";

test("a duplicate-free inbox can coexist with an unresolved worker", () => {
  const result = spawnSync(process.execPath, ["scripts/compare.js", "--json"], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  const rows = JSON.parse(result.stdout);
  const [lost, saved, stopped, reconciled, blind] = rows;
  assert.deepEqual(rows.map(r => [r.requests, r.extraReplies, r.unresolved]), [
    [2, 0, 1], [2, 0, 0], [1, 0, 1], [1, 0, 0], [2, 1, 1]
  ]);
  assert.deepEqual(lost.inbox, ["delivered", "duplicate"]);
  assert.deepEqual(saved.inbox, lost.inbox);
  assert.deepEqual(saved.worker, [...lost.worker, "confirmed"]);
  assert.deepEqual(stopped.inbox, ["delivered"]);
  assert.deepEqual(reconciled.inbox, stopped.inbox);
  assert.deepEqual(reconciled.worker, [...stopped.worker, "expired", "confirmed"]);
  assert.deepEqual(blind.inbox, ["delivered", "delivered"]);
  assert.equal(lost.at, saved.at);
  assert.equal(Date.parse(stopped.at) - Date.parse(lost.at), 60_000);
  assert.equal(stopped.at, reconciled.at);
  assert.equal(stopped.at, blind.at);
});
