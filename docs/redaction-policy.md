# Redaction Policy

## Public-Safe Scope

This repository may include:

- synthetic tickets,
- synthetic operators,
- synthetic event IDs,
- generic state-machine logic,
- local-only proof artifacts,
- dependency-zero verification scripts.

## Forbidden Material

Do not include:

- client names,
- private company/product names,
- private source paths,
- credentials,
- tokens,
- `.env` content,
- private schemas,
- real routes,
- real deployment URLs,
- screenshots from private systems,
- private logs,
- production identifiers,
- broker/exchange/account/order/fill data,
- customer/vendor/invoice/project data,
- copied source from private projects.

## Required Scans

Run:

```bash
node scripts/redaction-scan.js
```

And review every hit manually. A clean scan is required before public release.

## Public Provenance Language

Use:

```text
This is a synthetic reference implementation distilled from private production and local runtime work. It intentionally omits client code, proprietary schemas, credentials, deployment details, private integrations, and live operational data.
```

Avoid naming private client systems or implying this repo contains production code.
