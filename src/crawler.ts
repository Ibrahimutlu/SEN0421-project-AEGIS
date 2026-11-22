import { randomUUID } from 'node:crypto';
import { auditUrl, type UrlReport } from './scanner.js';
import { parseTarget, ScanError, type NetworkBudget } from './network.js';

export const crawlLimits = { maxPages: 10, maxDepth: 2, linksPerPage: 200, candidates: 1000, timeoutMs: 120_000, maxRequests: 200, maxBytes: 50 * 1024 * 1024 };
type CrawlPage = { url: string; depth: number; state: 'running' | 'completed' | 'failed' | 'skipped' | 'cancelled'; finalUrl?: string; scanId?: string; error?: string };
export type Crawl = {
  id: string; createdAt: string; updatedAt: string; seed: string; origin: string; maxPages: number; maxDepth: number;
  state: 'running' | 'cancelling' | 'completed' | 'limited' | 'cancelled' | 'failed' | 'interrupted';
  stopReason: string | null; error: string | null; pages: CrawlPage[]; pending: number; discovered: number;
  skipped: { duplicate: number; offOrigin: number; unsupported: number; depth: number };
  linkLimitReached: boolean; candidateLimitReached: boolean; partial: boolean;
  network: NetworkBudget; limits: typeof crawlLimits; scope: string;
};
export function createCrawl(input: unknown): Crawl {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => !['url', 'maxPages', 'maxDepth'].includes(key))) throw new ScanError('Provide a URL, page limit and depth limit only.');
  const value = input as { url?: unknown; maxPages?: unknown; maxDepth?: unknown };
  if (typeof value.url !== 'string') throw new ScanError('A public seed URL is required.');
  const seed = parseTarget(value.url);
  const maxPages = value.maxPages === undefined ? 5 : value.maxPages, maxDepth = value.maxDepth === undefined ? 1 : value.maxDepth;
  if (typeof maxPages !== 'number' || !Number.isInteger(maxPages) || maxPages < 1 || maxPages > crawlLimits.maxPages) throw new ScanError('Choose a page limit from 1 to 10.');
  if (typeof maxDepth !== 'number' || !Number.isInteger(maxDepth) || maxDepth < 0 || maxDepth > crawlLimits.maxDepth) throw new ScanError('Choose a depth from 0 to 2.');
  const now = new Date().toISOString();
  return { id: randomUUID(), createdAt: now, updatedAt: now, seed: seed.href, origin: seed.origin, maxPages, maxDepth,
    state: 'running', stopReason: null, error: null, pages: [], pending: 1, discovered: 1,
    skipped: { duplicate: 0, offOrigin: 0, unsupported: 0, depth: 0 }, linkLimitReached: false, candidateLimitReached: false, partial: false,
    network: { requests: 0, bytes: 0, maxRequests: crawlLimits.maxRequests, maxBytes: crawlLimits.maxBytes }, limits: { ...crawlLimits },
    scope: 'Limited same-origin static crawl. Only discovered HTML links are sampled. Each completed page has its own saved audit and untested human checklist. This is not a full-site inventory or WCAG conformance statement.' };
}
class DuplicateDocument extends ScanError {}
export async function runCrawl(crawl: Crawl, options: {
  signal: AbortSignal; scan?: typeof auditUrl; onUpdate: (crawl: Crawl) => void; onReport: (report: UrlReport) => void;
  timeoutMs?: number;
}): Promise<Crawl> {
  const signal = AbortSignal.any([options.signal, AbortSignal.timeout(options.timeoutMs ?? crawlLimits.timeoutMs)]);
  const queue = [{ url: crawl.seed, depth: 0 }], seen = new Set([crawl.seed]), completed = new Set<string>();
  const update = () => { crawl.updatedAt = new Date().toISOString(); crawl.pending = queue.length; options.onUpdate(crawl); };
  try {
    while (queue.length && crawl.pages.length < crawl.maxPages) {
      signal.throwIfAborted();
      if (crawl.network.requests >= crawl.network.maxRequests || crawl.network.bytes >= crawl.network.maxBytes) break;
      const next = queue.shift()!;
      if (completed.has(next.url)) { crawl.skipped.duplicate++; continue; }
      const entry: CrawlPage = { ...next, state: 'running' }; crawl.pages.push(entry); update();
      try {
        const report = await (options.scan ?? auditUrl)(next.url, { signal, totalBudget: crawl.network, documentOrigin: crawl.origin, collectLinks: true,
          onDocument: url => { if (completed.has(url)) throw new DuplicateDocument('The redirect target already has a saved audit.', 409); } });
        signal.throwIfAborted();
        if (parseTarget(report.finalUrl).origin !== crawl.origin) throw new ScanError('The page leaves the crawl origin.', 422);
        options.onReport(report); entry.state = 'completed'; entry.finalUrl = report.finalUrl; entry.scanId = report.id;
        completed.add(next.url); completed.add(report.finalUrl);
        if (seen.size < crawlLimits.candidates) seen.add(report.finalUrl);
        else if (!seen.has(report.finalUrl)) crawl.candidateLimitReached = true;
        for (let index = queue.length - 1; index >= 0; index--) {
          if (completed.has(queue[index].url)) { queue.splice(index, 1); crawl.skipped.duplicate++; }
        }
        crawl.partial ||= report.network.partial;
        crawl.linkLimitReached ||= report.discovery?.truncated ?? false;
        for (const href of report.discovery?.links ?? []) {
          if (href === null) { crawl.skipped.unsupported++; continue; }
          let url: string;
          try { url = parseTarget(new URL(href, report.finalUrl).href).href; }
          catch { crawl.skipped.unsupported++; continue; }
          if (new URL(url).origin !== crawl.origin) { crawl.skipped.offOrigin++; continue; }
          if (seen.has(url) || completed.has(url)) { crawl.skipped.duplicate++; continue; }
          if (next.depth >= crawl.maxDepth) { crawl.skipped.depth++; continue; }
          if (seen.size >= crawlLimits.candidates) { crawl.candidateLimitReached = true; continue; }
          seen.add(url); queue.push({ url, depth: next.depth + 1 });
        }
        crawl.discovered = seen.size;
      } catch (error) {
        if (signal.aborted) { entry.state = 'cancelled'; throw error; }
        if (error instanceof DuplicateDocument) { entry.state = 'skipped'; crawl.skipped.duplicate++; }
        else { entry.state = 'failed'; crawl.partial = true; }
        entry.error = error instanceof Error ? error.message : 'The page could not be audited.';
      }
      update();
    }
    if (crawl.network.requests >= crawl.network.maxRequests) crawl.stopReason = 'request-limit';
    else if (crawl.network.bytes >= crawl.network.maxBytes) crawl.stopReason = 'byte-limit';
    else if (queue.length) crawl.stopReason = 'page-limit';
    else if (crawl.linkLimitReached || crawl.candidateLimitReached || crawl.skipped.depth) crawl.stopReason = 'discovery-limit';
    else crawl.stopReason = 'queue-exhausted';
    crawl.state = completed.size === 0 ? 'failed' : crawl.stopReason === 'queue-exhausted' ? 'completed' : 'limited';
    if (crawl.state === 'failed') crawl.error = 'No page audit completed. Inspect the page errors.';
  } catch (error) {
    crawl.state = options.signal.aborted ? 'cancelled' : signal.aborted ? 'limited' : 'failed';
    crawl.stopReason = options.signal.aborted ? 'cancelled' : signal.aborted ? 'deadline' : 'error';
    crawl.error = signal.aborted ? (options.signal.aborted ? 'The crawl was cancelled; completed page audits were preserved.' : 'The crawl reached its overall deadline; completed page audits were preserved.') : error instanceof Error ? error.message : 'The crawl failed.';
  }
  crawl.partial ||= crawl.state !== 'completed'; update(); return crawl;
}
