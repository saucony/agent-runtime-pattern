# Sample Proof

Ticket: `ticket-demo-001`

Final stage: `proof_written`

Event count: `11`

Approved preview: `preview-demo-001`

Result:

- Synthetic support-triage action reached `proof_written`.
- Acknowledgement was recorded at `2026-05-21T18:02:20.000Z`, but did not grant action authority.
- Operator `demo-operator` approved only preview `preview-demo-001`.
- Execution result: Stubbed send only; no external system was contacted.
- Replay reconstructs the final state from the event stream.
- The stub checks a proof path in the event stream. This script writes the file.

Evidence:

- Event stream is append-only JSONL.
- Logical lanes separate liveness, control, observation, recommendation, authority, action, reconciliation, and proof.
- Approval binds reply, destination, context and revision via e27098653538611498060c5159d3d5f2c7189f15331b634bf2252e564925663c.
- Execution is a local stub only.
- No live tool, API, browser, or external system is contacted.
- Tests reject execution before approval, acknowledgement-as-approval, mismatched preview execution, stale heartbeat execution, rejected preview execution, timestamp rollback, and completion without proof.

Public-safety note:

- The ticket, operator, sources, preview, and proof are synthetic.
- No client data, credentials, private paths, production identifiers, private schemas, or live operational data are included.
