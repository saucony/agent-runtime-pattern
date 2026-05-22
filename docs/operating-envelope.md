# Operating Envelope

Runtime correctness includes the environment the runtime has to live inside.

This repository keeps the operating envelope deliberately small:

- no package downloads,
- no third-party dependencies,
- no remote CI workflow,
- no live tool calls,
- no containers,
- no browser automation,
- no external API calls,
- local Node built-ins only.

## Design Rule

A useful agent runtime should not require unlimited machine, attention, network, or credential surface area to prove its own control boundary.

The sample is intentionally plain because the point is not demo polish. The point is to show that the control loop can be inspected, replayed, tested, and redacted without increasing local supply-chain or operational risk.

## What This Proves

- The runtime can be tested without registry code.
- Proof can be regenerated locally.
- Redaction can run before publication.
- Action is represented as a stub, not a live integration.
- The artifact is small enough for a reviewer to audit quickly.
