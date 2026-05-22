# Publishing Checklist

This repo is publish-ready only when every item below is true.

## Local Artifact

- README explains the runtime boundary in the first screen.
- Runtime code is synthetic and does not copy private source.
- Example domain is generic support triage only.
- Sample proof is generated from replayed synthetic events.
- Tests cover valid flow, append behavior, lane classification, replay, unsafe transitions, acknowledgement boundaries, stale heartbeat, timestamp monotonicity, and completion proof.

## Security And Redaction

- `package.json` has no dependencies or dev dependencies.
- No package manager install command was required.
- No `node_modules` directory exists.
- No package lockfile exists.
- No GitHub Actions workflow exists without a separate workflow review.
- Redaction scan passes.
- Dependency artifact check passes.
- No private system names, client names, private paths, credentials, endpoints, screenshots, logs, schemas, or production identifiers are present.

## Verification Command

Run:

```bash
node scripts/verify-public-ready.js
```

The command must pass before the repo is pushed.

## Final Human Approval

Before creating a remote or pushing:

- review `README.md`,
- review `docs/reviewer-guide.md`,
- review `SECURITY_PREFLIGHT.md`,
- review `examples/toy_support_triage/sample-proof.md`,
- review `git status --short`,
- approve the remote name, repository visibility, and first commit message.
