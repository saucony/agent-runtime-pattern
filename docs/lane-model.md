# Lane Model

The sample runtime uses one JSONL fixture for readability, but each event belongs to a logical lane.

| Lane | Event types | Authority |
|---|---|---|
| `liveness` | `heartbeat` | No action authority |
| `control` | `acknowledged` | No action authority |
| `observation` | `observed`, `researched` | No action authority |
| `recommendation` | `recommended` | No action authority |
| `authority` | `previewed`, `approval_requested`, `approved`, `rejected` | Scoped authority only after exact-preview approval |
| `action` | `executed_stub` | Local stub execution only |
| `reconciliation` | `reconciled` | No new action authority |
| `proof` | `proof_written` | Completion authority |

## Core Boundary

Communication is not permission.

A control event can prove that something was acknowledged, but it cannot authorize execution and it cannot mark work complete. Consequential action requires a current, exact-preview approval and a fresh heartbeat.

## Why This Exists

Agent systems often blur these categories:

- the model saw the instruction,
- the operator acknowledged the request,
- the model recommended an action,
- a specific action was approved,
- the action completed,
- proof was written.

This repo keeps those states separate so a reviewer can inspect where authority enters the runtime.
