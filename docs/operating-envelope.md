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

The offline viewer reads synthetic traces from the checkout. The CLI uses isolated temporary directories by default and starts local Node processes to reproduce restarts.

## What This Proves

- The runtime can be tested without registry code.
- Proof can be regenerated locally.
- Redaction can run before publication.
- Actions run against a file-backed simulator or the original stub.
- The artifact is small enough for a reviewer to audit quickly.
