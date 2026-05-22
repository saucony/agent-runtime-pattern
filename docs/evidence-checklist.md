# Evidence Checklist

Before calling work complete:

- Tests passed with `node --test`.
- Sample proof regenerated with `node scripts/generate-sample-proof.js`.
- Redaction scan passed with `node scripts/redaction-scan.js`.
- Dependency artifact check passed with `node scripts/no-dependency-install-artifacts.js`.
- End-to-end public-ready check passed with `node scripts/verify-public-ready.js`.
- No `node_modules` directory exists.
- No lockfile exists.
- `package.json` has no dependencies or dev dependencies.
- No GitHub Actions workflow exists without separate review.
- No private source code was copied.
- No live integration was called.
- Sample proof exists under `examples/toy_support_triage/sample-proof.md`.
- Replay reconstructs the final state from the event stream.
- Acknowledgement is verified as non-authorizing.
- Post-completion acknowledgement is rejected.
- Logical lane classification is verified.
- Event timestamp monotonicity is verified.
