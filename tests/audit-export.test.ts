import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { auditHtml, type AuditReport } from '../src/scanner.js';
import { ReportStore } from '../src/store.js';
import { createApp } from '../src/app.js';
import { createLocalCopy, rescanLocalCopy } from '../src/local-copy.js';
import { buildAuditExport, encodeAuditExport, escapeHtml, ExportError, maxExportBytes, renderAuditHtml } from '../src/audit-export.js';

const reportPromise = readFile(new URL('../fixtures/remediation.html', import.meta.url), 'utf8').then(html => auditHtml(html, 'fixture:remediation'));
const copyPromise = reportPromise.then(report => createLocalCopy(report, { recommendationIds: [report.remediation.items.find(item => item.decision === 'deterministic-candidate')!.id] }));
const draft = (notes: string) => ({ revision: 0, status: 'not-tested', reviewer: '', environment: '', notes, evidence: '', performed: false });
async function serve(store: ReportStore) {
  const app = createApp({ store, runUrl: async () => { throw new Error('Export must not scan or fetch a target.'); } });
  const server = app.listen(0, '127.0.0.1'); await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address(); assert.ok(address && typeof address !== 'string');
  return { base: `http://127.0.0.1:${address.port}`, close: () => new Promise<void>(resolve => server.close(() => resolve())) };
}

test('exports preserve original evidence and include fresh saved reviews and offline comparisons', async () => {
  const report = await reportPromise, copy = await copyPromise, store = new ReportStore(':memory:');
  try {
    store.save(report); store.saveCopy(copy);
    const original = JSON.stringify(store.get(report.id)), originalCopy = JSON.stringify(store.getCopy(copy.id));
    const first = buildAuditExport(store, report.id);
    assert.equal(first.exportInfo.formatVersion, 1); assert.equal(first.humanReview.summary.notTested, 7);
    assert.equal('beforeHtml' in first.localRemediation.items[0], false);
    assert.equal('afterHtml' in first.localRemediation.items[0], false);
    assert.deepEqual(first.localRemediation.items[0].beforeReport.summary, copy.beforeReport.summary);
    assert.equal(first.localRemediation.items[0].afterReport.summary.violationRules, 5);
    assert.equal(first.localRemediation.items[0].humanStatus, 'not-tested');
    store.saveReview(report.id, 'reader-controls', draft('Synthetic saved note; no human test performed.'));
    const second = buildAuditExport(store, report.id);
    assert.equal(second.humanReview.items.find(item => item.id === 'reader-controls')?.record.notes, 'Synthetic saved note; no human test performed.');
    assert.deepEqual(second.violations, JSON.parse(original).violations); assert.equal(second.sourceSnapshot.html, report.sourceSnapshot.html);
    const html = encodeAuditExport(second, 'html');
    for (const value of [report.target, report.engine.version, report.createdAt, 'Automatic violations', 'Human verification records', 'Offline baseline', 'Applied copy', 'Current version', 'html-lang-valid']) assert.ok(html.includes(value), value);
    assert.equal(JSON.stringify(store.get(report.id)), original); assert.equal(JSON.stringify(store.getCopy(copy.id)), originalCopy);
    assert.equal(first.humanReview.items.find(item => item.id === 'reader-controls')?.record.revision, 0);
  } finally { store.close(); }
});

test('local undo and rescan export current state without reusing an obsolete automatic result', async () => {
  const report = await reportPromise, copy = structuredClone(await copyPromise), store = new ReportStore(':memory:');
  try {
    store.save(report); store.saveCopy(copy);
    const undone = store.updateCopy({ ...copy, state: 'undone', currentReport: null }, copy.revision);
    const pending = buildAuditExport(store, report.id);
    assert.equal(pending.localRemediation.items[0].currentReport, null);
    assert.equal(pending.localRemediation.items[0].currentHash, copy.beforeHash);
    assert.ok(renderAuditHtml(pending).includes('Not rescanned after undo'));
    store.updateCopy({ ...undone, currentReport: await rescanLocalCopy(undone) }, undone.revision);
    const current = buildAuditExport(store, report.id).localRemediation.items[0];
    assert.equal(current.state, 'undone'); assert.equal(current.currentReport?.summary.violationRules, 6);
    assert.equal(current.afterReport.summary.violationRules, 5); assert.equal(current.humanStatus, 'not-tested');
  } finally { store.close(); }
});

test('copy inclusion limits are explicit and do not delete older records', async () => {
  const report = await reportPromise, copy = await copyPromise, store = new ReportStore(':memory:');
  try {
    store.save(report);
    for (let i = 0; i < 21; i++) store.saveCopy({ ...copy, id: `synthetic-copy-${i}`, createdAt: new Date(2_000_000_000_000 + i).toISOString() });
    const data = buildAuditExport(store, report.id);
    assert.equal(data.localRemediation.total, 21); assert.equal(data.localRemediation.items.length, 20); assert.equal(data.localRemediation.omitted, 1);
    assert.equal(data.localRemediation.items[0].id, 'synthetic-copy-20'); assert.ok(store.getCopy('synthetic-copy-0'));
    assert.ok(renderAuditHtml(data).includes('1 older copies omitted'));
  } finally { store.close(); }
});

test('export API supplies attachments and no-store printable content and rejects missing or invalid requests', async () => {
  const report = await reportPromise, store = new ReportStore(':memory:'); store.save(report);
  const server = await serve(store);
  try {
    const json = await fetch(`${server.base}/api/scans/${report.id}/export/json`);
    assert.equal(json.status, 200); assert.ok(json.headers.get('content-disposition')?.includes('.json'));
    assert.ok(json.headers.get('cache-control')?.includes('no-store'));
    assert.equal((await json.json()).id, report.id);
    const html = await fetch(`${server.base}/api/scans/${report.id}/export/html`);
    assert.equal(html.status, 200); assert.ok(html.headers.get('content-disposition')?.startsWith('attachment'));
    const printable = await fetch(`${server.base}/api/scans/${report.id}/print`);
    assert.equal(printable.status, 200); assert.ok(printable.headers.get('content-disposition')?.startsWith('inline'));
    assert.ok(printable.headers.get('content-security-policy')?.includes("script-src 'none'"));
    assert.ok((await printable.text()).includes('@media print'));
    assert.equal((await fetch(`${server.base}/api/scans/${report.id}/export/csv`)).status, 400);
    assert.equal((await fetch(`${server.base}/api/scans/missing/print`)).status, 404);
    assert.equal((await fetch(`${server.base}/api/scans/missing/export/json`)).status, 404);
    assert.equal((await fetch(`${server.base}/api/scans/${report.id}/export/json`, { headers: { Origin: 'https://untrusted.example' } })).status, 403);
    const readReview = store.getReview.bind(store);
    store.getReview = () => { throw new Error('Synthetic read failure'); };
    const failed = await fetch(`${server.base}/api/scans/${report.id}/export/json`);
    assert.equal(failed.status, 500); assert.ok((await failed.json()).error.includes('could not be exported'));
    store.getReview = readReview;
    assert.equal((await fetch(`${server.base}/api/scans/${report.id}/export/json`)).status, 200);
  } finally { await server.close(); store.close(); }
});

test('HTML treats hostile audit and review text as inert evidence without fetching resources', async () => {
  const report = structuredClone(await reportPromise), store = new ReportStore(':memory:');
  const payload = '</dd><script>globalThis.exportExecuted=true;fetch("https://untrusted.example/leak")</script><img src="https://untrusted.example/image" onerror="alert(1)"><svg onload="alert(2)">';
  report.target = payload; report.violations[0].help = payload; report.violations[0].helpUrl = 'javascript:alert(1)';
  report.violations[0].nodes[0].html = payload; report.scope = 'English and Unicode: İbrahim, Özkan, ğ, 世界';
  store.save(report); store.saveReview(report.id, 'reader-controls', draft(payload));
  const server = await serve(store), browser = await chromium.launch();
  try {
    const page = await browser.newPage(); const requests: string[] = [];
    page.on('request', request => requests.push(request.url()));
    await page.goto(`${server.base}/api/scans/${report.id}/print`);
    assert.equal(await page.locator('script,img,iframe,object,embed,svg,form,[onerror],[onload]').count(), 0);
    assert.equal(await page.evaluate(() => 'exportExecuted' in globalThis), false);
    assert.ok((await page.locator('body').textContent())?.includes(payload));
    assert.ok((await page.locator('body').textContent())?.includes('世界'));
    assert.ok((await page.locator('a').evaluateAll(nodes => nodes.every(node => ['http:', 'https:'].includes(new URL(node.getAttribute('href')!).protocol)))));
    assert.equal(requests.length, 1); assert.ok(requests[0].endsWith('/print'));
    const machine = JSON.parse(encodeAuditExport(buildAuditExport(store, report.id), 'json'));
    assert.equal(machine.target, payload); assert.equal(machine.humanReview.summary.pass, 0);
  } finally { await browser.close(); await server.close(); store.close(); }
});

test('legacy and incomplete evidence remain distinct and oversized exports fail without truncating', async () => {
  const legacy = structuredClone(await reportPromise) as Partial<AuditReport>;
  const legacyId = legacy.id!; delete legacy.keyboardReview; delete legacy.imageReview; delete legacy.remediation; delete legacy.sourceSnapshot;
  legacy.incomplete = [{ ...legacy.violations![0], id: 'synthetic-incomplete-check' }];
  const store = new ReportStore(':memory:');
  try {
    store.save(legacy as AuditReport);
    const data = buildAuditExport(store, legacyId);
    const html = renderAuditHtml(data);
    assert.ok(html.includes('synthetic-incomplete-check')); assert.ok(html.includes('Not collected in this saved audit.'));
    assert.ok(html.includes('No saved local corrections')); assert.equal(data.humanReview.summary.notTested, 7);
    assert.equal(escapeHtml('<>&"\''), '&lt;&gt;&amp;&quot;&#39;');
    assert.throws(() => encodeAuditExport(data, 'xml'), ExportError);
    const large = { ...data, target: 'ğ'.repeat(maxExportBytes / 2 + 1) };
    for (const format of ['json', 'html']) assert.throws(() => encodeAuditExport(large, format), error => error instanceof ExportError && error.status === 422);
    assert.equal(buildAuditExport(store, legacyId).target, legacy.target);
  } finally { store.close(); }
});
