import { createHash, randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium, type Page } from 'playwright';
import { auditPage, type AuditReport } from './scanner.js';

export class CopyError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
export const copyPolicy = "default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'; object-src 'none'";
const maxHtmlBytes = 2 * 1024 * 1024;
export const htmlHash = (html: string) => createHash('sha256').update(html).digest('hex');
type OfflineAudit = AuditReport & { renderingMode: string };
type Edit = { recommendationId: string; attribute: 'lang'; before: string; after: string };
export type LocalCopy = {
  id: string; scanId: string; createdAt: string; revision: number; state: 'applied' | 'undone';
  beforeHtml: string; afterHtml: string; beforeHash: string; afterHash: string; sourceHash: string;
  diff: string | null; diffLimitReached: boolean; edits: Edit[];
  beforeReport: OfflineAudit; afterReport: OfflineAudit; currentReport: OfflineAudit | null;
  sanitization: { removedElements: number; removedAttributes: number };
  humanStatus: 'not-tested'; scope: string;
};

export function selectedEdits(report: AuditReport, input: unknown): Edit[] {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => key !== 'recommendationIds')) throw new CopyError('Choose recommendation IDs only.');
  const ids = (input as { recommendationIds?: unknown }).recommendationIds;
  if (!Array.isArray(ids) || ids.length !== 1 || typeof ids[0] !== 'string') throw new CopyError('Select one supported language-format correction.');
  const item = report.remediation?.items.find(item => item.id === ids[0]);
  const edit = item?.mechanicalEdit;
  if (!item || item.decision !== 'deterministic-candidate' || item.findingKind !== 'violation' || item.ruleId !== 'html-lang-valid' || item.family !== 'language-format'
    || item.selector !== 'html' || edit?.attribute !== 'lang' || typeof edit.before !== 'string' || typeof edit.after !== 'string'
    || !/^[a-z]{2}_[a-z]{2}$/i.test(edit.before) || edit.after.toLowerCase() !== edit.before.replace('_', '-').toLowerCase()) throw new CopyError('This recommendation is not an applicable mechanical correction.');
  try {
    if (Intl.getCanonicalLocales(edit.before.replace('_', '-'))[0] !== edit.after || !Intl.DateTimeFormat.supportedLocalesOf([edit.after]).length) throw new Error();
  } catch { throw new CopyError('The proposed language format could not be validated.'); }
  return [{ recommendationId: ids[0], attribute: 'lang', before: edit.before, after: edit.after }];
}
export function copyRevision(input: unknown) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length !== 1 || !('revision' in input)) throw new CopyError('A revision is required.');
  const revision = (input as { revision: number }).revision;
  if (!Number.isSafeInteger(revision) || revision < 1 || revision >= Number.MAX_SAFE_INTEGER) throw new CopyError('A valid revision is required.');
  return revision;
}
export function localDiff(before: string, after: string) {
  const a = before.split('\n'), b = after.split('\n');
  let first = 0, endA = a.length, endB = b.length;
  while (first < endA && first < endB && a[first] === b[first]) first++;
  if (first === endA && first === endB) return '';
  while (endA > first && endB > first && a[endA - 1] === b[endB - 1]) { endA--; endB--; }
  const start = Math.max(0, first - 3), finishA = Math.min(a.length, endA + 3), finishB = Math.min(b.length, endB + 3);
  const lines = ['--- local-before.html', '+++ local-after.html', `@@ -${start + 1},${finishA - start} +${start + 1},${finishB - start} @@`,
    ...a.slice(start, first).map(line => ` ${line}`), ...a.slice(first, endA).map(line => `-${line}`),
    ...b.slice(first, endB).map(line => `+${line}`), ...a.slice(endA, finishA).map(line => ` ${line}`)];
  const diff = lines.join('\n') + '\n';
  return Buffer.byteLength(diff, 'utf8') <= 128 * 1024 ? diff : null;
}
function checkHtml(html: string) {
  if (Buffer.byteLength(html, 'utf8') > maxHtmlBytes) throw new CopyError('The local HTML exceeds the 2 MiB copy limit.', 422);
}
async function offline<T>(html: string, signal: AbortSignal | undefined, task: (page: Page, reload: (html: string) => Promise<void>) => Promise<T>): Promise<T> {
  checkHtml(html);
  const deadline = AbortSignal.any([AbortSignal.timeout(30_000), ...(signal ? [signal] : [])]);
  if (deadline.aborted) throw new CopyError('The local-copy operation was cancelled.', 504);
  const browser = await chromium.launch();
  const abort = () => { void browser.close(); };
  deadline.addEventListener('abort', abort, { once: true });
  try {
    deadline.throwIfAborted();
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block', acceptDownloads: false });
    await context.routeWebSocket('**/*', socket => socket.close());
    const page = await context.newPage(); page.setDefaultTimeout(10_000);
    let initial = false, documentHtml = html;
    await context.route('**/*', async route => {
      const request = route.request();
      if (initial && request.method() === 'GET' && request.isNavigationRequest() && request.frame() === page.mainFrame() && request.url() === 'https://snapshot.invalid/') {
        initial = false;
        await route.fulfill({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': `sandbox allow-scripts; ${copyPolicy}` }, body: documentHtml });
      } else await route.abort('blockedbyclient');
    });
    const reload = async (content: string) => {
      checkHtml(content); documentHtml = content; initial = true;
      await page.goto('https://snapshot.invalid/', { waitUntil: 'load', timeout: 10_000 });
    };
    await reload(html);
    const result = await task(page, reload);
    deadline.throwIfAborted();
    return result;
  } catch (error) {
    if (deadline.aborted) throw new CopyError('The local-copy operation timed out or was cancelled.', 504);
    if (error instanceof CopyError) throw error;
    throw new CopyError('The captured HTML could not be processed as an offline static copy.', 422);
  } finally { deadline.removeEventListener('abort', abort); await browser.close(); }
}
const auditOffline = async (page: Page, target: string): Promise<OfflineAudit> => ({
  ...await auditPage(page, target, 'offline-copy', { captureSnapshot: false }),
  renderingMode: 'Offline static copy: author scripts, frames and external resources are disabled. Compare only with the offline baseline.'
});
export async function createLocalCopy(report: AuditReport, input: unknown, signal?: AbortSignal): Promise<LocalCopy> {
  const edits = selectedEdits(report, input);
  const snapshot = report.sourceSnapshot;
  if (!snapshot?.available || typeof snapshot.html !== 'string' || snapshot.sha256 !== htmlHash(snapshot.html)) throw new CopyError('This audit has no valid captured HTML. Run a new audit before creating a local copy.', 409);
  const id = randomUUID();
  return offline(snapshot.html, signal, async (page, reload) => {
    const reader = await page.evaluateHandle<(policy: string) => { html: string; removedElements: number; removedAttributes: number }>(await readFile(new URL('./static-copy.js', import.meta.url), 'utf8'));
    let sanitized;
    try { sanitized = await reader.evaluate((fn, policy) => fn(policy), copyPolicy); } finally { await reader.dispose(); }
    checkHtml(sanitized.html);
    await reload(sanitized.html);
    const matches = await page.evaluate(before => document.contentType === 'text/html' && !document.documentElement.hasAttribute('xml:lang') && document.documentElement.getAttribute('lang') === before, edits[0].before);
    if (!matches) throw new CopyError('The snapshot no longer matches the selected correction.', 409);
    const beforeReport = await auditOffline(page, `local-copy:${id}:baseline`);
    await page.evaluate(value => document.documentElement.setAttribute('lang', value), edits[0].after);
    const afterHtml = '<!doctype html>\n' + await page.locator('html').evaluate(html => html.outerHTML);
    checkHtml(afterHtml);
    const afterReport = await auditOffline(page, `local-copy:${id}:applied`);
    const diff = localDiff(sanitized.html, afterHtml);
    if (sanitized.html === afterHtml || afterReport.violations.some(item => item.id === 'html-lang-valid')) throw new CopyError('The selected correction did not pass its local rescan.', 422);
    return { id, scanId: report.id, createdAt: new Date().toISOString(), revision: 1, state: 'applied',
      beforeHtml: sanitized.html, afterHtml, beforeHash: htmlHash(sanitized.html), afterHash: htmlHash(afterHtml), sourceHash: snapshot.sha256!,
      diff, diffLimitReached: diff === null, edits, beforeReport, afterReport, currentReport: afterReport,
      sanitization: { removedElements: sanitized.removedElements, removedAttributes: sanitized.removedAttributes }, humanStatus: 'not-tested',
      scope: 'A local offline static copy stored separately from its original audit. Before/after counts use the same offline baseline; they are not a live-page conformance claim. Scripts, active content and external resources are excluded. Human checks require a fresh review.' };
  });
}
export async function rescanLocalCopy(copy: LocalCopy, signal?: AbortSignal) {
  const html = copy.state === 'applied' ? copy.afterHtml : copy.beforeHtml;
  if (htmlHash(html) !== (copy.state === 'applied' ? copy.afterHash : copy.beforeHash)) throw new CopyError('Local-copy integrity check failed.', 409);
  return offline(html, signal, page => auditOffline(page, `local-copy:${copy.id}:${copy.state}`));
}
export function copyDetails(copy: LocalCopy) {
  const { beforeHtml: _before, afterHtml: _after, ...details } = copy;
  return { ...details, currentHash: copy.state === 'applied' ? copy.afterHash : copy.beforeHash };
}
