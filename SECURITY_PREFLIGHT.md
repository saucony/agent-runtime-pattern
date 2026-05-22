# Security Preflight

Date: 2026-05-21

This repository is being built during an active supply-chain-risk period for developer tooling. The implementation policy is therefore intentionally stricter than a normal public demo repo.

## Current Threat Model

Primary sources reviewed:

- OpenAI, "Our response to the TanStack npm supply chain attack" - https://openai.com/index/our-response-to-the-tanstack-npm-supply-chain-attack/
- TanStack, "Postmortem: TanStack npm supply-chain compromise" - https://tanstack.com/blog/npm-supply-chain-compromise-postmortem
- TanStack, "Hardening TanStack After the npm Compromise" - https://tanstack.com/blog/incident-followup
- GitHub, "Investigating unauthorized access to GitHub-owned repositories" - https://github.blog/security/investigating-unauthorized-access-to-githubs-internal-repositories/
- GitHub Docs, "Secure use reference" for GitHub Actions - https://docs.github.com/en/enterprise-cloud@latest/actions/reference/security/secure-use
- npm Docs, "Trusted publishing for npm packages" - https://docs.npmjs.com/trusted-publishers/
- PyPI Blog, "Introducing Trusted Publishers" - https://blog.pypi.org/posts/2023-04-20-introducing-trusted-publishers/

Relevant findings:

- The TanStack incident involved malicious package versions published through a CI/OIDC path, not a simple stolen long-lived npm token.
- The malicious install path executed package lifecycle code and harvested credentials from developer and CI environments.
- The recommended response for hosts that installed affected versions included rotating cloud, GitHub, npm, SSH, and other reachable credentials.
- GitHub separately disclosed a May 2026 employee-device compromise involving a third-party poisoned VS Code extension and internal repository exfiltration.
- GitHub's own hardening docs warn against privileged workflows that check out untrusted code and against broad token permissions.
- npm and PyPI both recommend trusted publishing over long-lived publish tokens, but trusted publishing only matters at publish time; it does not make arbitrary dependency installation safe.

## Local Build Decision

This repo will be dependency-zero for the initial public artifact.

Allowed:

- Node.js already present on this machine.
- Node built-ins only: `node:test`, `node:assert/strict`, `node:fs`, `node:path`, `node:url`, `node:crypto`.
- Shell commands that inspect local files.
- `rg`, `find`, `wc`, `git status`, and similar read-only local tools.

Denied by default:

- `npm install`
- `npm ci`
- `npm update`
- `npm audit` if it requires registry access
- `npx`
- `pnpm`
- `yarn`
- `pip install`
- `uv add`
- `curl | sh`
- third-party GitHub Actions
- VS Code extension installation
- Docker images or containers
- package-manager postinstall/preinstall/prepare scripts
- any command that reads private credential files for inspection

Exception rule:

Any new dependency, action, extension, binary, container, or remote script must have a written review before use. The review must state:

- why the dependency is necessary,
- what local capability cannot replace it,
- publisher identity and ownership,
- package integrity and provenance options,
- release age and recent compromise history,
- transitive dependency count,
- install-time script behavior,
- network behavior,
- credential/file access behavior,
- rollback/removal plan,
- explicit user approval.

## Implementation Consequence

The public proof should demonstrate disciplined runtime design without pulling from npm or PyPI. That is a stronger signal for the OpenAI/Codex audience than a prettier demo that depends on fresh package downloads during a supply-chain incident window.

## Verification Required Before Final

- No `node_modules`.
- No lockfile created by package installation.
- No dependencies in `package.json`.
- No `.github/workflows` directory unless a separate workflow security review is written.
- Redaction scan passes.
- Secret-pattern scan passes.
- Tests run through the already-present local Node binary.
