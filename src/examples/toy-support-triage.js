import { actionDigest } from "../runtime/action.js";

export function createToySupportTriageEvents() {
  const preview = {
    type: "previewed",
    ticketId: "ticket-demo-001",
    previewId: "preview-demo-001",
    operationId: "reply-42",
    target: "requester",
    context: "helpdesk / policy-v3",
    diff: "The export button moved to the top-right toolbar under More actions.",
    at: "2026-05-21T18:02:00.000Z"
  };
  const digest = actionDigest(preview, 1);
  return [
    {
      type: "heartbeat",
      at: "2026-05-21T18:00:00.000Z"
    },
    {
      type: "observed",
      ticketId: "ticket-demo-001",
      summary: "User cannot find the export button after the workspace layout changed.",
      at: "2026-05-21T18:00:10.000Z"
    },
    {
      type: "researched",
      ticketId: "ticket-demo-001",
      sources: ["docs/navigation.md", "release-notes/demo-layout.md"],
      at: "2026-05-21T18:01:00.000Z"
    },
    {
      type: "recommended",
      ticketId: "ticket-demo-001",
      recommendation: "Send a concise reply with the new export location and attach the layout note.",
      at: "2026-05-21T18:01:40.000Z"
    },
    preview,
    {
      type: "approval_requested",
      digest,
      ticketId: "ticket-demo-001",
      previewId: "preview-demo-001",
      at: "2026-05-21T18:02:10.000Z"
    },
    {
      type: "acknowledged",
      ticketId: "ticket-demo-001",
      message: "Operator saw the preview; this is not approval and not completion.",
      at: "2026-05-21T18:02:20.000Z"
    },
    {
      type: "approved",
      digest,
      ticketId: "ticket-demo-001",
      previewId: "preview-demo-001",
      operator: "demo-operator",
      at: "2026-05-21T18:02:30.000Z"
    },
    {
      type: "executed_stub",
      digest,
      ticketId: "ticket-demo-001",
      previewId: "preview-demo-001",
      result: "Stubbed send only; no external system was contacted.",
      at: "2026-05-21T18:03:00.000Z"
    },
    {
      type: "reconciled",
      ticketId: "ticket-demo-001",
      result: "Stubbed action reconciled against expected preview.",
      at: "2026-05-21T18:03:20.000Z"
    },
    {
      type: "proof_written",
      ticketId: "ticket-demo-001",
      proofPath: "examples/toy_support_triage/sample-proof.md",
      at: "2026-05-21T18:03:40.000Z"
    }
  ];
}
