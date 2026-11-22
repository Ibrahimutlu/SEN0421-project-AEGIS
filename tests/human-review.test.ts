import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { ReportStore, schemaVersion } from '../src/store.js';
import { createApp } from '../src/app.js';
import { buildReview, validateReview, reviewChecklist, ReviewError } from '../src/human-review.js';
import { auditHtml } from '../src/scanner.js';

const draft = { revision: 0, status: 'not-tested', reviewer: '', environment: '', notes: '', evidence: '', performed: false };
const synthetic = { ...draft, status: 'pass', reviewer: 'Synthetic test record',
  environment: 'Automated persistence test; no human or screen reader session',
  notes: 'Synthetic observation for storage verification only.', evidence: 'Synthetic evidence; not an accessibility result.', performed: true };

async function removeTestDirectory(path: string) {
  const root = resolve(tmpdir()) + sep;
  assert.ok(resolve(path).startsWith(root) && resolve(path).length > root.length);
  await rm(path, { recursive: true, force: true });
}

test('human review starts untested and completed records require explicit observations and confirmation', () => {
  const review = buildReview('new-audit', []);
  assert.equal(review.summary.total, 7);
  assert.equal(review.summary.notTested, 7);
  assert.equal(review.summary.pass, 0); assert.equal(review.summary.fail, 0);
  assert.ok(review.items.every(item => item.record.updatedAt === null && item.record.performed === false));
  assert.ok(review.items.some(item => item.category === 'Screen reader'));
  assert.ok(review.items.every(item => item.criteria.length > 0 && item.instruction.length > 0));
  for (const status of ['pass', 'fail']) {
    for (const field of ['reviewer', 'environment', 'notes', 'evidence', 'performed']) {
      assert.throws(() => validateReview('reader-controls', { ...synthetic, status, [field]: field === 'performed' ? false : '  ' }), ReviewError);
    }
    assert.equal(validateReview('reader-controls', { ...synthetic, status }).status, status);
  }
  for (const input of [null, [], { ...draft, status: 'automatic-pass' }, { ...draft, status: {} },
    { ...draft, revision: -1 }, { ...draft, revision: 0.5 }, { ...draft, revision: Number.MAX_SAFE_INTEGER },
    { ...draft, performed: true }, { ...draft, performed: 'yes' }, { ...draft, reviewer: 'x'.repeat(121) },
    { ...draft, notes: 'x'.repeat(1201) }, { ...draft, evidence: [] }, { ...draft, source: 'verified-human' }]) {
    assert.throws(() => validateReview('keyboard-focus', input), ReviewError);
  }
  assert.throws(() => validateReview('unknown-check', draft), /Unknown/);
  assert.equal(validateReview('keyboard-focus', { ...draft, notes: ' Draft only ' }).notes, 'Draft only');
});

test('schema 1 audits migrate unchanged and all review states survive independent stores and restart', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sds09-review-'));
  const path = join(dir, 'scans.sqlite');
  const originalJson = '{ "id":"legacy-review", "createdAt":"2026-01-01T00:00:00.000Z", "target":"legacy-fixture", "summary":{"violationRules":0,"affectedNodes":0,"needsReview":0}, "unknownOldField":{"keep":true} }';
  const old = new DatabaseSync(path);
  old.exec(`CREATE TABLE scans (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, target TEXT NOT NULL,
    violations INTEGER NOT NULL, affected_nodes INTEGER NOT NULL, needs_review INTEGER NOT NULL, report_json TEXT NOT NULL CHECK(json_valid(report_json)));
    CREATE INDEX scans_created ON scans(created_at DESC, id DESC); PRAGMA user_version = 1;`);
  old.prepare('INSERT INTO scans VALUES (?, ?, ?, 0, 0, 0, ?)').run('legacy-review', '2026-01-01T00:00:00.000Z', 'legacy-fixture', originalJson);
  old.close();
  let store = new ReportStore(path);
  const other = new ReportStore(path);
  try {
    const before = store.get('legacy-review');
    assert.equal(store.getReview('legacy-review')?.summary.notTested, 7);
    store.saveReview('legacy-review', 'keyboard-operation', synthetic);
    other.saveReview('legacy-review', 'reader-controls', { ...synthetic, status: 'fail' });
    other.saveReview('legacy-review', 'reader-structure', { ...draft, notes: 'Synthetic pending review note.', evidence: 'local-reference.txt' });
    assert.throws(() => other.saveReview('legacy-review', 'keyboard-operation', synthetic), error => error instanceof ReviewError && error.status === 409);
    assert.throws(() => store.saveReview('legacy-review', 'reader-feedback', { ...synthetic, revision: 9 }), error => error instanceof ReviewError && error.status === 409);
    assert.deepEqual(store.get('legacy-review'), before);
    const expected = store.getReview('legacy-review');
    assert.equal(expected?.summary.pass, 1); assert.equal(expected?.summary.fail, 1); assert.equal(expected?.summary.notTested, 5);
    store.close(); store = new ReportStore(path);
    assert.deepEqual(store.getReview('legacy-review'), expected);
    const inspect = new DatabaseSync(path);
    try {
      assert.equal(inspect.prepare('SELECT report_json FROM scans').get()?.report_json, originalJson);
      assert.equal(inspect.prepare('PRAGMA user_version').get()?.user_version, schemaVersion);
    } finally { inspect.close(); }
  } finally { other.close(); store.close(); await removeTestDirectory(dir); }
});

test('review API preserves audit evidence, rejects invalid or stale writes and isolates each audit', async () => {
  const report = await auditHtml('<!doctype html><html lang="en"><title>Review API test</title><body><main><h1>Review API test</h1></main></body></html>');
  const store = new ReportStore(':memory:');
  const anotherId = randomUUID();
  store.save(report); store.save({ ...report, id: anotherId });
  const server = createApp({ store }).listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address(); assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}/api/scans`;
  const put = (suffix: string, body: unknown, headers: Record<string, string> = {}) => fetch(`${base}/${suffix}`, {
    method: 'PUT', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body)
  });
  try {
    assert.equal((await fetch(`${base}/missing/review`)).status, 404);
    assert.equal((await put('missing/review/keyboard-focus', draft)).status, 404);
    assert.equal((await put(`${report.id}/review/unknown`, draft)).status, 400);
    assert.equal((await put(`${report.id}/review/keyboard-focus`, { ...draft, status: 'pass' })).status, 400);
    assert.equal((await put(`${report.id}/review/keyboard-focus`, draft, { Origin: 'https://untrusted.example' })).status, 403);
    assert.equal((await put(`${report.id}/review/keyboard-focus`, { ...draft, notes: 'x'.repeat(17000) })).status, 413);
    assert.equal((await fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: 'https://public.example.org/', extra: 'x'.repeat(5000) }) })).status, 413);
    assert.equal((await put(`${report.id}/review/reader-feedback`, { ...draft, notes: '\u00e9'.repeat(1200), evidence: '\u00e9'.repeat(1200) })).status, 200);
    const both = await Promise.all([
      put(`${report.id}/review/keyboard-focus`, { ...synthetic, status: 'pass' }),
      put(`${report.id}/review/keyboard-focus`, { ...synthetic, status: 'fail' })
    ]);
    assert.deepEqual(both.map(item => item.status).sort(), [200, 409]);
    const saved = await (await fetch(`${base}/${report.id}/review`)).json();
    const record = saved.items.find((item: { id: string }) => item.id === 'keyboard-focus').record;
    assert.equal(record.revision, 1); assert.equal(typeof record.updatedAt, 'string');
    const reset = await put(`${report.id}/review/keyboard-focus`, { ...draft, revision: 1, notes: 'Synthetic reset to untested; no completed check asserted.' });
    assert.equal(reset.status, 200);
    assert.equal((await reset.json()).summary.notTested, reviewChecklist.length);
    assert.equal((await (await fetch(`${base}/${anotherId}/review`)).json()).summary.notTested, reviewChecklist.length);
    assert.deepEqual(await (await fetch(`${base}/${report.id}`)).json(), report);
  } finally { await new Promise<void>(resolve => server.close(() => resolve())); store.close(); }
});

test('a failed review migration closes the database and preserves existing tables and version', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sds09-review-failure-'));
  const path = join(dir, 'scans.sqlite');
  try {
    const original = new DatabaseSync(path);
    original.exec(`CREATE TABLE scans (id TEXT PRIMARY KEY, report_json TEXT);
      INSERT INTO scans VALUES ('keep', '{"preserve":true}');
      CREATE TABLE human_reviews (unexpected TEXT);
      INSERT INTO human_reviews VALUES ('preserve existing table');
      PRAGMA user_version = 1;`);
    original.close();
    assert.throws(() => new ReportStore(path), /already exists/);
    const inspect = new DatabaseSync(path);
    try {
      inspect.exec('BEGIN IMMEDIATE');
      assert.equal(inspect.prepare('PRAGMA user_version').get()?.user_version, 1);
      assert.equal(inspect.prepare('SELECT report_json FROM scans').get()?.report_json, '{"preserve":true}');
      assert.equal(inspect.prepare('SELECT unexpected FROM human_reviews').get()?.unexpected, 'preserve existing table');
      inspect.exec('COMMIT');
    } finally { inspect.close(); }
  } finally { await removeTestDirectory(dir); }
});
