import test from 'node:test';
import assert from 'node:assert/strict';
import { auditCorsDocs, extractCorsHeaders, formatReport, walkFiles } from '../src/index.js';

test('extracts CORS headers', () => {
  const headers = extractCorsHeaders('Access-Control-Allow-Origin Access-Control-Allow-Credentials Vary Origin');
  assert.ok(headers.includes('Access-Control-Allow-Origin'));
  assert.ok(headers.includes('Vary'));
});

test('walks files', () => {
  const files = walkFiles('examples/good');
  assert.ok(files.some(f => f.endsWith('CORS.md')));
});

test('passes strict good docs', () => {
  const report = auditCorsDocs('examples/good', { profile: 'strict', failOnWarning: true });
  assert.equal(report.ok, true);
  assert.equal(report.grade, 'A');
  assert.ok(report.headers.includes('Access-Control-Allow-Origin'));
});

test('fails bad docs', () => {
  const report = auditCorsDocs('examples/bad', { profile: 'basic' });
  assert.equal(report.ok, false);
  assert.match(report.errors.join('\n'), /Wildcard origin/);
  assert.match(report.errors.join('\n'), /preflight/);
});

test('formats reports', () => {
  const report = auditCorsDocs('examples/good');
  assert.doesNotThrow(() => JSON.parse(formatReport(report, 'json')));
  assert.match(formatReport(report, 'markdown'), /API CORS Docs Doctor Report/);
});
