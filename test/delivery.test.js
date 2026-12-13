import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { actionDigest, deliver, inspect, prepare, replayDelivery, settle } from "../src/index.js";
import { createToySupportTriageEvents } from "../src/examples/toy-support-triage.js";
import { inbox } from "../src/runtime/service.js";

const at = "2026-05-21T18:03:00.000Z";
const events = createToySupportTriageEvents().slice(0, 8);
function setup(t, mode = "keyed") {
  const root = mkdtempSync(join(tmpdir(), "reply-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const dir = join(root, "case");
  prepare(dir, events, mode);
  return dir;
}

function run(dir, stop) {
  const args = ["scripts/reply.js", "run", dir];
  if (stop) args.push(stop);
  const result = spawnSync(process.execPath, args, { encoding: "utf8" });
  assert.equal(result.status, stop ? 86 : 0, result.stderr);
  if (!stop) return JSON.parse(result.stdout);
}

for (const mode of ["keyed", "unkeyed"]) {
  for (const cut of ["intent", "service", "receipt"]) {
    test(`${mode} / process exit after ${cut}, restart twice`, t => {
      const dir = setup(t, mode);
      run(dir, cut);
      const before = inspect(dir);
      assert.equal(before.effects, cut === "intent" ? 0 : 1);
      assert.equal(before.status, cut === "receipt" ? "confirmed" : "unknown");
      const recovered = run(dir);
      const repeated = run(dir);
      const stuck = mode === "unkeyed" && cut === "intent";
      assert.equal(recovered.status, stuck ? "unknown" : "confirmed");
      assert.equal(recovered.effects, stuck ? 0 : 1);
      assert.equal(recovered.requests, stuck ? 0 : mode === "keyed" && cut === "service" ? 2 : 1);
      assert.equal(repeated.decision, stuck ? "wait" : "already-confirmed");
      assert.deepEqual(repeated.runtime, recovered.runtime);
      assert.deepEqual(repeated.inbox, recovered.inbox);
    });
  }
}

test("two indistinguishable local histories straddle the service commit", t => {
  const a = setup(t);
  const b = setup(t);
  run(a, "intent");
  run(b, "service");
  assert.deepEqual(readFileSync(join(a, "runtime.jsonl")), readFileSync(join(b, "runtime.jsonl")));
  assert.deepEqual([inspect(a).effects, inspect(b).effects], [0, 1]);
});

test("a temporarily empty lookup cannot authorize another send", t => {
  const dir = setup(t, "unkeyed");
  assert.equal(deliver(dir, at, { delay: true }), "wait");
  const initial = inspect(dir);
  assert.equal(initial.pending, 1);
  assert.equal(initial.effects, 0);
  assert.equal(run(dir).decision, "wait");
  assert.deepEqual(inspect(dir), initial);
  settle(dir);
  assert.equal(inspect(dir).status, "unknown");
  assert.equal(run(dir).decision, "reconciled");
  assert.equal(inspect(dir).requests, 1);
  assert.equal(inspect(dir).effects, 1);
});

test("negative control: a blind resend to the unkeyed simulator really would duplicate", t => {
  const dir = setup(t, "unkeyed");
  deliver(dir, at, { delay: true });
  const service = inbox(dir, "unkeyed");
  const { action, revision, digest } = service.pending[0];
  service.send(action, revision, digest, at);
  service.settle();
  assert.equal(inbox(dir, "unkeyed").delivered.length, 2);
  assert.throws(() => deliver(dir, at), /conflict/);
});

test("keyed service rejects different content under a retained operation", t => {
  const dir = setup(t);
  deliver(dir, at);
  const service = inbox(dir, "keyed");
  const other = { ...service.delivered[0].action, target: "public" };
  assert.throws(() => service.send(other, 1, actionDigest(other, 1), at), /conflict/);
  assert.equal(inspect(dir).requests, 1);
});

test("keyed recovery still checks the clock and original heartbeat before retry", t => {
  const dir = setup(t);
  assert.throws(() => deliver(dir, "2026-05-21T18:04:30.000Z", {
    checkpoint() { throw new Error("Stopped"); }
  }), /Stopped/);
  const before = inspect(dir);
  assert.throws(() => deliver(dir, "2026-05-21T18:02:59.999Z"), /backwards/);
  assert.throws(() => deliver(dir, "2026-05-21T18:05:00.001Z"), /heartbeat/);
  assert.deepEqual(inspect(dir), before);
});

test("confirmed needs a dispatch and a receipt matching the approved action", t => {
  const dir = setup(t);
  deliver(dir, at);
  const [open, attempt, confirmed] = inspect(dir).runtime;
  assert.throws(() => replayDelivery([open, confirmed]), /transition/);
  assert.throws(() => replayDelivery([open, attempt, confirmed, attempt]), /after receipt/);
  confirmed.receipt.digest = "other";
  assert.throws(() => replayDelivery([open, attempt, confirmed]), /Receipt/);
});

for (const name of ["runtime", "inbox"]) {
  test(`${name} corruption, torn tail and valid prefix rollback block recovery`, t => {
    const dir = setup(t);
    run(dir, "service");
    const path = join(dir, name + ".jsonl");
    const original = readFileSync(path, "utf8");
    for (const [changed, error] of [
      [original.replace("reply-42", "reply-99"), /chain/],
      [original.slice(0, -1), /Damaged/],
      [original.split("\n")[0] + "\n", /Stale/]
    ]) {
      writeFileSync(path, changed);
      assert.throws(() => deliver(dir, at), error);
      assert.equal(readFileSync(path, "utf8"), changed);
    }
  });
}

test("a retained marker stops a paired journal and tip rewind for an unkeyed action", t => {
  const dir = setup(t, "unkeyed");
  const paths = ["runtime.jsonl", "runtime.head"].map(name => join(dir, name));
  const old = paths.map(path => readFileSync(path));
  deliver(dir, at);
  paths.forEach((path, i) => writeFileSync(path, old[i]));
  assert.equal(inspect(dir).status, "ready");
  assert.throws(() => deliver(dir, at), { code: "EEXIST" });
  assert.equal(inspect(dir).effects, 1);
});

test("a dispatch record cannot smuggle a second destination", t => {
  const dir = setup(t);
  deliver(dir, at);
  const { runtime } = inspect(dir);
  runtime[1].target = "other";
  assert.throws(() => replayDelivery(runtime), /Unexpected/);
});

for (const [instant, expected] of [
  ["18:03:59.999", "retried"],
  ["18:04:00.000", "reconciled"],
  ["18:04:00.001", "reconciled"]
]) {
  test(`first attempt at 18:03, recovery at ${instant} with fresh heartbeat`, t => {
    const dir = setup(t);
    run(dir, "service");
    assert.equal(deliver(dir, `2026-05-21T${instant}Z`), expected);
    const result = inspect(dir);
    assert.equal(result.requests, expected === "retried" ? 2 : 1);
    assert.equal(result.effects, 1);
    assert.equal(result.status, "confirmed");
  });
}

test("a repeated attempt cannot refresh retention, even on replay", t => {
  const dir = setup(t);
  run(dir, "intent");
  assert.throws(() => deliver(dir, "2026-05-21T18:03:59.999Z", {
    checkpoint() { throw new Error("Stopped"); }
  }), /Stopped/);
  const cutoff = "2026-05-21T18:04:00.000Z";
  const { runtime } = inspect(dir);
  assert.throws(() => replayDelivery([...runtime, { ...runtime[1], at: cutoff }]), /window closed/);
  assert.equal(deliver(dir, cutoff), "wait");
  assert.equal(run(dir).decision, "wait");
  assert.equal(inspect(dir).requests, 0);
  assert.equal(inspect(dir).status, "unknown");
});

test("negative control: the same key can create a second effect after expiry", t => {
  const dir = setup(t);
  run(dir, "service");
  const service = inbox(dir, "keyed");
  const { action, revision, digest } = service.delivered[0];
  service.send(action, revision, digest, "2026-05-21T18:04:00.000Z");
  assert.equal(inbox(dir, "keyed").delivered.length, 2);
  assert.throws(() => deliver(dir, "2026-05-21T18:04:00.001Z"), /conflict/);
});

test("an expired key starts a new retention period, but lookup still sees both effects", t => {
  const dir = setup(t);
  deliver(dir, at);
  const service = inbox(dir, "keyed");
  const { action, revision, digest } = service.delivered[0];
  const second = service.send(action, revision, digest, "2026-05-21T18:04:00.000Z");
  const again = inbox(dir, "keyed").send(action, revision, digest, "2026-05-21T18:04:00.001Z");
  assert.deepEqual(again, second);
  const restored = inbox(dir, "keyed");
  assert.equal(restored.delivered.length, 2);
  assert.throws(() => restored.lookup(action.operationId, digest), /conflict/);
});
