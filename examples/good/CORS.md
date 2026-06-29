# API CORS Guide

Cross-Origin Resource Sharing (CORS) is supported for browser integrations. Production must use exact allowed origins / allowlist entries such as `https://app.example.com`; do not use `*` in production.

## Allowed origins and local development

Allowed origins include production, staging, and local development: `https://app.example.com`, `https://staging.example.com`, and `http://localhost:3000`. Per customer / tenant dynamic origin callbacks use exact match, not loose regex.

## Methods and request headers

`Access-Control-Allow-Methods`: GET, POST, PUT, PATCH, DELETE, OPTIONS.

`Access-Control-Allow-Headers`: Authorization, Content-Type, Idempotency-Key, X-Request-Id.

## Preflight and credentials

Preflight OPTIONS requests return `Access-Control-Max-Age: 600`. Credentials, cookies, `Authorization`, and `withCredentials` require a specific origin and `Access-Control-Allow-Credentials: true`.

## Response headers and caching

Expose `X-Request-Id`, `Location`, and `RateLimit-Remaining` with `Access-Control-Expose-Headers`. Responses include `Vary: Origin` so CDN and proxy caches stay safe.

## Troubleshooting

If the browser console says blocked by CORS, failed preflight, or missing Access-Control-Allow-Origin, verify the Origin header. Test with `curl -H Origin:https://app.example.com` and integration test fixtures.
