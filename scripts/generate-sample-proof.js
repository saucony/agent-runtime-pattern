import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createToySupportTriageEvents } from "../src/examples/toy-support-triage.js";
import { assertComplete } from "../src/runtime/state-machine.js";
import { replayEvents } from "../src/runtime/replay.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PROOF_PATH = join(ROOT, "examples", "toy_support_triage", "sample-proof.md");

const events = createToySupportTriageEvents();
const state = replayEvents(events);
assertComplete(state);

const executed = events.find((event) => event.type === "executed_stub");
const approved = events.find((event) => event.type === "approved");
const proof = [
  "# Sample Proof",
  "",
  `Ticket: \`${state.ticketId}\``,
  "",
  `Final stage: \`${state.stage}\``,
  "",
  `Event count: \`${state.eventCount}\``,
  "",
  `Approved preview: \`${state.approvedPreviewId}\``,
  "",
  "Result:",
  "",
  "- Synthetic support-triage action reached `proof_written`.",
  `- Operator \`${approved.operator}\` approved only preview \`${approved.previewId}\`.`,
  `- Execution result: ${executed.result}`,
  "- Replay reconstructs the final state from the event stream.",
  "- Completion is not accepted until proof exists.",
  "",
  "Evidence:",
  "",
  "- Event stream is append-only JSONL.",
  "- Approval is scoped to one preview ID.",
  "- Execution is a local stub only.",
  "- No live tool, API, browser, or external system is contacted.",
  "- Tests reject execution before approval, mismatched preview execution, stale heartbeat execution, rejected preview execution, and completion without proof.",
  "",
  "Public-safety note:",
  "",
  "- The ticket, operator, sources, preview, and proof are synthetic.",
  "- No client data, credentials, private paths, production identifiers, private schemas, or live operational data are included.",
  ""
].join("\n");

await writeFile(PROOF_PATH, proof, "utf8");
console.log("Sample proof generated.");
