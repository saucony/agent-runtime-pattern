# Architecture

This repository models an AI agent as a small durable runtime rather than a single prompt.

The runtime has three parts:

1. An append-only event log.
2. A state machine that replays events into current state.
3. Authority gates that prevent action unless the required proof exists.

## State Flow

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

The important boundary is between `recommended` and `approved`.

A recommendation is the agent's opinion. Approval is an operator-scoped authorization for one exact preview. Execution is a stub in this repository so the pattern can be tested without network calls or live integrations.

If a preview is rejected, the rejected preview remains blocked. The runtime may create a new preview for the same ticket, but that new preview has no authority until it goes through `approval_requested` and `approved`.

## Event Log

Events are JSON objects that can be serialized as JSONL. Replaying the log reconstructs runtime state.

## Authority Gates

Execution is denied unless:

- the current stage is `approved`,
- the approved preview matches the preview being executed,
- the preview was not rejected,
- the heartbeat is fresh,
- reconciliation and proof writing happen before completion.

## Security Shape

The implementation is dependency-zero. It uses only local Node built-ins and does not install packages, call network APIs, run containers, or use third-party actions.
