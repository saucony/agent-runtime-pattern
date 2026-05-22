# Reviewer Guide

This repository is meant to be inspected quickly.

## Thirty-Second Read

Read:

- `README.md`
- `examples/toy_support_triage/sample-proof.md`

The core signal is that agent action is modeled as a durable runtime boundary, not as an unstructured prompt chain.

## Five-Minute Verification

Run:

```bash
node scripts/verify-public-ready.js
```

This proves:

- tests pass with Node built-ins,
- sample proof can be regenerated,
- redaction scan passes,
- dependency artifact check passes.

## Design Signals

- Event history is append-only and replayable.
- Logical lanes separate liveness, control, observation, recommendation, authority, action, reconciliation, and proof.
- Acknowledgement does not imply permission or completion.
- Recommendation does not imply permission.
- Approval is scoped to one exact preview.
- Rejected previews cannot execute.
- A new preview after rejection must be separately approved.
- Stale heartbeat blocks execution.
- Event timestamps cannot move backwards.
- Completion requires proof.

## Security Signals

- No third-party dependencies.
- No install command required.
- No remote CI workflow.
- No live integration.
- No private source, schema, endpoint, credential, or runtime log.
