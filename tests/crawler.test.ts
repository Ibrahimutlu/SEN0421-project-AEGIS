import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createCrawl, runCrawl, type Crawl } from '../src/crawler.js';
import { auditHtml, auditUrl, type UrlReport } from '../src/scanner.js';
import { defaultBudget, fetchPublic, type Transport, type FetchResponse } from '../src/network.js';
import { ReportStore } from '../src/store.js';
import { createApp } from '../src/app.js';

const origin = 'https://crawl.example.org';
const resolver = async () => [{ address: '93.184.216.34', family: 4 }];
const html = (links = '') => `<!doctype html><html lang="en"><title>Crawl fixture</title><body><main><h1>Crawl fixture</h1>${links}</main></body></html>`;
const pageReport = auditHtml(html());
const hooks = () => {
  const reports: UrlReport[] = [], updates: Crawl[] = [];
  return { reports, updates, onReport: (report: UrlReport) => reports.push(report), onUpdate: (crawl: Crawl) => updates.push(structuredClone(crawl)) };
};
const fakeScan: typeof auditUrl = async (url, options) => {
  const report = await pageReport; options?.signal?.throwIfAborted(); options?.onDocument?.(url);
  if (options?.totalBudget) options.totalBudget.requests++;
  return { ...report, id: crypto.randomUUID(), target: url, finalUrl: url, renderingMode: 'Synthetic static test', network: { requests: 1, bytes: 0, blocked: [], partial: false } };
};
async function clean(path: string) {
  const root = resolve(tmpdir()) + sep; assert.ok(resolve(path).startsWith(root) && resolve(path).length > root.length);
  await rm(path, { recursive: true, force: true });
}
async function waitForTerminal(base: string, id: string) {
  for (let attempt = 0; attempt < 150; attempt++) {
    const crawl = await (await fetch(`${base}/api/crawls/${id}`)).json() as Crawl;
    if (!['running', 'cancelling'].includes(crawl.state)) return crawl;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  throw new Error('Crawl did not finish within the test deadline.');
}

test('crawl input restricts URL, page and depth limits and rejects arbitrary options', () => {
  for (const input of [null, {}, { url: origin, maxPages: null }, { url: origin, maxDepth: null }, { url: origin, maxPages: 0 }, { url: origin, maxPages: 11 }, { url: origin, maxPages: '2' },
    { url: origin, maxDepth: -1 }, { url: origin, maxDepth: 3 }, { url: origin, maxDepth: 0.5 }, { url: origin, path: '../outside' },
    { url: 'https://user:password@crawl.example.org' }, { url: 'file:///private' }]) assert.throws(() => createCrawl(input));
  const crawl = createCrawl({ url: origin + '/seed#fragment', maxPages: 1, maxDepth: 0 });
  assert.equal(crawl.seed, origin + '/seed'); assert.equal(crawl.origin, origin); assert.equal(crawl.maxDepth, 0);
  assert.equal(createCrawl({ url: origin + '/one/../two?b=2&a=1#fragment' }).seed, origin + '/two?b=2&a=1');
});

test('real static crawl stays on origin, deduplicates redirects and links, and continues after page failures', async () => {
  const calls: string[] = [], saved = hooks();
  const transport: Transport = async (target): Promise<FetchResponse> => {
    assert.equal(target.address, '93.184.216.34'); calls.push(target.url.href);
    const path = target.url.pathname;
    if (path === '/seed') return { status: 302, headers: { location: '/start' }, body: Buffer.alloc(0) };
    if (path === '/redirect-a') return { status: 302, headers: { location: '/a' }, body: Buffer.alloc(0) };
    if (path === '/cross') return { status: 302, headers: { location: 'https://outside.example.org/secret' }, body: Buffer.alloc(0) };
    if (path === '/failed') return { status: 503, headers: {}, body: Buffer.alloc(0) };
    const links = path === '/start' ? '<a href="/a#one">A</a><a href="/a#two">A again</a><a href="/redirect-a">Alias</a><a href="/failed">Failure</a><a href="/cross">Outside redirect</a><a href="https://outside.example.org/">Outside link</a><a href="javascript:alert(1)">Unsupported</a><a download href="/download">Download</a><img alt="" src="http://127.0.0.1/private.png">'
      : path === '/a' ? '<a href="/deep">Deep</a><a href="/start#top">Back</a>' : '<a href="/beyond">Beyond depth</a>';
    return { status: 200, headers: { 'content-type': 'text/html' }, body: Buffer.from(html(links)) };
  };
  const crawl = await runCrawl(createCrawl({ url: origin + '/seed', maxPages: 10, maxDepth: 2 }), {
    signal: new AbortController().signal, ...saved, scan: (url, options) => auditUrl(url, { ...options, resolver, transport })
  });
  assert.deepEqual(saved.reports.map(report => new URL(report.finalUrl).pathname), ['/start', '/a', '/deep']);
  assert.equal(crawl.pages.find(page => page.url.endsWith('/redirect-a'))?.state, 'skipped');
  assert.equal(crawl.pages.filter(page => page.state === 'failed').length, 2);
  assert.ok(crawl.pages.find(page => page.url.endsWith('/cross'))?.error?.includes('origin'));
  assert.ok(!calls.some(url => url.includes('outside') || url.includes('127.0.0.1') || url.endsWith('/beyond') || url.endsWith('/download')));
  assert.ok(crawl.skipped.duplicate >= 2); assert.equal(crawl.skipped.offOrigin, 1); assert.equal(crawl.skipped.unsupported, 2);
  assert.equal(crawl.skipped.depth, 1); assert.equal(crawl.state, 'limited'); assert.equal(crawl.partial, true);
  assert.ok(saved.reports[0].network.partial); assert.ok(saved.updates.some(item => item.pages[0]?.state === 'running'));
});

test('crawl page, depth, candidate and aggregate request limits bound discovery and work', async () => {
  const scan: typeof auditUrl = async (url, options) => ({ ...await fakeScan(url, options), discovery: { links: Array.from({ length: 200 }, (_, i) => '/' + encodeURIComponent(url.slice(origin.length)) + '-' + i), total: 200, truncated: false } });
  const saved = hooks();
  const limited = await runCrawl(createCrawl({ url: origin, maxPages: 10, maxDepth: 2 }), { signal: new AbortController().signal, scan, ...saved });
  assert.equal(limited.pages.length, 10); assert.equal(limited.stopReason, 'page-limit'); assert.ok(limited.candidateLimitReached); assert.ok(limited.discovered <= 1000);
  const shallow = await runCrawl(createCrawl({ url: origin, maxDepth: 0 }), { signal: new AbortController().signal, scan, ...hooks() });
  assert.equal(shallow.pages.length, 1); assert.equal(shallow.skipped.depth, 200); assert.equal(shallow.state, 'limited');
  const budget = createCrawl({ url: origin, maxPages: 10, maxDepth: 2 }); budget.network.maxRequests = 2;
  await runCrawl(budget, { signal: new AbortController().signal, scan, ...hooks() });
  assert.equal(budget.pages.length, 2); assert.equal(budget.stopReason, 'request-limit');
  const sampled = await auditUrl(origin, { resolver, collectLinks: true, documentOrigin: origin,
    transport: async () => ({ status: 200, headers: { 'content-type': 'text/html' }, body: Buffer.from(html(Array.from({ length: 205 }, (_, i) => `<a href="/page${i}">Page ${i}</a>`).join(''))) }) });
  assert.equal(sampled.discovery?.links.length, 200); assert.equal(sampled.discovery?.total, 205); assert.equal(sampled.discovery?.truncated, true);
});

test('crawl transport validates every redirect and DNS answer and charges both budgets', async () => {
  let calls = 0;
  await assert.rejects(fetchPublic(origin, { allowedOrigin: origin, resolver, transport: async () => { calls++; return { status: 302, headers: { location: 'http://crawl.example.org/' }, body: Buffer.alloc(0) }; } }), /origin/);
  assert.equal(calls, 1);
  let resolutions = 0;
  const saved = hooks();
  const crawl = await runCrawl(createCrawl({ url: origin }), { signal: new AbortController().signal, ...saved,
    scan: (url, options) => auditUrl(url, { ...options, resolver: async () => ++resolutions === 1 ? resolver() : [{ address: '127.0.0.1', family: 4 }],
      transport: async () => { calls++; return { status: 302, headers: { location: '/rebound' }, body: Buffer.alloc(0) }; } }) });
  assert.equal(crawl.state, 'failed'); assert.equal(saved.reports.length, 0); assert.equal(resolutions, 2); assert.equal(calls, 2);
  const page = defaultBudget(), total = defaultBudget(); total.maxBytes = 10;
  await assert.rejects(fetchPublic(origin, { resolver, budget: page, totalBudget: total, transport: async () => ({ status: 200, headers: {}, body: Buffer.alloc(11) }) }), /size limit/);
  assert.equal(page.bytes, 11); assert.equal(total.bytes, 11); assert.equal(page.requests, 1); assert.equal(total.requests, 1);
  const full = defaultBudget(); full.maxRequests = 0;
  await assert.rejects(fetchPublic(origin, { resolver, totalBudget: full }), /budget/);
});

test('cancellation interrupts unresolved DNS and overall deadline preserves earlier completed audits', async () => {
  const controller = new AbortController(); let started: () => void = () => {};
  const ready = new Promise<void>(resolve => { started = resolve; });
  const pending = runCrawl(createCrawl({ url: origin }), { signal: controller.signal, ...hooks(), scan: (url, options) => auditUrl(url, { ...options, resolver: () => { started(); return new Promise(() => {}); } }) });
  await ready; controller.abort(); const cancelled = await pending;
  assert.equal(cancelled.state, 'cancelled'); assert.equal(cancelled.pages[0].state, 'cancelled');
  const saved = hooks(); let count = 0;
  const deadline = await runCrawl(createCrawl({ url: origin }), { signal: new AbortController().signal, timeoutMs: 150, ...saved,
    scan: async (url, options) => {
      if (++count === 1) return { ...await fakeScan(url, options), discovery: { links: ['/slow'], total: 1, truncated: false } };
      return auditUrl(url, { ...options, resolver: () => new Promise(() => {}) });
    } });
  assert.equal(deadline.state, 'limited'); assert.equal(deadline.stopReason, 'deadline'); assert.equal(saved.reports.length, 1); assert.equal(deadline.pages[1].state, 'cancelled');
});

test('crawl API persists partial cancellation, enforces concurrency and recovers interrupted sessions', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sds09-crawl-')); const path = join(dir, 'history.sqlite');
  let store = new ReportStore(path);
  let ready: () => void = () => {}; const waiting = new Promise<void>(resolve => { ready = resolve; });
  const app = createApp({ store, runUrl: async (url, options) => {
    if (url.endsWith('/slow')) { ready(); return auditUrl(url, { ...options, resolver: () => new Promise(() => {}) }); }
    return { ...await fakeScan(url, options), discovery: { links: ['/slow'], total: 1, truncated: false } };
  } });
  const server = app.listen(0, '127.0.0.1'); await new Promise<void>(resolve => server.once('listening', resolve));
  const address = server.address(); assert.ok(address && typeof address !== 'string'); const base = `http://127.0.0.1:${address.port}`;
  const post = (url: string, body: unknown = {}, headers = {}) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(body) });
  try {
    assert.equal((await post('/api/crawls', { url: origin }, { Origin: 'https://untrusted.example' })).status, 403);
    assert.equal((await post('/api/crawls', { url: origin, maxPages: 20 })).status, 400);
    const start = await post('/api/crawls', { url: origin, maxPages: 5, maxDepth: 1 }); assert.equal(start.status, 202);
    const crawl = await start.json(); await waiting;
    for (const [url, body] of [['/api/crawls', { url: origin }], ['/api/scans', { url: origin }], ['/api/scans/demo', { example: 'issues' }], ['/api/scans/missing/copies', { recommendationIds: ['one'] }]] as const) assert.equal((await post(url, body)).status, 429);
    assert.equal((await post(`/api/crawls/${crawl.id}/cancel`)).status, 202);
    const cancelled = await waitForTerminal(base, crawl.id); assert.equal(cancelled.state, 'cancelled');
    assert.equal(cancelled.pages.filter(page => page.state === 'completed').length, 1);
    const scanId = cancelled.pages[0].scanId!; assert.equal(store.getReview(scanId)?.summary.notTested, 7);
    assert.equal((await post(`/api/crawls/${crawl.id}/cancel`)).status, 409);
    assert.equal((await fetch(base + '/api/crawls/missing')).status, 404);
    const again = await post('/api/crawls', { url: origin, maxPages: 1, maxDepth: 0 }); assert.equal(again.status, 202); await waitForTerminal(base, (await again.json()).id);
    await app.locals.stopCrawls();
    const original = JSON.stringify(store.get(scanId));
    const interrupted = createCrawl({ url: origin }); store.saveCrawl(interrupted);
    store.close(); store = new ReportStore(path); createApp({ store });
    assert.equal(store.getCrawl(crawl.id)?.state, 'cancelled'); assert.equal(store.getCrawl(interrupted.id)?.state, 'interrupted');
    assert.equal(JSON.stringify(store.get(scanId)), original); assert.ok(store.listCrawls().some(item => item.id === crawl.id));
  } finally { await app.locals.stopCrawls(); await new Promise<void>(resolve => server.close(() => resolve())); store.close(); await clean(dir); }
});

test('schema 4 migration preserves schema 3 tables and failed migration rolls back', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sds09-crawl-schema-')); const path = join(dir, 'history.sqlite');
  try {
    let store = new ReportStore(path); const report = await pageReport; store.save(report); store.close();
    const old = new DatabaseSync(path); old.exec("DROP TABLE crawls; INSERT INTO local_copies VALUES('keep', '" + report.id + "', 'test', 1, '{\"sentinel\":true}'); PRAGMA user_version = 3;");
    const before = old.prepare('SELECT report_json FROM scans').get()?.report_json; old.close();
    store = new ReportStore(path); store.close();
    const current = new DatabaseSync(path);
    assert.equal(current.prepare('SELECT report_json FROM scans').get()?.report_json, before);
    assert.equal(current.prepare('SELECT copy_json FROM local_copies').get()?.copy_json, '{"sentinel":true}');
    assert.equal(current.prepare('PRAGMA user_version').get()?.user_version, 4);
    current.exec('PRAGMA user_version = 3;'); current.close();
    assert.throws(() => new ReportStore(path), /already exists/);
    const inspect = new DatabaseSync(path);
    try { inspect.exec('BEGIN IMMEDIATE'); assert.equal(inspect.prepare('PRAGMA user_version').get()?.user_version, 3); assert.equal(inspect.prepare('SELECT report_json FROM scans').get()?.report_json, before); inspect.exec('COMMIT'); }
    finally { inspect.close(); }
  } finally { await clean(dir); }
});
