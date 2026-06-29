# api-cors-docs-doctor

[![CI](https://github.com/funnyhcat-dotcom/api-cors-docs-doctor/actions/workflows/ci.yml/badge.svg)](https://github.com/funnyhcat-dotcom/api-cors-docs-doctor/actions/workflows/ci.yml)
[![runtime](https://img.shields.io/badge/runtime-node%2018%2B-brightgreen)](https://nodejs.org/)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

`api-cors-docs-doctor` is a zero-dependency CLI that audits API CORS documentation and implementation evidence.

It checks for:

- explicit CORS documentation
- allowed origins / allowlist guidance
- allowed methods
- allowed request headers
- preflight / OPTIONS behavior
- credentials, cookies, and auth guidance
- exposed response headers
- `Vary: Origin` and cache/CDN guidance
- browser CORS error troubleshooting
- local development / staging origin guidance
- wildcard-with-credentials mistakes
- CORS tests and production security guidance in strict mode

## Quick start

```bash
npx api-cors-docs-doctor . --profile strict --fail-on-warning
```

Or from source:

```bash
npm install
npm run check
node bin/api-cors-docs-doctor.js examples/good --profile strict
```

## CLI

```text
api-cors-docs-doctor <repo-dir> [options]

Options:
  --profile <basic|strict>       Audit profile (default: basic)
  --format <text|json|markdown>  Output format (default: text)
  --fail-on-error                Exit non-zero when errors are found
  --fail-on-warning              Exit non-zero on warnings or errors
```

## Why people use it

CORS bugs are hard for API users to debug from the browser. This tool catches missing docs and unsafe policy hints before integrations fail.

## Exit codes

- `0`: audit completed and passed selected failure mode
- `1`: audit completed but failed `--fail-on-error` or `--fail-on-warning`
- `2`: invalid CLI usage or unreadable directory
