# Security Policy

## Security Posture

This repository is intentionally dependency-zero for its initial release.

It uses only local Node.js built-ins and does not require:

- npm package installation,
- PyPI package installation,
- third-party CLI tools,
- GitHub Actions,
- containers,
- browser extensions,
- live API keys,
- network calls.

## Reporting Issues

For public release, use GitHub Security Advisories if the repository is published on GitHub. Until then, keep reports local and do not attach private system paths, credentials, or client data.

## Dependency Policy

No dependency may be added without a written security review. See `docs/supply-chain-policy.md`.

## Data Policy

The repository uses synthetic examples only. It must not include client data, private source snippets, real schemas, production logs, account data, private deployment details, or credential material.

## Local Execution

Expected local commands:

```bash
node --test
node scripts/redaction-scan.js
```

Both commands use only local files and Node built-ins.
