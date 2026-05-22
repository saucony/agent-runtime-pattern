# Supply Chain Policy

## Default Rule

No downloads are required to build, test, or inspect this repository.

The initial artifact must remain dependency-zero:

- no runtime dependencies,
- no development dependencies,
- no transitive dependencies,
- no install-time scripts,
- no generated package lock from installation,
- no remote CI workflow.

## Why

The artifact is being created in response to a public-proof gap, but current ecosystem risk makes on-device security more important than demo polish. A dependency-zero implementation is less convenient than using TypeScript tooling, test frameworks, or formatters from npm, but it avoids the highest-risk path: executing fresh registry code on a development machine that contains valuable credentials and private source.

## Allowed Tooling

Allowed without further review:

- the already-installed `node` binary,
- Node built-in modules,
- local shell file-inspection tools,
- `git` for local status only,
- `rg` for local redaction scans.

## Denied Without Written Approval

- `npm install`, `npm ci`, `npm update`, `npx`,
- `pnpm`, `yarn`, `bun install`,
- `pip install`, `uv add`, `poetry add`,
- package-manager audit commands that fetch remote registry data,
- third-party GitHub Actions,
- VS Code extensions,
- Docker images,
- shell installers,
- downloaded binaries.

## Dependency Exception Template

Any proposed dependency must be reviewed with this template before installation:

```text
Dependency:
Ecosystem:
Publisher / owner:
Reason needed:
Local no-dependency alternative:
Transitive dependency count:
Install scripts:
Network behavior:
File / credential access:
Recent compromise history:
Provenance / signature / checksum:
Version pin:
Rollback plan:
Approval:
```

## Publishing Guidance

If this repository later publishes an npm package, use npm trusted publishing with provenance and no long-lived publish token. If it later publishes a Python package, use PyPI trusted publishing. Do not store npm or PyPI publish tokens on the development machine for this repo.

For GitHub Actions, do not add workflows until a separate workflow security review exists. Any future workflow must:

- use least-privilege permissions,
- avoid `pull_request_target`,
- avoid checking out untrusted code in privileged contexts,
- avoid dependency caching in release builds unless explicitly justified,
- pin third-party actions by full commit SHA or avoid them entirely,
- require manual approval for release environments.
