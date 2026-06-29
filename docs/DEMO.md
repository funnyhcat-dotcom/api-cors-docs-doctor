# Demo

```bash
node bin/api-cors-docs-doctor.js examples/good --profile strict
node bin/api-cors-docs-doctor.js examples/bad --fail-on-error
node bin/api-cors-docs-doctor.js examples/good --format markdown
```

Use it before publishing API docs to catch missing allowed origins, preflight behavior, credential guidance, exposed headers, Vary caching, and troubleshooting notes.
