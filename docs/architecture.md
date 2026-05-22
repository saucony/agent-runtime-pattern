# Architecture

This repository models an AI agent as a small durable runtime rather than a single prompt.

The runtime has four parts:

1. An append-only event log.
2. A logical lane model that separates control, authority, action, reconciliation, and proof.
3. A state machine that replays events into current state.
4. Authority gates that prevent action unless the required proof exists.

## State Flow

```text
observed
  -> researched
  -> recommended
  -> previewed
  -> approval_requested
     -> acknowledged (optional control event, no authority)
     -> approved -> executed_stub -> reconciled -> proof_written
     -> rejected -> proof_written
```

The important boundary is between `recommended` and `approved`.

A recommendation is the agent's opinion. Acknowledgement is only a control-plane signal and does not change the runtime stage. Approval is an operator-scoped authorization for one exact preview. Execution is a stub in this repository so the pattern can be tested without network calls or live integrations.

If a preview is rejected, the rejected preview remains blocked. The runtime may create a new preview for the same ticket, but that new preview has no authority until it goes through `approval_requested` and `approved`.

## Event Log

Events are JSON objects that can be serialized as JSONL. Replaying the log reconstructs runtime state.

`appendJsonlEvent` and `appendJsonlEvents` preserve append-only write behavior for event capture. `writeJsonl` exists only for synthetic fixture/snapshot generation.

Events must be timestamp-monotonic. A later event may have the same timestamp, but it may not move runtime time backwards.

## Logical Lanes

The fixture is stored as one readable JSONL stream, but each event maps to a logical lane:

- liveness,
- control,
- observation,
- recommendation,
- authority,
- action,
- reconciliation,
- proof.

See `docs/lane-model.md`.

## Authority Gates

Execution is denied unless:

- the current stage is `approved`,
- the approved preview matches the preview being executed,
- the preview was not rejected,
- the heartbeat is fresh,
- event time has not moved backwards,
- reconciliation and proof writing happen before completion.

## Security Shape

The implementation is dependency-zero. It uses only local Node built-ins and does not install packages, call network APIs, run containers, or use third-party actions.
