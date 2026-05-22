# agent-runtime-pattern

A dependency-zero reference pattern for durable AI-agent runtimes: append-only event logs, authority-gated transitions, validation-before-action, heartbeat/liveness, replayable state, and proof artifacts.

This repository uses only synthetic examples. It contains no client code, private schemas, credentials, deployment details, private integrations, or live operational data.

## Why This Exists

Most agent demos show the happy path: a model decides, a tool runs, and the UI says done.

This repo focuses on the control boundary instead:

- observation is not permission,
- recommendation is not permission,
- approval is scoped to one exact preview,
- execution is blocked when liveness is stale,
- completion requires proof.

## Supply Chain Posture

This repo intentionally has no third-party dependencies.

Do not run package-manager install commands to use it. The local verification path uses the already-present Node.js runtime and built-in modules only.

```bash
node scripts/verify-public-ready.js
```

See:

- `SECURITY_PREFLIGHT.md`
- `SECURITY.md`
- `PUBLISHING_CHECKLIST.md`
- `docs/supply-chain-policy.md`
- `docs/download-decision-log.md`

## Runtime Flow

```text
observed
  -> researched
  -> recommended
  -> previewed
  -> approval_requested
  -> approved or rejected
  -> executed_stub
  -> reconciled
  -> proof_written
```

## What The Tests Prove

- Valid flow reaches `proof_written`.
- Execution before approval fails.
- Approval for one preview cannot execute a different preview.
- Stale heartbeat blocks execution.
- Rejected preview cannot execute.
- A replacement preview after rejection requires a new approval.
- Replay reconstructs final state.
- Completion without proof fails.

## Files To Read First

- `docs/architecture.md`
- `docs/reviewer-guide.md`
- `docs/authority-ladder.md`
- `docs/workorder-template.md`
- `docs/evidence-checklist.md`
- `examples/toy_support_triage/sample-proof.md`

## Run It

```bash
node --test
node scripts/generate-sample-proof.js
node scripts/verify-public-ready.js
```

These commands use Node built-ins only. They do not install packages, contact registries, call APIs, or run live integrations.

## What This Deliberately Omits

- Live tool calls.
- API keys.
- Registry dependencies.
- CI workflows.
- Browser extensions.
- Containers.
- Private system details.

The point is not to make an impressive app shell. The point is to show a small, inspectable runtime boundary that refuses unsafe action.
