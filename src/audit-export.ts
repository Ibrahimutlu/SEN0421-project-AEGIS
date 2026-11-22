import type { ReportStore } from './store.js';
import type { AuditReport } from './scanner.js';

export const maxExportBytes = 16 * 1024 * 1024;
export const exportPolicy = "default-src 'none'; style-src 'unsafe-inline'; script-src 'none'; img-src 'none'; font-src 'none'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
export class ExportError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
export function buildAuditExport(store: ReportStore, id: string) {
  const snapshot = store.exportSnapshot(id);
  if (!snapshot) throw new ExportError('Scan not found.', 404);
  return { ...snapshot.report, humanReview: snapshot.humanReview,
    exportInfo: { formatVersion: 1, generatedAt: new Date().toISOString(), source: 'Saved audit with current saved review and local-copy records.',
      scope: 'Original automatic evidence is preserved. Unsaved form edits are excluded. Human results are user-recorded assertions, not verified by export.' },
    localRemediation: { items: snapshot.copies, total: snapshot.totalCopies, limit: 20, omitted: Math.max(0, snapshot.totalCopies - snapshot.copies.length),
      scope: 'The latest 20 local copies are included with offline baseline, applied and current audit evidence. Raw local HTML is excluded; use its separate HTML download. Counts must not be compared with the original live page. Human checks for copies remain Not tested.' }
  };
}
export type AuditExport = ReturnType<typeof buildAuditExport>;
export const escapeHtml = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]!));
const e = escapeHtml;
const time = (value: unknown) => typeof value === 'string' && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : 'Not recorded';
const text = (value: unknown) => e(value || 'Not recorded');
function link(url: string, label: string) {
  try {
    const parsed = new URL(url);
    if (['https:', 'http:'].includes(parsed.protocol) && !parsed.username && !parsed.password) return `<a href="${e(parsed.href)}" rel="noreferrer">${e(label)}</a>`;
  } catch {}
  return e(label);
}
const list = (values: string[]) => values.length ? `<ul>${values.map(value => `<li>${e(value)}</li>`).join('')}</ul>` : '<p>None recorded.</p>';
function findings(items: AuditReport['violations']) {
  if (!items.length) return '<p>None recorded in this audit. Human verification is still required.</p>';
  return items.map(item => `<article class="finding"><h3>${e(item.id)}: ${e(item.help)}</h3>
    <p><strong>Impact:</strong> ${e(item.impact ?? 'Unspecified')} | ${link(item.helpUrl, 'Rule documentation')}</p><p>${e(item.description)}</p>
    <p><strong>Criteria:</strong> ${item.criteria.map(criterion => link(criterion.url, `WCAG ${criterion.code}`)).join(', ') || 'See rule documentation.'}</p>
    ${item.guidance ? `<p>${e(item.guidance.explanation)}</p><p><strong>Human verification:</strong> ${e(item.guidance.humanVerification)}</p>` : ''}
    ${item.nodes.map((node, index) => `<section class="node"><h4>Element ${index + 1}</h4><p><strong>Selector:</strong> <code>${e(JSON.stringify(node.target))}</code></p>
      <pre>${e(node.html)}</pre>${node.failureSummary ? `<pre>${e(node.failureSummary)}</pre>` : ''}
      ${list(node.checks.map(check => `${check.id}: ${check.message}${check.data === undefined || check.data === null ? '' : ' | Evidence: ' + JSON.stringify(check.data)}`))}</section>`).join('')}</article>`).join('');
}
function localCopies(data: AuditExport) {
  const part = data.localRemediation;
  return `<p>${e(part.scope)}</p><p>${part.items.length} of ${part.total} saved copies included. ${part.omitted} older copies omitted.</p>
    ${!part.items.length ? '<p>No saved local corrections exist for this audit.</p>' : part.items.map(copy => {
      const before = copy.beforeReport, after = copy.afterReport, current = copy.currentReport;
      const row = (label: string, report: typeof before | null) => report
        ? `<tr><th scope="row">${e(label)}</th><td>${e(time(report.createdAt))}</td><td>${report.summary.violationRules}</td><td>${report.summary.needsReview}</td><td>${e(report.engine.name)} ${e(report.engine.version)}</td></tr>`
        : `<tr><th scope="row">${e(label)}</th><td colspan="4">Not rescanned after undo. The current version has no fresh automatic result.</td></tr>`;
      const beforeRules = before.violations.map(item => item.id), afterRules = after.violations.map(item => item.id);
      return `<article class="local-copy"><h3>Local copy ${e(copy.id)}</h3><p><strong>State:</strong> ${copy.state === 'applied' ? 'Change applied' : 'Baseline restored'} | Revision ${copy.revision} | Human checks: Not tested</p>
        <p>${e(copy.scope)}</p><p><strong>Created:</strong> ${e(time(copy.createdAt))}</p>
        <table><caption>Offline audit comparison</caption><thead><tr><th scope="col">Version</th><th scope="col">Audit time (UTC)</th><th scope="col">Rule violations</th><th scope="col">Needs review</th><th scope="col">Engine</th></tr></thead>
        <tbody>${row('Offline baseline', before)}${row('Applied copy', after)}${row('Current version', current)}</tbody></table>
        <h4>Selected edits</h4>${list(copy.edits.map(edit => `${edit.attribute}: ${edit.before} -> ${edit.after} (${edit.recommendationId})`))}
        <p><strong>Baseline rule IDs:</strong> ${e(beforeRules.join(', ') || 'None')}</p><p><strong>Applied rule IDs:</strong> ${e(afterRules.join(', ') || 'None')}</p>
        <p><strong>Rule IDs absent in applied version:</strong> ${e(beforeRules.filter(id => !afterRules.includes(id)).join(', ') || 'None')}</p>
        <p><strong>New rule IDs in applied version:</strong> ${e(afterRules.filter(id => !beforeRules.includes(id)).join(', ') || 'None')}</p>
        <p><strong>Current rule IDs:</strong> ${current ? e(current.violations.map(item => item.id).join(', ') || 'None') : 'Not rescanned'}</p>
        <dl><dt>Original snapshot SHA-256</dt><dd>${e(copy.sourceHash)}</dd><dt>Offline baseline SHA-256</dt><dd>${e(copy.beforeHash)}</dd><dt>Applied SHA-256</dt><dd>${e(copy.afterHash)}</dd><dt>Current SHA-256</dt><dd>${e(copy.currentHash)}</dd></dl>
        <p>Static preparation removed ${copy.sanitization.removedElements} active/resource elements and ${copy.sanitization.removedAttributes} attributes. ${copy.diffLimitReached ? 'The complete patch exceeded its 128 KiB limit and is omitted.' : 'The bounded patch and complete local audit details are available in the JSON export.'}</p></article>`;
    }).join('')}`;
}
export function renderAuditHtml(data: AuditExport) {
  const review = data.humanReview;
  const network = 'network' in data ? data.network : null;
  const keyboard = data.keyboardReview;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="${e(exportPolicy)}"><title>SDS-09 Accessibility audit report</title>
    <style>
    :root{color-scheme:light}*{box-sizing:border-box}body{margin:0;color:#172b38;background:#fff;font:15px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif}main{max-width:1000px;margin:auto;padding:36px 28px}h1{font-size:32px;line-height:1.15;margin:12px 0 20px}h2{font-size:23px;border-top:2px solid #005e52;padding-top:18px;margin:34px 0 16px}h3{font-size:18px;margin:24px 0 10px}h4{font-size:15px;margin:18px 0 8px}p,li,dd,td,th,code{overflow-wrap:anywhere}a{color:#005e52}a:focus-visible{outline:3px solid #9b4100;outline-offset:3px}.eyebrow{font-size:12px;font-weight:700;letter-spacing:.08em;color:#465c69}.notice{border-left:4px solid #005e52;padding:12px 16px;background:#f1f5f3}dl{display:grid;grid-template-columns:minmax(120px,180px) minmax(0,1fr);gap:8px 20px;margin:18px 0}dt{font-weight:700}dd{margin:0;white-space:pre-wrap}pre{white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;font:12px/1.55 ui-monospace,Consolas,monospace;background:#f1f5f3;border:1px solid #c7d1d1;padding:12px}table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:13px;margin:16px 0}caption{text-align:left;font-weight:700;margin-bottom:8px}th,td{border:1px solid #c7d1d1;text-align:left;vertical-align:top;padding:9px}thead{background:#f1f5f3}.finding,.review,.local-copy{border-bottom:1px solid #c7d1d1;padding-bottom:16px}.review p{white-space:pre-wrap}.muted,footer{color:#465c69}footer{border-top:1px solid #c7d1d1;margin-top:36px;padding-top:12px;font-size:12px}@media(max-width:520px){main{padding:24px 18px}dl{grid-template-columns:minmax(0,1fr);gap:3px}dd{margin-bottom:10px}table{font-size:11px}th,td{padding:5px}h1{font-size:28px}}@media print{body{font-size:10pt;line-height:1.45}main{max-width:none;padding:0}h1{font-size:24pt}h2{font-size:16pt}h3{font-size:12pt}h4{font-size:10pt}h1,h2,h3,h4,caption{break-after:avoid}p,li{orphans:3;widows:3}pre{font-size:8pt;box-decoration-break:clone}table{font-size:8pt}tr{break-inside:avoid}thead{display:table-header-group}dl{grid-template-columns:130px minmax(0,1fr)}.notice{background:#fff}a{color:inherit}footer{font-size:8pt}}@page{size:A4;margin:17mm 15mm 19mm;@bottom-center{content:"Page " counter(page) " of " counter(pages);font-size:8pt;color:#465c69}}
    </style></head><body><main><header><p class="eyebrow">SDS-09 / SAVED AUDIT EXPORT</p><h1>Accessibility audit report</h1><p class="notice">Automated findings do not establish full WCAG conformance. Human checks are saved user observations and are not independently verified by this export.</p></header>
    <dl><dt>Target</dt><dd>${e(data.target)}</dd>${'finalUrl' in data ? `<dt>Final address</dt><dd>${e(data.finalUrl)}</dd>` : ''}<dt>Audit ID</dt><dd>${e(data.id)}</dd><dt>Audit time (UTC)</dt><dd>${e(time(data.createdAt))}</dd><dt>Export time (UTC)</dt><dd>${e(data.exportInfo.generatedAt)}</dd><dt>Engine</dt><dd>${e(data.engine.name)} ${e(data.engine.version)}</dd><dt>Target standard</dt><dd>${e(data.standard)} Level ${e(data.level)}, including Level A</dd><dt>Rendering scope</dt><dd>${e('renderingMode' in data ? data.renderingMode : 'Controlled local fixture.')}</dd></dl>
    <p>${e(data.scope)}</p><p>${e(data.exportInfo.scope)}</p><p class="muted">Use the browser's Print command to print or save this self-contained report as PDF. No scripts, images or external styles are loaded.</p>
    <h2>Audit summary</h2><table><caption>Original automatic audit counts</caption><thead><tr><th scope="col">Rule violations</th><th scope="col">Affected elements</th><th scope="col">Needs review</th><th scope="col">Passed rules</th></tr></thead><tbody><tr><td>${data.summary.violationRules}</td><td>${data.summary.affectedNodes}</td><td>${data.summary.needsReview}</td><td>${data.summary.passedRules}</td></tr></tbody></table>
    ${network ? `<p><strong>Network scope:</strong> ${network.partial ? 'Partial rendering; some resources were blocked.' : 'No blocked resource was recorded.'} ${network.requests} request attempts, ${network.bytes} response bytes.</p>${list(network.blocked.map(item => `${item.url}: ${item.reason}`))}` : ''}
    <h2>Automatic violations</h2>${findings(data.violations)}<h2>Checks needing review</h2><p>Incomplete engine checks require investigation; they are not automatic passes or confirmed violations.</p>${findings(data.incomplete)}
    <h2>Human verification records</h2><p>${e(review.scope)}</p><p>${review.summary.notTested} Not tested | ${review.summary.pass} Pass | ${review.summary.fail} Fail. Only saved records are included.</p>
    ${review.items.map(item => `<article class="review"><h3>${e(item.category)}: ${e(item.title)}</h3><p><strong>Status:</strong> ${item.record.status === 'not-tested' ? 'Not tested' : item.record.status === 'pass' ? 'Pass (user-recorded)' : 'Fail (user-recorded)'}</p><p>${e(item.instruction)}</p><p>${item.criteria.map(criterion => link(criterion.url, `WCAG ${criterion.code}`)).join(', ')}</p>
      <dl><dt>Reviewer</dt><dd>${text(item.record.reviewer)}</dd><dt>Environment</dt><dd>${text(item.record.environment)}</dd><dt>Saved time (UTC)</dt><dd>${e(time(item.record.updatedAt))}</dd><dt>Revision</dt><dd>${item.record.revision}</dd><dt>Performed confirmation</dt><dd>${item.record.performed ? 'Confirmed by the user; not independently verified' : 'Not confirmed'}</dd></dl>
      <p><strong>Observations:</strong> ${text(item.record.notes)}</p><p><strong>Evidence/reference text:</strong> ${text(item.record.evidence)}</p></article>`).join('')}
    <h2>Supporting evidence scope</h2><p><strong>Contrast:</strong> ${data.contrast.items.length} samples. ${data.contrast.truncated ? 'The sample limit was reached.' : 'The sample limit was not reached.'} Complex composition and exceptions require human review. Exact stored ratios and sample statuses are in JSON.</p>
    <p><strong>Image context:</strong> ${data.imageReview ? `${data.imageReview.items.length} elements recorded. ${e(data.imageReview.scope)}${data.imageReview.truncated ? ' Sample truncated.' : ''}` : 'Not collected in this saved audit.'}</p>
    <p><strong>Keyboard evidence:</strong> ${keyboard ? `${keyboard.steps.length} observed steps, ${keyboard.concerns.length} review concerns. ${e(keyboard.scope)}${keyboard.truncated ? ' Sample incomplete.' : ''}` : 'Not collected in this saved audit.'}</p>${keyboard ? list([...keyboard.limitations, ...keyboard.concerns.map(item => item.explanation)]) : ''}
    <p><strong>Remediation previews:</strong> ${data.remediation ? `${data.remediation.items.length} recorded. ${e(data.remediation.scope)}` : 'Not collected in this saved audit.'} The JSON export retains full supporting evidence and previews; this section summarizes their scope.</p>
    <h2>Local remediation comparisons</h2>${localCopies(data)}
    <footer>Export format ${data.exportInfo.formatVersion}. Original audit evidence, saved human assertions and offline local-copy results have different scopes. No external website was changed by exporting this report.</footer></main></body></html>`;
}
export function encodeAuditExport(data: AuditExport, format: string) {
  if (!['json', 'html'].includes(format)) throw new ExportError('Choose json or html export.');
  const body = format === 'json' ? JSON.stringify(data, null, 2) : renderAuditHtml(data);
  if (Buffer.byteLength(body, 'utf8') > maxExportBytes) throw new ExportError('This report exceeds the 16 MiB export limit. No incomplete file was produced.', 422);
  return body;
}
