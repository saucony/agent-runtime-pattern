# Approval and delivery are separate decisions

The operator reviews one synthetic support reply. A worker can die at any point around a send. We can reconstruct what the operator approved and what the worker recorded. Whether the inbox accepted the reply is a separate fact.

## Bind a revision

[The reducer](../src/runtime/state-machine.js) snapshots six string fields on each `previewed` event, increments a revision counter starting at one and clears previous approval. A new preview can replace a pending or approved draft before dispatch. Rejected preview IDs stay blocked. Acknowledgement never grants authority.

[The digest](../src/runtime/action.js) is SHA-256, lowercase hex, over UTF-8 bytes of JavaScript `JSON.stringify` applied to this fixed-order array, with no trailing newline.

```text
["support.reply/v1", revision, operationId, ticketId, previewId, target, context, diff]
```

- `operationId` identifies the logical request across attempts. Assign a different one for every independent action, even with identical text and preview ID. The fixture uses `reply-42` in isolated universes.
- `revision` distinguishes an edit followed by an undo. It never resets within a history.
- `target` names the destination. `context` captures the workspace and policy revision. `diff` is the exact reply. Whitespace and Unicode differences survive. The tuple avoids object key ordering and delimiter collisions.

The request, decision and stub execution carry the digest. Replay recomputes it from the snapshot. The durable worker accepts only an approved history, locks that snapshot at preparation and sends from it. There is no separate caller-supplied payload. Correct operation IDs, the operator identity, the selected inbox contract, the clock and the completeness of the supplied context are trusted inputs. The code cannot detect a policy change outside the recorded context. A digest alone cannot authenticate a decision.

## The crash window

```text
runtime journal                        inbox journal
opened (approval history, mode, TTL)
dispatch  ───────────────────────────► delivered or queued
          ◄──── receipt can be lost ──
confirmed (operation, digest, receipt ID)
```

A first attempt creates a single-use marker, then syncs `dispatch` **before** calling the simulator. [Recovery](../src/runtime/delivery.js) reads the runtime journal from scratch. Every permitted send also requires a heartbeat no older than five minutes, inclusive. A read-only lookup can reconcile a result without permission to send.

| Replayed evidence | Next action |
| --- | --- |
| Approved, no attempt | Validate and record first attempt |
| Attempt, no receipt, retained key | Retry the exact operation and digest within the window |
| Attempt, no receipt, unkeyed or expired | Look up only. Wait on an empty result. Stop on conflict |
| Matching receipt | Return locally without another send |

[The inbox](../src/runtime/service.js) records each request. A delivery is one visible effect. The keyed fixture treats an identical request as a duplicate for **60 simulated seconds** from delivery. A different digest for the same retained key raises a conflict. The worker starts its shorter or equal window at the **first dispatch**. Repeated attempts cannot extend it. At or beyond the cutoff, it records `expired` before lookup. The inbox keeps positive delivery history even after deduplication expires.

The fixture uses one logical clock and synchronous keyed sends with zero transit time. The 60-second value makes key expiry observable while the heartbeat is still fresh. It is a test parameter. In a real system a delayed request could cross the provider deadline in transit. Unknown retention, unbounded delivery delay or an unreliable clock would invalidate this retry rule. A safe fallback here is lookup only.

An unkeyed request can queue, return no receipt and land later. The worker cannot infer final absence. A crash just before sending can therefore leave a case stuck forever. The deliberate blind retry in [the control](../scripts/scenarios.js) demonstrates the alternative cost.

## What survives replay

- `replayDelivery(records)` is pure. It reports `ready`, `unknown` or `confirmed` from the runtime records. Confirmation means a matching receipt was recorded. A dispatch counts an attempt that may never have reached the provider.
- `inspect(directory)` is an observer. It also opens the separate inbox journal, cross-checks a recorded receipt and counts requests, pending work and effects. The recovery policy sees only send responses and lookup results.
- [Each journal](../src/runtime/journal.js) links records with SHA-256 and stores its latest hash separately. An append syncs the line then the tip. Damaged bytes, missing files, torn tails, reordered records and prefix truncation against a retained tip stop recovery. A crash between writes can require manual repair. There is no automatic truncation.
- One trusted directory holds one operation and has one writer at a time. The exclusive `dispatch.once` marker blocks a second first attempt after a pre-dispatch journal and tip restore, provided the marker survives. A crash between marker creation and the first append can strand the case. Restoring both a log and its tip can hide history. A coordinated rollback, a forged chain, loss of provider state or a copied directory can defeat the assumptions.
- Tests exercise process exits at application boundaries. They do not simulate storage hardware failure, directory entry loss on power failure, concurrent writers or adversarial files. No external delivery is claimed.

## API migration from 0.1

All original exports remain. Use JSON data with exactly the [declared fields](../src/runtime/validator.js) and UTC timestamps in `YYYY-MM-DDTHH:mm:ss.sssZ` form. Old ID-only approvals cannot be upgraded by hashing whatever text happens to be present. Rebuild the preview and obtain a fresh decision. See [the updated fixture](../src/examples/toy-support-triage.js).

The original flow still runs through `executed_stub → reconciled → proof_written` or `rejected → proof_written`. Its `assertComplete` checks a recorded proof path. [The generator](../scripts/generate-sample-proof.js) writes the sample file. The plain JSONL helpers remain for fixtures. The delivery branch uses the stricter journals and ends at a receipt, independently of that stub.

## Why test these cases?

These are design inputs, not benchmarks or claims about currently released SDKs.

- [LangGraph #9185](https://github.com/langchain-ai/langgraph/issues/9185) documents a repeated effect on resume. On October 16, 2026, a contributor explained why a failed node runs again. [OpenAI Agents Python #5409](https://github.com/openai/openai-agents-python/issues/5409) describes a similar gap after approval and led to [a documentation change on October 26](https://github.com/openai/openai-agents-python/pull/5424).
- [OpenAI Agents Python #5413](https://github.com/openai/openai-agents-python/issues/5413), filed October 24, 2026, reports reuse of a call ID with identical arguments across runs. This motivates a distinct operation identity. [Agents JS #2940](https://github.com/openai/openai-agents-js/pull/2940), merged December 12, 2026, illustrates why alternate execution paths should share the same approval policy.
- [Stripe’s API v1 reference](https://docs.stripe.com/api/idempotent_requests?lang=node) gives a concrete example of finite idempotency retention. Reusing a removed key can start a new request. This simulator uses its own timing and semantics.
