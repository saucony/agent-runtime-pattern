# Download Decision Log

Date: 2026-05-21

Default: deny.

This log records packages/tools that would normally be convenient, but were not downloaded because the current risk model prioritizes on-device safety over polish.

| Candidate | Normal reason to use | Decision | Security rationale | Local replacement |
|---|---|---|---|---|
| `typescript` | Compile `.ts` source | Denied for initial artifact | Requires npm registry download and transitive trust during active supply-chain incident window | Plain ESM JavaScript with JSDoc-style naming |
| `tsx` | Run TypeScript directly | Denied | Requires npm registry download and runtime loader trust | Native Node ESM |
| `vitest` | Test runner | Denied | Requires npm registry download and many transitive dependencies | `node:test` and `node:assert/strict` |
| `eslint` | Static linting | Denied | Requires npm registry download and plugin/transitive trust | Small codebase, direct review, tests |
| `prettier` | Formatting | Denied | Requires npm registry download | Manual formatting |
| `markdownlint` | Markdown checks | Denied | Requires npm registry download | Manual review |
| GitHub Actions | CI verification | Denied for local build | Adds privileged workflow surface and third-party action risk unless reviewed | Local `node --test` and scan scripts |
| Docker image | Isolated runtime | Denied | Requires image provenance review and daemon attack-surface consideration | Local Node built-ins |
| PyPI tooling | Alternative scripts | Denied | No Python package is needed | Node built-ins |

## Current Approved Download Set

None.

## Current Approved Third-Party Dependency Set

None.

## Reconsideration Criteria

A dependency can be reconsidered only if:

- it is necessary for a capability that cannot be implemented with local built-ins,
- the user explicitly approves it,
- `docs/dependency-review-template.md` is completed,
- install-time script behavior is reviewed,
- transitive dependency count is known,
- publisher identity and recent compromise history are reviewed,
- rollback plan is documented.
