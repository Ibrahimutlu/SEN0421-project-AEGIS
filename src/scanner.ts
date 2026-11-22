import { chromium, type Page } from 'playwright';
import axe from 'axe-core';
import { randomUUID, createHash } from 'node:crypto';
import { collectContrast } from './contrast.js';
import { criteriaForTags } from './standards.js';
import { collectImageContext, guidanceForRule } from './semantic-guidance.js';
import { probeKeyboard, type KeyboardMode } from './keyboard.js';
import { collectRemediation } from './remediation.js';
import { defaultBudget, fetchPublic, parseTarget, ScanError, type FetchResponse, type Resolver, type Transport, type NetworkBudget } from './network.js';

declare global {
  interface Window { axe: typeof axe; }
}

export const wcagTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

export async function auditPage(page: Page, target: string, keyboardMode: KeyboardMode = 'current-page', options: { captureSnapshot?: boolean } = {}) {
  await page.evaluate(axe.source);
  const results = await page.evaluate(async (tags) => {
    return window.axe.run(document, { runOnly: { type: 'tag', values: tags } });
  }, wcagTags);
  const simplify = (items: typeof results.violations) => items.map(item => ({
    id: item.id, impact: item.impact, description: item.description,
    help: item.help, helpUrl: item.helpUrl, tags: item.tags, criteria: criteriaForTags(item.tags),
    guidance: guidanceForRule(item.id),
    nodes: item.nodes.map(node => ({
      target: node.target, html: node.html, failureSummary: node.failureSummary ?? null,
      checks: [...node.any, ...node.all, ...node.none].map(check => ({ id: check.id, message: check.message, data: check.data }))
    }))
  }));
  const violations = simplify(results.violations), incomplete = simplify(results.incomplete);
  const contrast = await collectContrast(page);
  const remediation = await collectRemediation(page, violations, incomplete, contrast);
  const html = options.captureSnapshot === false ? null : await page.content();
  const sourceSnapshot = {
    available: html !== null && Buffer.byteLength(html, 'utf8') <= 2 * 1024 * 1024,
    html: html !== null && Buffer.byteLength(html, 'utf8') <= 2 * 1024 * 1024 ? html : null,
    sha256: html !== null && Buffer.byteLength(html, 'utf8') <= 2 * 1024 * 1024 ? createHash('sha256').update(html).digest('hex') : null,
    format: 'rendered-dom', maxBytes: 2 * 1024 * 1024,
    scope: options.captureSnapshot === false ? 'HTML is retained in its separate local-copy workspace.' : 'Captured rendered HTML before keyboard probing; not the authored source file. Local remediation requires an offline static baseline.'
  };
  return {
    id: randomUUID(), createdAt: new Date().toISOString(), target,
    standard: 'WCAG 2.1', level: 'AA', engine: { name: 'axe-core', version: axe.version },
    scope: 'Automated audit of one page; this is not a full conformance statement.',
    summary: {
      violationRules: results.violations.length,
      affectedNodes: results.violations.reduce((count, item) => count + item.nodes.length, 0),
      passedRules: results.passes.length, needsReview: results.incomplete.length
    },
    violations, incomplete,
    semanticGuidanceVersion: 1,
    imageReview: await collectImageContext(page),
    contrast, remediation, sourceSnapshot,
    keyboardReview: await probeKeyboard(page, keyboardMode),
    manualChecks: [
      'Keyboard access to all functions and logical focus order',
      'Screen reader meaning, states and error announcements',
      'Contextual accuracy of image alternatives'
    ]
  };
}

export async function auditHtml(html: string, target = 'local-fixture') {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' });
    await context.route('**/*', route => route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(20_000);
    await page.setContent(html, { waitUntil: 'load', timeout: 15_000 });
    return await auditPage(page, target, 'controlled-fixture');
  } finally {
    await browser.close();
  }
}

export type AuditReport = Awaited<ReturnType<typeof auditPage>>;
export type UrlReport = AuditReport & {
  renderingMode: string; finalUrl: string;
  discovery?: { links: (string | null)[]; total: number; truncated: boolean };
  network: { requests: number; bytes: number; blocked: { url: string; reason: string }[]; partial: boolean };
};

export async function auditUrl(input: string, options: {
  timeoutMs?: number; signal?: AbortSignal; resolver?: Resolver; transport?: Transport;
  totalBudget?: NetworkBudget; documentOrigin?: string; collectLinks?: boolean; onDocument?: (url: string) => void;
} = {}): Promise<UrlReport> {
  const target = parseTarget(input).href;
  const signal = AbortSignal.any([AbortSignal.timeout(options.timeoutMs ?? 30_000), ...(options.signal ? [options.signal] : [])]);
  const budget = defaultBudget();
  const networkOptions = { signal, budget, resolver: options.resolver, transport: options.transport, totalBudget: options.totalBudget };
  const first = await fetchPublic(target, { ...networkOptions, allowedOrigin: options.documentOrigin }).catch(error => {
    if (signal.aborted) throw new ScanError('The scan exceeded its time limit or was cancelled.', 504);
    if (error instanceof ScanError) throw error;
    throw new ScanError('The target could not be reached or its certificate could not be verified.', 422);
  });
  if (first.status >= 400) throw new ScanError(`The target returned HTTP ${first.status}.`, 422);
  if (!/text\/html|application\/xhtml\+xml/i.test(first.headers['content-type'] ?? '')) {
    throw new ScanError('The target must return an HTML page.', 422);
  }
  options.onDocument?.(first.finalUrl);
  const browser = await chromium.launch({ headless: true });
  const abort = () => { void browser.close(); };
  signal.addEventListener('abort', abort, { once: true });
  try {
    signal.throwIfAborted();
    const context = await browser.newContext({
      javaScriptEnabled: true, serviceWorkers: 'block', acceptDownloads: false,
      viewport: { width: 1280, height: 800 }
    });
    await context.routeWebSocket('**/*', socket => socket.close());
    const blocked: { url: string; reason: string }[] = [];
    const page = await context.newPage();
    let initial = true;
    await context.route('**/*', async route => {
      const request = route.request();
      try {
        signal.throwIfAborted();
        if (request.method() !== 'GET' || !['document', 'stylesheet', 'image', 'font'].includes(request.resourceType()) || request.frame() !== page.mainFrame()) {
          throw new ScanError('Scripts, frames, workers and active requests are disabled in static mode.');
        }
        let response: FetchResponse;
        if (initial && request.isNavigationRequest() && request.url() === first.finalUrl) {
          initial = false;
          response = first;
        } else {
          if (options.documentOrigin && request.isNavigationRequest()) throw new ScanError('Automatic document navigation is excluded from crawling.');
          response = await fetchPublic(request.url(), networkOptions);
        }
        const encoding = response.headers['content-encoding'];
        if (encoding && encoding !== 'identity') throw new ScanError('Compressed resources are not supported in static mode.');
        await route.fulfill({ status: response.status, body: response.body,
          headers: { 'content-type': response.headers['content-type'] ?? 'application/octet-stream', 'cache-control': 'no-store',
            'content-security-policy': "script-src 'none'; worker-src 'none'; frame-src 'none'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'" } });
      } catch (error) {
        blocked.push({ url: request.url(), reason: error instanceof Error ? error.message : 'Request blocked.' });
        await route.abort('blockedbyclient').catch(() => {});
      }
    });
    await page.goto(first.finalUrl, { waitUntil: 'load', timeout: 15_000 });
    if (blocked.some(item => item.url === first.finalUrl)) throw new ScanError('The main document could not be rendered.', 422);
    if (options.documentOrigin && page.url() !== first.finalUrl) throw new ScanError('The document navigated away before its audit.', 422);
    const discovery = options.collectLinks ? await page.evaluate(() => {
      const nodes = document.querySelectorAll('a[href],area[href]');
      return { total: nodes.length, truncated: nodes.length > 200,
        links: [...nodes].slice(0, 200).map(node => {
          const href = node.getAttribute('href') ?? '';
          return href.length <= 2048 && !node.hasAttribute('download') ? href : null;
        }) };
    }) : undefined;
    const report = await auditPage(page, target, 'static-page');
    signal.throwIfAborted();
    return { ...report, renderingMode: 'Static HTML and CSS; site JavaScript, frames and authenticated states are excluded.',
      finalUrl: page.url(), ...(discovery ? { discovery } : {}), network: { requests: budget.requests, bytes: budget.bytes, blocked, partial: blocked.length > 0 } };
  } catch (error) {
    if (signal.aborted) throw new ScanError('The scan exceeded its time limit or was cancelled.', 504);
    if (error instanceof ScanError) throw error;
    throw new ScanError('The page could not be rendered. Check its address and availability.', 422);
  } finally {
    signal.removeEventListener('abort', abort);
    await browser.close();
  }
}
