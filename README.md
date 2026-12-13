# Did the agent already send the reply?

An operator approves one support reply. The worker records its intent, calls the inbox and dies before saving a receipt. On restart, **the same local log fits two different outcomes**.

| Where the worker exited | Runtime log | Replies before restart | Requests after recovery | Final replies |
| --- | --- | ---: | ---: | ---: |
| Just before the call | `opened → dispatch` | 0 | 1 | 1 |
| Just after the inbox committed | `opened → dispatch` | 1 | 2 | 1 |

The last column depends on the inbox remembering the operation key. Take that guarantee away and a blind retry produces **two replies**. This project runs both experiments with real Node process exits and an offline, file-backed inbox.

## Try it

From the repository root with Node.js 20 or newer. No install, credentials or network access.

```sh
node scripts/reply.js
```

Open [examples/replay/index.html](examples/replay/index.html) **from the checkout** in a browser. Select **Crash → Retry with key**, then **Late delivery → Compare retry**. Expand the records under either comparison. The page reads checked-in traces. The CLI recreates them in temporary directories.

```sh
node scripts/reply.js --json           # rejected history, both logs and blind retry control
node --test test/approval-binding.test.js test/delivery.test.js
node scripts/verify-public-ready.js    # full suite, trace comparison, sample proof and scans
```

## Can a retry prevent duplicates and still leave you guessing?

Yes. In [Song Xu’s November 2026 preprint, p. 8](https://arxiv.org/pdf/2611.23353v2#page=8), two configurations each recorded **zero repeated effects in 100 Linux trials** in the F4 supplement. Without reconciliation, all 100 outcomes remained ambiguous. With it, none did.

Try a local experiment that starts each recovery policy from the same lost receipt.

```sh
node scripts/compare.js
```

| Recovery from the same saved crash | Extra replies | Worker still uncertain? |
| --- | ---: | --- |
| Key retained, retry response lost again | 0 | Yes |
| Key retained, retry response saved | 0 | No |
| Key expired, stop without lookup | 0 | Yes |
| Key expired, look up the original | 0 | No |
| Key expired, blindly resend and discard response | 1 | Yes |

These are five local outcomes, one per branch. The [observer](scripts/compare.js#L19) reads both journals after each decision. A worker needs a matching receipt to resolve the case. The key alone supplies no evidence that a reply landed.

[Check the five outcomes](test/comparison.test.js#L5) · [Research context and limits](docs/reviewer-guide.md#what-the-comparison-measures)

## Two different questions

**What was approved?** The original [regression test](test/approval-binding.test.js) changes a navigation tip to “Your export was deleted.” With the same preview ID, the old reducer still reached `proof_written`. Approval now binds a [versioned tuple](src/runtime/action.js) containing the operation, revision, ticket, preview, destination, context and exact text. An edit clears authority, even if the next edit restores the original text.

**What already happened?** The [delivery loop](src/runtime/delivery.js) records an attempt before the call. A missing receipt means `unknown`. For 60 simulated seconds after the first dispatch it can repeat a keyed request. At the cutoff, or with an unkeyed inbox, it only looks up the result. An empty lookup leaves the operation unresolved because the original request could still arrive. A confirmed operation answers repeats locally.

The tradeoff is visible in [the restart tests](test/delivery.test.js). An unkeyed worker that dies just before sending can remain stuck forever. Its local history looks exactly like a lost receipt.

## Review the boundary

- [Run one incident by hand](docs/reviewer-guide.md) and inspect the two journals after each process.
- [Read the protocol and migration notes](docs/architecture.md) for the byte format, provider assumptions, failure limits and dated design references.
- [Inspect the original event fixture](examples/toy_support_triage/expected-events.jsonl) and its [stub proof](examples/toy_support_triage/sample-proof.md).

Synthetic data, one writer per directory, trusted approval input and an intact provider history. Hashes check consistency. They cannot authenticate an operator or detect a coordinated rollback. The experiment makes no exactly-once or production security guarantee.

[Security policy](SECURITY.md) · [Supply chain](docs/supply-chain-policy.md) · [Changelog](CHANGELOG.md)
