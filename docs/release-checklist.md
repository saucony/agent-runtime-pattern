# Release Checklist

Use this checklist before changing release posture, adding dependencies, adding automation, or publishing a package.

## Local Verification

Run:

```bash
node scripts/verify-public-ready.js
```

Expected result:

- tests pass,
- offline traces match a new process run,
- sample proof regenerates,
- redaction scan passes,
- dependency artifact check passes.

## Artifact Review

- README still explains the runtime boundary in the first screen.
- Examples remain synthetic.
- No client data, private paths, credentials, production identifiers, screenshots, logs, or private schemas are present.
- Runtime code remains small enough for a reviewer to inspect quickly.
- Any new claim is backed by code, tests, docs, or generated proof.

## Dependency Review

- `package.json` has no dependencies or dev dependencies unless a dependency review has been written.
- No package lockfile exists unless dependency policy changes.
- No `node_modules` directory is committed.
- No remote CI workflow exists unless a workflow security review has been written.

## Public-Safety Review

- Redaction scan passes.
- Private mechanism details are not present.
- The repo remains a synthetic reference pattern, not a disclosure of private systems.
