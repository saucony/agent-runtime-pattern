# Changelog

## 0.2.0

- Bind a versioned support reply and revision to approval. Edits revoke authority.
- Require exact event fields and canonical UTC timestamps. Old ID-only histories require fresh review. See [migration notes](docs/architecture.md).
- Add a local inbox, separate journals, finite key retention, delayed replies and recovery across process exits.
- Add a CLI, offline trace comparison, corruption tests and negative controls for duplicate delivery.

## 0.1.0

- Added dependency-zero runtime modules for event logs, state replay, authority gates, liveness checks, logical lanes, and event validation.
- Added synthetic support-triage fixture and generated sample proof.
- Added tests for valid flow, append-only capture, replay, lane classification, unsafe transitions, stale heartbeat, timestamp monotonicity, acknowledgement boundaries, and completion proof.
- Added public-ready verification with redaction and dependency-artifact checks.
- Added architecture, authority, lane-model, operating-envelope, workorder, evidence, security, and supply-chain docs.
