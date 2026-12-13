import { prepare, deliver, inspect, settle } from "../src/index.js";
import { createToySupportTriageEvents } from "../src/examples/toy-support-triage.js";

const [command, directory, option, extra] = process.argv.slice(2);
const codes = ["intent", "service", "receipt"];
// Fixed instants in the synthetic clock.
const at = option === "expire" ? "2026-05-21T18:04:00.000Z" : "2026-05-21T18:03:00.000Z";

try {
  if (!command || command === "--json") {
    const { runIncidents, describe } = await import("./scenarios.js");
    const cases = runIncidents();
    console.log(command ? JSON.stringify(cases, null, 2) : describe(cases));
  } else if (directory && !extra) {
    let decision = command;
    if (command === "init" && ["keyed", "unkeyed"].includes(option)) {
      prepare(directory, createToySupportTriageEvents().slice(0, 8), option);
    } else if (command === "run" && (!option || ["delay", "expire"].includes(option) || codes.includes(option))) {
      decision = deliver(directory, at, {
        delay: option === "delay",
        checkpoint(point) {
          if (point === option) process.exit(86);
        }
      });
    } else if (command === "settle" && !option) {
      settle(directory);
    } else if (command !== "show" || option) {
      throw new Error("Invalid command or option");
    }
    console.log(JSON.stringify({ decision, ...inspect(directory) }, null, 2));
  } else {
    throw new Error("Expected command and directory");
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
