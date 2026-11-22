import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { auditHtml } from '../src/scanner.js';
import { CopyError, createLocalCopy, selectedEdits, htmlHash, copyRevision, localDiff, rescanLocalCopy } from '../src/local-copy.js';
import { ReportStore } from '../src/store.js';
import { createApp } from '../src/app.js';

const source = await readFile(new URL('../fixtures/remediation.html', import.meta.url), 'utf8');
const reportPromise = auditHtml(source);
async function removeTestDirectory(path: string) {
  const root = resolve(tmpdir()) + sep;
  assert.ok(resolve(path).startsWith(root) && resolve(path).length > root.length);
  await rm(path, { recursive: true, force: true });
}
const correction = async () => {
  const report = await reportPromise;
  return { report, input: { recommendationIds: [report.remediation.items.find(item => item.decision === 'deterministic-candidate')!.id] } };
};

test('local-copy selection rejects semantic, arbitrary, missing, corrupt and cancelled inputs', async () => {
  const { report, input } = await correction();
  const semantic = report.remediation.items.find(item => item.decision === 'human-decision')!;
  for (const invalid of [null, {}, { recommendationIds: [] }, { recommendationIds: ['missing'] }, { recommendationIds: [semantic.id] },
    { recommendationIds: [...input.recommendationIds, ...input.recommendationIds] }, { ...input, html: '<script>unsafe</script>' }, { ...input, path: '../outside.html' }]) {
    assert.throws(() => selectedEdits(report, invalid), CopyError);
  }
  for (const invalid of [null, {}, { revision: 0 }, { revision: 1.2 }, { revision: Number.MAX_SAFE_INTEGER }, { revision: 1, html: 'ignored' }]) assert.throws(() => copyRevision(invalid), CopyError);
  await assert.rejects(createLocalCopy({ ...report, sourceSnapshot: { ...report.sourceSnapshot, html: null, available: false } }, input), /captured HTML/);
  await assert.rejects(createLocalCopy({ ...report, sourceSnapshot: { ...report.sourceSnapshot, sha256: 'wrong' } }, input), /captured HTML/);
  await assert.rejects(createLocalCopy(report, input, AbortSignal.abort()), error => error instanceof CopyError && error.status === 504);
  assert.equal(localDiff('same', 'same'), '');
  assert.equal(localDiff('a'.repeat(150000), 'b'.repeat(150000)), null);
});

test('schema 2 history and human notes survive copy creation, undo, rescan, competing writes and restart', async () => {
  const { report, input } = await correction();
  const dir = await mkdtemp(join(tmpdir(), 'sds09-local-'));
  const path = join(dir, 'history.sqlite');
  let store = new ReportStore(path);
  store.save(report);
  store.saveReview(report.id, 'reader-controls', { revision: 0, status: 'not-tested', reviewer: '', environment: '', notes: 'Synthetic pending note; no human check performed.', evidence: '', performed: false });
  const review = store.getReview(report.id); store.close();
  const old = new DatabaseSync(path);
  old.exec('DROP TABLE crawls; DROP TABLE local_copies; PRAGMA user_version = 2;');
  const originalJson = old.prepare('SELECT report_json FROM scans').get()?.report_json; old.close();
  store = new ReportStore(path);
  const server = createApp({ store }).listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address(); assert.ok(address && typeof address !== 'string');
  const base = `http://127.0.0.1:${address.port}`;
  const post = (url: string, body: unknown, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  try {
    assert.equal((await post(`/api/scans/${report.id}/copies`, input, { Origin: 'https://untrusted.example' })).status, 403);
    assert.equal((await post('/api/scans/missing/copies', input)).status, 404);
    const created = await post(`/api/scans/${report.id}/copies`, input); assert.equal(created.status, 201);
    const copy = await created.json();
    assert.equal(copy.humanStatus, 'not-tested'); assert.equal(copy.beforeHtml, undefined);
    assert.equal(copy.beforeReport.summary.violationRules - copy.afterReport.summary.violationRules, 1);
    assert.ok(copy.beforeReport.violations.some((item: { id: string }) => item.id === 'html-lang-valid'));
    assert.ok(!copy.afterReport.violations.some((item: { id: string }) => item.id === 'html-lang-valid'));
    assert.ok(copy.diff.includes('-<html lang="en_US"')); assert.ok(copy.diff.includes('+<html lang="en-US"'));
    const html = await fetch(`${base}/api/copies/${copy.id}/html`);
    assert.ok(html.headers.get('content-disposition')?.includes('attachment'));
    assert.equal(htmlHash(await html.text()), copy.afterHash);
    assert.equal(await (await fetch(`${base}/api/copies/${copy.id}/patch`)).text(), copy.diff);
    assert.equal((await post(`/api/copies/${copy.id}/undo`, { revision: 99 })).status, 409);
    const undone = await post(`/api/copies/${copy.id}/undo`, { revision: copy.revision }); assert.equal(undone.status, 200);
    const restored = await undone.json(); assert.equal(restored.currentReport, null);
    assert.equal(htmlHash(await (await fetch(`${base}/api/copies/${copy.id}/html`)).text()), copy.beforeHash);
    assert.equal((await post(`/api/copies/${copy.id}/rescan`, { revision: copy.revision })).status, 409);
    const rescanned = await post(`/api/copies/${copy.id}/rescan`, { revision: restored.revision }); assert.equal(rescanned.status, 200);
    const current = await rescanned.json();
    assert.ok(current.currentReport.violations.some((item: { id: string }) => item.id === 'html-lang-valid'));
    assert.equal(current.currentHash, copy.beforeHash);
    assert.deepEqual(store.get(report.id), JSON.parse(JSON.stringify(report))); assert.deepEqual(store.getReview(report.id), review);
    const saved = store.getCopy(copy.id)!;
    assert.throws(() => store.updateCopy({ ...saved, state: 'applied' }, 1), error => error instanceof CopyError && error.status === 409);
    store.close(); store = new ReportStore(path);
    assert.deepEqual(store.getCopy(copy.id), saved); assert.deepEqual(store.getReview(report.id), review);
    const inspect = new DatabaseSync(path);
    try { assert.equal(inspect.prepare('SELECT report_json FROM scans').get()?.report_json, originalJson); assert.equal(inspect.prepare('PRAGMA user_version').get()?.user_version, 4); }
    finally { inspect.close(); }
  } finally { await new Promise<void>(resolve => server.close(() => resolve())); store.close(); await removeTestDirectory(dir); }
});

test('offline copies suppress active content and external requests and use a fresh consistent policy', async () => {
  const { report, input } = await correction();
  let requests = 0;
  const trap = createServer((_req, res) => { requests++; res.end('Unexpected network request'); }).listen(0, '127.0.0.1');
  await new Promise<void>(resolve => trap.once('listening', resolve));
  const address = trap.address(); assert.ok(address && typeof address !== 'string');
  const external = `http://127.0.0.1:${address.port}/private`;
  const html = `<!doctype html><html lang="en_US"><head><meta http-equiv="Content-Security-Policy" content="style-src 'none'"><meta http-equiv="refresh" content="60;url=${external}"><title>Static copy test</title><style>@import url('${external}');</style></head><body onload="fetch('${external}')"><main><h1>Static copy test</h1><script>document.documentElement.setAttribute('data-executed','true');fetch('${external}')</script><iframe src="${external}"></iframe><img src="${external}" alt=""><form action="${external}"><button formaction="${external}">Send</button></form><a href="javascript:fetch('${external}')">Unsafe link</a><p id="low" style="color:#aaa;background:#fff">Low contrast sample</p></main></body></html>`;
  try {
    const copy = await createLocalCopy({ ...report, sourceSnapshot: { ...report.sourceSnapshot, html, sha256: htmlHash(html) } }, input);
    assert.ok(!/<script|<iframe|onload=|formaction=|javascript:/i.test(copy.afterHtml));
    assert.ok(!copy.afterHtml.includes('data-executed'));
    assert.ok(!copy.afterHtml.includes('content="60;url='));
    assert.ok(copy.afterHtml.includes('Content-Security-Policy'));
    assert.ok(copy.beforeReport.violations.some(item => item.id === 'color-contrast'));
    assert.ok(copy.afterReport.violations.some(item => item.id === 'color-contrast'));
    const again = await rescanLocalCopy(copy);
    assert.deepEqual(again.summary, copy.afterReport.summary); assert.equal(requests, 0);
  } finally { await new Promise<void>(resolve => trap.close(() => resolve())); }
});

test('stale language context and oversized captured HTML cannot be used as local corrections', async () => {
  const { report, input } = await correction();
  const stale = source.replace('en_US', 'tr_TR');
  await assert.rejects(createLocalCopy({ ...report, sourceSnapshot: { ...report.sourceSnapshot, html: stale, sha256: htmlHash(stale) } }, input), /no longer matches/);
  const large = await auditHtml('<!doctype html><html lang="en_US"><title>Snapshot cap</title><body><main><h1>Snapshot cap</h1></main><!--' + 'x'.repeat(2 * 1024 * 1024) + '--></body></html>');
  assert.equal(large.sourceSnapshot.available, false); assert.equal(large.sourceSnapshot.html, null);
  const id = large.remediation.items.find(item => item.decision === 'deterministic-candidate')!.id;
  await assert.rejects(createLocalCopy(large, { recommendationIds: [id] }), /captured HTML/);
});

test('failed schema 3 migration preserves prior data and closes its transaction', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sds09-copy-migration-'));
  const path = join(dir, 'history.sqlite');
  try {
    const old = new DatabaseSync(path);
    old.exec(`CREATE TABLE scans(id TEXT PRIMARY KEY, report_json TEXT); INSERT INTO scans VALUES('keep','{"unchanged":true}');
      CREATE TABLE human_reviews(scan_id TEXT, notes TEXT); INSERT INTO human_reviews VALUES('keep','preserve');
      CREATE TABLE local_copies(unexpected TEXT); INSERT INTO local_copies VALUES('preserve'); PRAGMA user_version = 2;`);
    old.close(); assert.throws(() => new ReportStore(path), /already exists/);
    const inspect = new DatabaseSync(path);
    try {
      inspect.exec('BEGIN IMMEDIATE');
      assert.equal(inspect.prepare('SELECT report_json FROM scans').get()?.report_json, '{"unchanged":true}');
      assert.equal(inspect.prepare('SELECT notes FROM human_reviews').get()?.notes, 'preserve');
      assert.equal(inspect.prepare('PRAGMA user_version').get()?.user_version, 2); inspect.exec('COMMIT');
    } finally { inspect.close(); }
  } finally { await removeTestDirectory(dir); }
});
