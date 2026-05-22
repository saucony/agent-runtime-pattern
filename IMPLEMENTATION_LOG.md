# Implementation Log

## 2026-05-21 - Setup

- Created the local repository directory.
- Boundary: this repository must be public-safe and synthetic.
- Non-goals: no GitHub push, no private source copying, no live integrations, no client data.
- Runtime choice: dependency-zero JavaScript modules with Node's built-in test runner for verification.

## 2026-05-21 - Security Guardrail Revision

- User paused implementation and set a stronger requirement: on-device security and supply-chain risk are the main guardrail.
- New default: no `npm install`, no `npx`, no PyPI, no package downloads, no remote fetches, no GitHub interaction, and no third-party dependencies unless explicitly approved after a security review.
- Revised implementation target: dependency-zero local artifact using only already-present OS/Node capabilities.
- Work split for this pass: approximately 90% security preflight and 10% implementation scaffold.

## 2026-05-21 - Security Preflight Docs Added

- Added `SECURITY_PREFLIGHT.md` with current incident-informed threat model and local build decision.
- Added `SECURITY.md`.
- Added `docs/supply-chain-policy.md`.
- Added `docs/redaction-policy.md`.
- Added `docs/dependency-review-template.md`.
- Added `docs/download-decision-log.md`.
- Decision recorded: initial artifact remains dependency-zero; any future dependency requires written review and explicit approval.

## 2026-05-21 - Dependency-Zero Scaffold Added

- Added dependency-free ESM runtime modules under `src/runtime`.
- Added synthetic support-triage event fixture under `src/examples`.
- Added Node built-in tests under `test`.
- Added local verification scripts under `scripts`.
- Added README, architecture docs, authority ladder, workorder template, evidence checklist, sample JSONL, and sample proof.
- No package installation was performed.

## 2026-05-21 - Publish-Readiness Pass

- Added `PUBLISHING_CHECKLIST.md`.
- Added deterministic proof generation with `scripts/generate-sample-proof.js`.
- Added one-command verification with `scripts/verify-public-ready.js`.
- Added fixture parity test for the checked-in JSONL event stream.
- Added rejected-preview revision behavior: a rejected preview stays blocked, and any replacement preview must go through approval again.
- Added `docs/reviewer-guide.md` for fast reviewer orientation.
- Added validator tests for unsupported event types, missing fields, invalid timestamps, and malformed sources.
- Strengthened redaction scanning for private source-family names without embedding those names as literals in public prose.
- Still no package installation, registry access, GitHub remote creation, or live integration.

## 2026-05-21 - Cross-Exam Corrections

- Fixed the append-only concept by adding `appendJsonlEvent` and `appendJsonlEvents`.
- Added a public-safe logical lane model with `src/runtime/lanes.js` and `docs/lane-model.md`.
- Added `acknowledged` as a control event that has no action or completion authority.
- Added timestamp-monotonic state-machine enforcement.
- Added operating-envelope documentation to reflect bounded local runtime discipline.
- Added tests for append behavior, lane classification, acknowledgement boundaries, and timestamp rollback.
- Clarified that acknowledgement is an optional control event, not a runtime stage transition.
- Regenerated sample proof from the revised event stream.
