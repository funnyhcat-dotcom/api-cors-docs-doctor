import fs from 'node:fs';
import path from 'node:path';

const IGNORE_DIRS = new Set(['.git', 'node_modules', 'dist', 'build', 'coverage']);

function read(file) { try { return fs.readFileSync(file, 'utf8'); } catch { return ''; } }
function rel(root, file) { return path.relative(root, file).replaceAll(path.sep, '/'); }
function has(text, regex) { return regex.test(text); }

export function walkFiles(root, limit = 2500) {
  const out = [];
  const stack = [root];
  while (stack.length && out.length < limit) {
    const current = stack.pop();
    let entries = [];
    try { entries = fs.readdirSync(current, { withFileTypes: true }); } catch { continue; }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        if (!IGNORE_DIRS.has(entry.name)) stack.push(full);
      } else if (entry.isFile()) out.push(full);
    }
  }
  return out;
}

export function extractCorsHeaders(text) {
  const headers = [];
  for (const m of String(text).matchAll(/\b(Access-Control-Allow-Origin|Access-Control-Allow-Methods|Access-Control-Allow-Headers|Access-Control-Allow-Credentials|Access-Control-Max-Age|Access-Control-Expose-Headers|Origin|Vary)\b/g)) headers.push(m[1]);
  return [...new Set(headers)].sort();
}

export function auditCorsDocs(rootDir, options = {}) {
  const profile = options.profile || 'basic';
  const root = path.resolve(rootDir || '.');
  const errors = [];
  const warnings = [];
  const notes = [];
  if (!fs.existsSync(root)) return { ok: false, profile, grade: 'F', score: 0, files: [], headers: [], errors: ['Target directory does not exist.'], warnings, notes };

  const files = walkFiles(root).filter(f => /\.(md|mdx|txt|json|ya?ml|js|ts|tsx|py|go|rb|java|kt)$/i.test(f));
  const docs = files.filter(f => /(cors|browser|api|headers|preflight|docs?)/i.test(rel(root, f)) || /\b(CORS|Access-Control|preflight|allowed origin)\b/i.test(read(f)));
  const corpus = docs.map(read).join('\n');
  const sourceText = docs.filter(f => !/\.(md|mdx|txt)$/i.test(f)).map(read).join('\n');
  const headers = extractCorsHeaders(corpus);

  if (docs.length === 0) errors.push('No CORS documentation or source evidence found.');
  if (!has(corpus, /\b(CORS|Cross-Origin Resource Sharing|cross-origin|Origin)\b/i)) errors.push('Missing explicit CORS documentation.');
  if (!has(corpus, /\b(allowed origins?|allowlist|whitelist|Access-Control-Allow-Origin|localhost|https?:\/\/)\b/i)) errors.push('Missing allowed origins guidance.');
  if (!has(corpus, /\b(Access-Control-Allow-Methods|allowed methods|GET|POST|PUT|PATCH|DELETE|OPTIONS)\b/i)) warnings.push('Missing allowed methods guidance.');
  if (!has(corpus, /\b(Access-Control-Allow-Headers|allowed headers|Authorization|Content-Type|Idempotency-Key|X-Request-Id)\b/i)) warnings.push('Missing allowed request headers guidance.');
  if (!has(corpus, /\b(preflight|OPTIONS|Access-Control-Max-Age|Max-Age)\b/i)) errors.push('Missing preflight / OPTIONS behavior.');
  if (!has(corpus, /\b(credentials|cookies|Authorization|Access-Control-Allow-Credentials|withCredentials)\b/i)) warnings.push('Missing credentials/cookies/auth guidance.');
  if (!has(corpus, /\b(Expose-Headers|Access-Control-Expose-Headers|X-Request-Id|RateLimit|Location)\b/i)) warnings.push('Missing exposed response headers guidance.');
  if (!has(corpus, /\b(Vary:\s*Origin|Vary|cache|CDN|proxy)\b/i)) warnings.push('Missing Vary: Origin / cache guidance.');
  if (!has(corpus, /\b(error|blocked by CORS|browser console|troubleshooting|debug|failed preflight)\b/i)) warnings.push('Missing browser CORS error troubleshooting.');
  if (!has(corpus, /\b(localhost|local development|dev server|staging|environment)\b/i)) warnings.push('Missing local development/staging origin guidance.');
  if (/Access-Control-Allow-Origin\s*[:=]\s*['"]?\*/i.test(corpus) && /credentials|Allow-Credentials\s*[:=]\s*true/i.test(corpus)) errors.push('Wildcard origin appears combined with credentials, which browsers reject and is unsafe.');
  if (/todo|tbd|fixme|placeholder|coming soon|\?\?\?/i.test(corpus)) warnings.push('CORS docs contain placeholder text.');
  if (/\b(secret|token|api[_-]?key|password)\s*[:=]\s*['"]?[A-Za-z0-9_\-]{8,}/i.test(corpus)) errors.push('Secret-like value appears in CORS docs/source.');

  if (profile === 'strict') {
    if (!has(sourceText, /\b(cors\(|Access-Control-Allow-Origin|allowedOrigins|origin\s*[:=]|OPTIONS|preflight)\b/i)) warnings.push('Strict profile expects source/config evidence for CORS handling.');
    if (!has(corpus, /\b(dynamic origin|origin callback|tenant|per customer|regex|exact match)\b/i)) notes.push('No dynamic/per-tenant origin guidance found; fine if all origins are static.');
    if (!has(corpus, /\b(test|fixture|integration test|browser test|curl -H Origin)\b/i)) warnings.push('Strict profile expects CORS tests or verification commands.');
    if (!has(corpus, /\b(security|least privilege|do not use \*|restrict|production)\b/i)) warnings.push('Strict profile expects production security guidance for origins.');
  }

  const score = Math.max(0, Math.min(100, 100 - errors.length * 20 - warnings.length * 6));
  const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 60 ? 'C' : score >= 40 ? 'D' : 'F';
  return { ok: errors.length === 0 && (!options.failOnWarning || warnings.length === 0), profile, grade, score, files: docs.map(f => rel(root, f)), headers, errors, warnings, notes };
}

export function formatReport(report, format = 'text') {
  if (format === 'json') return JSON.stringify(report, null, 2);
  if (format === 'markdown') return [
    '# API CORS Docs Doctor Report', '',
    `**Grade:** ${report.grade} (${report.score}/100)`,
    `**Files:** ${report.files.join(', ') || 'None'}`,
    `**Headers:** ${report.headers.join(', ') || 'None'}`, '',
    '## Errors', ...(report.errors.length ? report.errors : ['None']).map(x => `- ${x}`), '',
    '## Warnings', ...(report.warnings.length ? report.warnings : ['None']).map(x => `- ${x}`), '',
    '## Notes', ...(report.notes.length ? report.notes : ['None']).map(x => `- ${x}`)
  ].join('\n');
  return [
    `API CORS Docs Doctor: ${report.errors.length ? 'needs work' : 'ok'}`,
    `Profile: ${report.profile}`,
    `Grade: ${report.grade}`,
    `Score: ${report.score}/100`,
    `Files: ${report.files.join(', ') || 'None'}`,
    `Headers: ${report.headers.join(', ') || 'None'}`,
    `Errors: ${report.errors.length}`,
    ...report.errors.map(x => `  ✖ ${x}`),
    `Warnings: ${report.warnings.length}`,
    ...report.warnings.map(x => `  ⚠ ${x}`),
    ...report.notes.map(x => `  ℹ ${x}`)
  ].join('\n');
}
