import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createToySupportTriageEvents } from "../src/examples/toy-support-triage.js";
import { replayEvents } from "../src/index.js";

for (const TZ of ["UTC", "America/Los_Angeles", "Asia/Tokyo"]) {
  test(`canonical replay in ${TZ}`, () => {
    const child = spawnSync(process.execPath, ["--input-type=module", "-e", `
      import assert from "node:assert/strict";
      import { createToySupportTriageEvents } from "./src/examples/toy-support-triage.js";
      import { replayEvents } from "./src/index.js";
      const events = createToySupportTriageEvents();
      assert.ok(replayEvents(events).completed);
      events[8].at = events[8].at.slice(0, -1);
      assert.throws(() => replayEvents(events), /valid timestamp/);
      for (const day of ["2026-02-30", "2025-02-29", "2024-02-29"]) {
        const dated = createToySupportTriageEvents().map(e => ({ ...e, at: day + e.at.slice(10) }));
        if (day === "2024-02-29") assert.ok(replayEvents(dated).completed);
        else assert.throws(() => replayEvents(dated), /valid timestamp/);
      }
    `], { env: { TZ }, encoding: "utf8" });
    assert.equal(child.status, 0, child.stderr);
  });
}

test("heartbeat is valid for exactly five minutes inclusive", () => {
  const events = createToySupportTriageEvents().slice(0, 9);
  events[8].at = "2026-05-21T18:05:00.000Z";
  assert.equal(replayEvents(events).stage, "executed_stub");
  events[8].at = "2026-05-21T18:05:00.001Z";
  assert.throws(() => replayEvents(events), /heartbeat/);
});
