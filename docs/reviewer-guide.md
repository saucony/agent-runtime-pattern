# Reproduce a lost receipt

Run from the repository root. The CLI uses a fixed synthetic clock. Use a new case directory for each experiment. The parent must exist. The following commands use a POSIX shell and keep the files for inspection.

```sh
lab=$(mktemp -d)
node scripts/reply.js init "$lab/a" keyed
node scripts/reply.js init "$lab/b" keyed

# Exit 86 is deliberate. Each worker stops before saving a receipt.
node scripts/reply.js run "$lab/a" intent || test "$?" -eq 86
node scripts/reply.js run "$lab/b" service || test "$?" -eq 86

cmp "$lab/a/runtime.jsonl" "$lab/b/runtime.jsonl"
node scripts/reply.js show "$lab/a"
node scripts/reply.js show "$lab/b"
```

`cmp` should be silent. Both summaries say `unknown`. The observer sees zero effects in A and one in B. The inbox files differ. The worker has no observer shortcut.

```sh
node scripts/reply.js run "$lab/a"
node scripts/reply.js run "$lab/b"
node scripts/reply.js run "$lab/b"
```

A sends for the first time. B receives the original receipt on its second request. The last command reports `already-confirmed` and leaves B at two requests and one effect. Try the `receipt` exit point in a fresh directory to stop after the receipt has been recorded.

## Let the key expire

```sh
node scripts/reply.js init "$lab/d" keyed
node scripts/reply.js run "$lab/d" service || test "$?" -eq 86
node scripts/reply.js run "$lab/d" expire
```

The first attempt was at 18:03 UTC. The last command advances to 18:04 UTC, exactly the simulated retention cutoff. Look for `expired → confirmed`, one request and a `reconciled` decision. Try the same sequence with `intent` in a new case. Recovery waits because it has no receipt and the retry window has closed. A later invocation cannot reopen the window by resetting the clock.

## Let the original arrive late

```sh
node scripts/reply.js init "$lab/c" unkeyed
node scripts/reply.js run "$lab/c" delay
node scripts/reply.js run "$lab/c"
node scripts/reply.js settle "$lab/c"
node scripts/reply.js run "$lab/c"
```

1. The inbox queues one request. The command reports a pending request.
2. The restarted worker waits. The dispatch count stays at one.
3. `settle` advances only the simulator. The observer sees one reply while the runtime still says `unknown`.
4. A positive lookup returns a matching operation and digest. The worker records the receipt without resending.

In the default [CLI demo](../scripts/scenarios.js), `blindRetry` deliberately bypasses the worker in a separate sandbox. It sends again on the same empty lookup, then lets the original land. The simulator records both effects. The [test](../test/delivery.test.js) also checks that reconciliation refuses conflicting evidence.

## Inspect the approval failure

The first test in [approval-binding.test.js](../test/approval-binding.test.js) first verifies the unchanged flow. It then edits only `previewed.diff`. Compare the failing test-only revision `d414abc` and the binding change `1f65464` in local history. To run the test against the original code without checking out an older tree, use a disposable directory.

```sh
mkdir "$lab/red"
git archive d414abc | tar -x -C "$lab/red"
(cd "$lab/red" && node --test test/approval-binding.test.js)
```

Expect one failure with `Missing expected exception`. In the current tree, `node --test test/approval-binding.test.js` passes. The edited history also appears under `edit.events` in `node scripts/reply.js --json`.

## What the comparison measures

`node scripts/compare.js --json` shows the worker and inbox event sequences. The [experiment](../scripts/compare.js#L40) copies one post-commit crash into five isolated directories. The observer counts deliveries beyond the first and checks whether the worker saved a receipt matching a delivery ID, operation and digest. The last branch deliberately bypasses the worker and drops the response. Each branch runs once. The counts describe these individual cases. They cannot estimate failure rates.

Three preprints offer useful comparisons. This exercise does not replicate their experiments, establish their guarantees or test an agent SDK.

- **What did the worker learn?** [Xu, November 2026, §VI.B](https://arxiv.org/pdf/2611.23353v2#page=8) compares a ledger and target-side deduplication with and without reconciliation. The [local comparison](../test/comparison.test.js#L5) also shows a second way to learn the outcome. A successful keyed retry can return the original receipt while the key is retained.
- **Can a worker still read after losing write access?** [Marla and Bhatnagar, October 2026, p. 2](https://arxiv.org/pdf/2610.31916#page=2) model separate permission to look up an earlier effect. Here, [expiry stops resends but permits lookup](../test/delivery.test.js#L157). That is a timing rule. If a workspace admin removes the operator’s send permission after approval, this worker has **no current external revocation check** and could still send. The simulator assumes lookup remains available. The no-lookup branch models abstention, without enforcing access rights.
- **Which call was approved?** [Akarma et al., November 2026, pp. 1–5](https://arxiv.org/pdf/2612.00103#page=1) describe a trusted gateway that checks a single-use permit for a canonical call. [Change the destination while keeping the preview ID](../test/approval-binding.test.js#L14) and the local digest check rejects the stale decision. This fixture trusts the event source and has no external permit issuer, authenticated delegation chain or gateway.

## Rebuild the walkthrough

`node scripts/build-replay.js --check` runs the incidents again and compares the generated bytes with [traces.js](../examples/replay/traces.js). Use `node scripts/build-replay.js` to refresh that fixture after intentional changes. Each frame selects prefixes of the final logs. The builder checks every prefix before writing. The browser has no recovery logic and makes no service calls.
