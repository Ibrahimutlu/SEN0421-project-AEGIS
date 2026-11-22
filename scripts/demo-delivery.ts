import assert from 'node:assert/strict';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { auditHtml, auditUrl } from '../src/scanner.js';
import { ReportStore } from '../src/store.js';
import { createLocalCopy, rescanLocalCopy } from '../src/local-copy.js';
import { buildAuditExport, encodeAuditExport } from '../src/audit-export.js';
import { createCrawl, runCrawl } from '../src/crawler.js';
import type { Transport, FetchResponse } from '../src/network.js';

const output = new URL('../artifacts/delivery-demo/', import.meta.url); await mkdir(output, { recursive: true });
const store = new ReportStore(':memory:');
async function save(name: string, value: unknown) { await writeFile(new URL(name, output), JSON.stringify(value, null, 2) + '\n'); }
try {
  const fixture = async (name: string) => auditHtml(await readFile(new URL(`../fixtures/${name}.html`, import.meta.url), 'utf8'), `fixture:${name}`);
  const issues = await fixture('issues'), corrected = await fixture('accessible'), remediation = await fixture('remediation');
  assert.equal(issues.summary.violationRules, 5); assert.equal(corrected.summary.violationRules, 0);
  for (const report of [issues, corrected, remediation]) store.save(report);
  const recommendation = remediation.remediation.items.find(item => item.decision === 'deterministic-candidate'); assert.ok(recommendation);
  const copy = await createLocalCopy(remediation, { recommendationIds: [recommendation.id] }); store.saveCopy(copy);
  assert.equal(copy.beforeReport.summary.violationRules, 6); assert.equal(copy.afterReport.summary.violationRules, 5);
  await writeFile(new URL('local-applied.html', output), copy.afterHtml);
  await writeFile(new URL('language-change.diff', output), copy.diff!);
  await save('applied-comparison.json', buildAuditExport(store, remediation.id));
  const restored = store.updateCopy({ ...copy, state: 'undone', currentReport: null }, copy.revision);
  const currentReport = await rescanLocalCopy(restored); assert.equal(currentReport.summary.violationRules, 6);
  store.updateCopy({ ...restored, currentReport }, restored.revision);
  await save('restored-comparison.json', buildAuditExport(store, remediation.id));
  await writeFile(new URL('known-issues.html', output), encodeAuditExport(buildAuditExport(store, issues.id), 'html'));
  await save('known-issues.json', buildAuditExport(store, issues.id));
  await save('corrected.json', buildAuditExport(store, corrected.id));
  const origin = 'https://delivery.example.org';
  const transport: Transport = async (target): Promise<FetchResponse> => {
    assert.equal(target.address, '93.184.216.34'); assert.equal(target.url.origin, origin);
    if (target.url.pathname === '/unavailable') return { status: 503, headers: {}, body: Buffer.alloc(0) };
    const links = target.url.pathname === '/' ? '<a href="/child">Child</a><a href="/child#again">Duplicate</a><a href="/unavailable">Unavailable</a><a href="https://outside.example.org/">Other origin</a>' : '';
    return { status: 200, headers: { 'content-type': 'text/html' }, body: Buffer.from(`<!doctype html><html lang="en"><title>Delivery fixture</title><main><h1>Delivery fixture</h1>${links}</main></html>`) };
  };
  const crawl = createCrawl({ url: origin, maxPages: 4, maxDepth: 1 });
  await runCrawl(crawl, { signal: new AbortController().signal,
    scan: (url, options) => auditUrl(url, { ...options, resolver: async () => [{ address: '93.184.216.34', family: 4 }], transport }),
    onReport: report => store.save(report), onUpdate: value => store.saveCrawl(value) });
  assert.equal(crawl.pages.filter(page => page.state === 'completed').length, 2);
  assert.equal(crawl.pages.filter(page => page.state === 'failed').length, 1);
  assert.equal(crawl.skipped.offOrigin, 1); assert.ok(crawl.skipped.duplicate >= 1);
  await save('controlled-crawl.json', crawl);
  const result = { passed: true, mode: 'controlled fixtures and pinned in-memory transport; no external website requested',
    knownIssueRules: 5, correctedRules: 0, offlineBaselineRules: 6, appliedRules: 5, restoredRules: 6,
    crawlCompletedPages: 2, crawlFailedPages: 1, humanChecksPerformed: false,
    humanRecords: [issues, corrected, remediation].map(report => ({ target: report.target, ...store.getReview(report.id)!.summary })) };
  assert.ok(result.humanRecords.every(review => review.notTested === 7));
  await save('result.json', result); console.log(JSON.stringify(result, null, 2));
} finally { store.close(); }
