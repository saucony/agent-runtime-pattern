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
