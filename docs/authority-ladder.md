# Authority Ladder

The runtime separates agent reasoning from operator authority.

| Stage or event | Meaning | Authority level |
|---|---|---|
| `observed` | The system noticed an input. | No action authority |
| `researched` | The system gathered context. | No action authority |
| `recommended` | The system proposed what should happen. | No action authority |
| `previewed` | The system produced the exact action preview. | No action authority |
| `approval_requested` | The operator is asked to approve one preview. | No action authority |
| `acknowledged` | A control signal says the preview was seen. | No action authority |
| `approved` | The operator approved one exact preview. | Scoped action authority |
| `executed_stub` | The approved action was simulated locally. | No external authority in this repo |
| `reconciled` | The action result was checked against expectation. | No new action authority |
| `proof_written` | Evidence was written. | Completion authority |

## Core Rule

Acknowledgement is not completion.

Acknowledgement is not permission.

Recommendation is not permission.

Approval is scoped to one exact preview.

The stub requires a proof event with a path. The separate [delivery protocol](architecture.md) requires a matching receipt for confirmation.
