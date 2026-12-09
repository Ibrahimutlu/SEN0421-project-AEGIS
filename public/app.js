const form = document.querySelector('#scan-form');
const button = document.querySelector('#scan-button');
const status = document.querySelector('#status');
const error = document.querySelector('#error');
const results = document.querySelector('#results');
let latestReport;
let reviewState;
let reviewEpoch = 0;
let selectedCheck;
let copyEpoch = 0, selectedCopy, copyBusy = false;
const selectedCorrections = new Set();
const reviewDrafts = new Map();
const reviewLabels = { 'not-tested': 'Not tested', pass: 'Pass', fail: 'Fail' };
let historyOffset = 0;
const labels = { critical: 'Critical', serious: 'Serious', moderate: 'Moderate', minor: 'Minor' };
const byId = id => document.getElementById(id);
document.querySelector('aside').prepend(document.querySelector('.workflow-card'));
let workspaceView = 'home';
let selectedFindingKey;
const workspaceModules = {
  findings: 'findings-panel', improvements: 'improvements', copies: 'local-copy-details',
  evidence: 'evidence-panel', human: 'human-review-details', export: 'audit-export'
};
function setWorkspaceView(view) {
  if (Object.hasOwn(workspaceModules, view) && !latestReport) view = 'home';
  workspaceView = view; document.body.dataset.view = view;
  const home = view === 'home' || view === 'all';
  document.querySelector('.hero').hidden = !home;
  document.querySelector('.workflow-card').hidden = !home;
  document.querySelector('.source-panel').hidden = !home;
  document.querySelector('.tool-launcher').hidden = !home;
  byId('audit-empty').hidden = !home || !!latestReport;
  byId('crawl-workspace').hidden = !home && view !== 'crawl';
  const aside = document.querySelector('aside'); aside.hidden = !home && !['history', 'project'].includes(view);
  byId('history-title').closest('section').hidden = view === 'project';
  byId('progress-title').closest('section').hidden = view === 'history';
  results.hidden = !latestReport || !['all', ...Object.keys(workspaceModules)].includes(view);
  for (const [key, id] of Object.entries(workspaceModules)) byId(id).hidden = view !== 'all' && view !== key;
  document.querySelector('.tool-heading').hidden = !['all', 'copies', 'evidence', 'human'].includes(view);
  document.querySelector('.next-step').hidden = view !== 'all';
  for (const nav of document.querySelectorAll('nav')) {
    for (const link of nav.querySelectorAll('a')) {
      const active = viewForTarget(link.getAttribute('href')?.slice(1)) === view;
      link.classList.toggle('nav-active', active);
      if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
    }
  }
  syncFindingSelection(); refreshAmbient();
  document.dispatchEvent(new CustomEvent('aegis:view-changed', { detail: { view } }));
}
function viewForTarget(id) {
  if (id === 'main') return 'home';
  if (id === 'all-tools') return 'all';
  if (id === 'history-title') return 'history';
  if (id === 'progress-title') return 'project';
  if (id === 'crawl-workspace') return 'crawl';
  return Object.keys(workspaceModules).find(key => workspaceModules[key] === id);
}
document.addEventListener('aegis:preview-tool', event => {
  const view = viewForTarget(event.detail?.target);
  if (view) setWorkspaceView(view);
});
function closeNavigation(restoreFocus = false) {
  byId('navigation-toggle').setAttribute('aria-expanded', 'false');
  byId('workspace-navigation').classList.remove('is-open');
  if (restoreFocus) byId('navigation-toggle').focus();
}
byId('navigation-toggle').addEventListener('click', () => {
  const open = byId('navigation-toggle').getAttribute('aria-expanded') !== 'true';
  byId('navigation-toggle').setAttribute('aria-expanded', String(open));
  byId('workspace-navigation').classList.toggle('is-open', open);
});
document.addEventListener('keydown', event => { if (event.key === 'Escape' && byId('navigation-toggle').getAttribute('aria-expanded') === 'true') closeNavigation(true); });
function element(tag, text) { const node = document.createElement(tag); node.textContent = text; return node; }
function showError(message) { error.textContent = message; error.hidden = false; }
function refreshAmbient() {
  const visibleError = [...document.querySelectorAll('[role="alert"]')].some(node => !node.hidden && node.textContent.trim() && node.getClientRects().length);
  const report = workspaceView === 'copies' && selectedCopy?.currentReport ? selectedCopy.currentReport : latestReport;
  let signal = 'idle', hue = 265, opacity = .22, message = 'No audit yet';
  if (document.body.dataset.scanning) {
    signal = 'scanning'; hue = 220; opacity = .48; message = 'Audit in progress';
  } else if (visibleError) {
    signal = 'error'; hue = 355; opacity = .78; message = 'Operation failed · review the error message';
  } else if (report) {
    const violations = report.summary.violationRules, review = report.summary.needsReview;
    const partial = !!report.network?.partial;
    if (!violations && !review && !partial) {
      signal = 'clear'; hue = 140; opacity = .62; message = 'No automated findings';
    } else {
      const total = Math.max(1, violations + review + report.summary.passedRules);
      const weights = { critical: 4, serious: 3, moderate: 2, minor: 1 };
      const impact = report.violations.reduce((sum, item) => sum + (weights[item.impact] ?? 1), 0) / Math.max(1, violations * 4);
      const volume = 1 - Math.exp(-(violations + review * .5) / 12);
      const risk = Math.min(1, Math.max(partial || review ? .35 : .08, .6 * (violations + review * .5) / total + .3 * volume + .1 * impact));
      hue = Math.round(132 * (1 - risk)); opacity = .58 + risk * .2;
      signal = risk >= .7 ? 'high' : risk >= .4 ? 'moderate' : 'low';
      message = `${signal === 'high' ? 'High' : signal === 'moderate' ? 'Moderate' : 'Low'} finding load · ${violations} violations · ${review} need review${partial ? ' · Partial scan' : ''}`;
    }
  }
  document.body.dataset.findingSignal = signal;
  document.body.style.setProperty('--ambient-hue', String(hue));
  document.body.style.setProperty('--ambient-opacity', String(opacity));
  if (byId('ambient-status').textContent !== message) byId('ambient-status').textContent = message;
}
const alertObserver = new MutationObserver(refreshAmbient);
for (const node of document.querySelectorAll('[role="alert"]')) alertObserver.observe(node, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true, characterData: true });
function setGlowPaused(paused) {
  document.body.dataset.glowPaused = String(paused);
  byId('glow-motion').setAttribute('aria-pressed', String(paused));
  byId('glow-motion').textContent = paused ? 'Resume glow' : 'Pause glow';
}
try { setGlowPaused(localStorage.getItem('aegis-glow-paused') === 'true'); } catch { setGlowPaused(false); }
byId('glow-motion').addEventListener('click', () => {
  const paused = document.body.dataset.glowPaused !== 'true'; setGlowPaused(paused);
  try { localStorage.setItem('aegis-glow-paused', String(paused)); } catch { /* The preference remains valid for this session. */ }
});
const sourceDescriptions = {
  issues: 'Five known issues. A useful starting point for exploring findings and evidence.',
  accessible: 'A corrected example with zero automated rule violations. Human checks remain separate.',
  contrast: 'Text contrast cases with color samples, ratios and manual-review boundaries.',
  semantics: 'Accessible names, image alternatives, labels and ARIA states that need review.',
  keyboard: 'Inspect bounded keyboard traversal and focus evidence.',
  remediation: 'Six improvement previews, including a language-format correction you can test on a local copy.',
  url: 'Inspect a public page in static mode. Site scripts and signed-in states are excluded.'
};
function jumpTo(target) {
  const module = Object.keys(workspaceModules).find(key => target.id === workspaceModules[key] || target.closest(`#${workspaceModules[key]}`));
  if (workspaceView !== 'all' && module) setWorkspaceView(module);
  const finding = target.closest('.finding');
  if (finding) { selectedFindingKey = finding.dataset.findingKey; syncFindingSelection(); }
  if (target.matches('details')) target.open = true;
  const destination = target.classList.contains('remediation') ? 'findings-panel' : target.id;
  for (const nav of document.querySelectorAll('nav')) {
    const active = nav.querySelector(`a[href="#${destination}"]`);
    if (!active) continue;
    for (const link of nav.querySelectorAll('a')) { link.removeAttribute('aria-current'); link.classList.remove('nav-active'); }
    active.setAttribute('aria-current', 'location'); active.classList.add('nav-active');
  }
  target.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  (target.matches('details') ? target.querySelector('summary') : target).focus({ preventScroll: true });
}
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || link.classList.contains('skip') || link.getAttribute('href') === '#') return;
  const targetId = link.getAttribute('href').slice(1);
  const view = viewForTarget(targetId);
  if (view) setWorkspaceView(view);
  closeNavigation();
  const target = targetId === 'all-tools' ? results : byId(targetId);
  if (!target || target.hidden || target.closest('[hidden]')) return;
  event.preventDefault();
  if (!target.matches('details') && !target.hasAttribute('tabindex')) target.tabIndex = -1;
  jumpTo(target);
});
setWorkspaceView('home');
function clearFilters() {
  for (const id of ['kind', 'impact']) byId(id).value = 'all';
  for (const id of ['rule', 'element']) byId(id).value = '';
}
byId('clear-filters').addEventListener('click', () => { clearFilters(); renderFindings(); byId('rule').focus(); });
function renderActiveFilters() {
  const list = byId('active-filters'); list.replaceChildren();
  const names = { kind: 'Type', impact: 'Impact', rule: 'Search', element: 'Element' };
  for (const id of Object.keys(names)) {
    const control = byId(id), value = control.value.trim();
    if (!value || value === 'all') continue;
    const label = control.tagName === 'SELECT' ? control.selectedOptions[0].textContent : value;
    const remove = element('button', `${names[id]}: ${label} ×`); remove.type = 'button'; remove.className = 'filter-chip';
    remove.title = `Remove ${names[id].toLowerCase()} filter`;
    remove.addEventListener('click', () => { control.value = control.tagName === 'SELECT' ? 'all' : ''; renderFindings(); control.focus(); });
    list.append(remove);
  }
  byId('clear-filters').hidden = !list.childElementCount;
}
function renderImprovements() {
  const items = latestReport.remediation?.items ?? [], list = byId('improvement-list'); list.replaceChildren();
  byId('improvement-count').textContent = `${items.length} ${items.length === 1 ? 'recommendation' : 'recommendations'}`;
  if (!items.length) {
    const empty = element('p', latestReport.summary.violationRules === 0 && latestReport.summary.needsReview === 0
      ? 'No automated improvement previews for this audit. Continue with human checks before drawing a conformance conclusion.'
      : 'No supported improvement previews for this audit. Review the findings and supporting evidence.');
    empty.className = 'hint'; list.append(empty);
  }
  for (const suggestion of items) {
    const open = element('button', ''); open.type = 'button'; open.className = 'improvement-link';
    open.title = 'Open this improvement in its finding';
    const title = element('strong', suggestion.title), meta = element('span', `${suggestion.ruleId} · ${suggestion.decision === 'deterministic-candidate' ? 'Local correction available' : 'Human decision required'}`);
    open.append(title, meta, element('i', '↗')); open.lastChild.setAttribute('aria-hidden', 'true');
    open.addEventListener('click', () => {
      clearFilters(); byId('rule').value = suggestion.ruleId; renderFindings();
      const details = [...byId('findings').querySelectorAll('.remediation')].find(node => node.dataset.suggestionId === suggestion.id);
      if (details) jumpTo(details);
    });
    list.append(open);
  }
  byId('next-step-text').textContent = items.length ? 'Choose an improvement below, or search the findings by rule, element or recommendation.' : 'Review the audit evidence and record the human checks you perform.';
}
function exportButtons(disabled) {
  for (const id of ['download', 'download-html', 'print-report']) byId(id).disabled = disabled;
}

function copyButtons() {
  byId('copy-create').disabled = copyBusy || !latestReport?.sourceSnapshot?.available || selectedCorrections.size !== 1;
  byId('copy-reload').disabled = copyBusy; byId('copy-select').disabled = copyBusy;
  byId('copy-undo').disabled = copyBusy || !selectedCopy || selectedCopy.state !== 'applied';
  byId('copy-rescan').disabled = copyBusy || !selectedCopy;
  byId('copy-selection').textContent = selectedCorrections.size
    ? '1 reviewed correction selected. Create a local copy to compare the change and run an offline audit.'
    : 'No correction selected. Open a recommendation in Suggested improvements to begin.';
  document.querySelectorAll('.copy-next').forEach(node => { node.hidden = !selectedCorrections.has(node.dataset.suggestionId); });
  refreshAmbient();
}
function renderCopy(copy) {
  selectedCopy = copy; byId('copy-current').hidden = false;
  byId('copy-title').textContent = `Local copy · ${copy.state === 'applied' ? 'Change applied' : 'Baseline restored'} · revision ${copy.revision}`;
  byId('copy-scope').textContent = `${copy.scope} Removed ${copy.sanitization.removedElements} active/resource elements and ${copy.sanitization.removedAttributes} attributes for the static baseline. Human checks: Not tested.`;
  byId('copy-comparison').textContent = `Offline baseline: ${copy.beforeReport.summary.violationRules} rule violations. Applied copy: ${copy.afterReport.summary.violationRules} rule violations. These counts do not compare with the original live page.`;
  byId('copy-current-audit').textContent = copy.currentReport
    ? `Current local audit: ${copy.currentReport.summary.violationRules} rule violations, ${copy.currentReport.summary.needsReview} rules needing review · ${new Date(copy.currentReport.createdAt).toLocaleString('en-GB')}`
    : 'The baseline was restored. Rescan the local copy to record its current findings.';
  byId('copy-hashes').textContent = `Baseline SHA-256: ${copy.beforeHash}\nCurrent SHA-256: ${copy.currentHash}`;
  byId('copy-diff').textContent = copy.diff ?? 'The complete patch exceeds the 128 KiB limit. Download and inspect the HTML copies.';
  byId('copy-diff').tabIndex = 0; byId('copy-diff').setAttribute('role', 'region'); byId('copy-diff').setAttribute('aria-label', 'Local HTML change');
  byId('copy-html').href = `/api/copies/${encodeURIComponent(copy.id)}/html`;
  byId('copy-patch').href = `/api/copies/${encodeURIComponent(copy.id)}/patch`; byId('copy-patch').hidden = copy.diff === null;
  copyButtons();
}
async function loadCopies(epoch = copyEpoch, preferred) {
  const report = latestReport;
  if (!report) return;
  try {
    const response = await fetch(`/api/scans/${encodeURIComponent(report.id)}/copies`);
    if (!response.ok) throw new Error('Saved local copies could not be loaded.');
    const list = await response.json();
    if (epoch !== copyEpoch) return;
    byId('copy-select').replaceChildren(...list.items.map(item => {
      const option = element('option', `${new Date(item.createdAt).toLocaleString('en-GB')} · ${item.state} · ${item.id.slice(0, 8)}`); option.value = item.id; return option;
    }));
    byId('copy-saved').hidden = !list.items.length;
    if (!list.items.length) { selectedCopy = undefined; byId('copy-current').hidden = true; byId('copy-status').textContent = 'No saved local copies for this audit.'; copyButtons(); return; }
    if (list.items.some(item => item.id === preferred)) byId('copy-select').value = preferred;
    const details = await fetch(`/api/copies/${encodeURIComponent(byId('copy-select').value)}`);
    if (!details.ok) throw new Error('The local copy could not be loaded.');
    const copy = await details.json();
    if (epoch === copyEpoch) renderCopy(copy);
  } catch (failure) {
    if (epoch !== copyEpoch) return;
    selectedCopy = undefined; byId('copy-current').hidden = true;
    byId('copy-error').textContent = failure.message; byId('copy-error').hidden = false; copyButtons();
  }
}
async function copyAction(path, input, success) {
  const epoch = copyEpoch; copyBusy = true; copyButtons(); byId('copy-error').hidden = true;
  byId('copy-status').textContent = 'Processing the offline local copy...';
  try {
    const response = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
    const copy = await response.json();
    if (!response.ok) throw new Error(copy.error ?? 'The local-copy operation failed.');
    if (epoch !== copyEpoch) return;
    renderCopy(copy); await loadCopies(epoch, copy.id);
    if (epoch === copyEpoch) byId('copy-status').textContent = success;
  } catch (failure) {
    if (epoch === copyEpoch) { byId('copy-error').textContent = failure.message; byId('copy-error').hidden = false; byId('copy-status').textContent = 'The local-copy operation was not saved.'; }
  } finally { if (epoch === copyEpoch) { copyBusy = false; copyButtons(); } }
}
byId('copy-create').addEventListener('click', () => {
  if (!latestReport) return;
  byId('local-copy-details').open = true;
  void copyAction(`/api/scans/${encodeURIComponent(latestReport.id)}/copies`, { recommendationIds: [...selectedCorrections] }, 'Local copy created and rescanned.');
});
byId('copy-undo').addEventListener('click', () => { if (selectedCopy) void copyAction(`/api/copies/${encodeURIComponent(selectedCopy.id)}/undo`, { revision: selectedCopy.revision }, 'Local change undone. The offline baseline bytes were restored.'); });
byId('copy-rescan').addEventListener('click', () => { if (selectedCopy) void copyAction(`/api/copies/${encodeURIComponent(selectedCopy.id)}/rescan`, { revision: selectedCopy.revision }, 'Local copy rescanned.'); });
byId('copy-reload').addEventListener('click', () => { byId('copy-error').hidden = true; void loadCopies(++copyEpoch, selectedCopy?.id); });
byId('copy-select').addEventListener('change', () => { void loadCopies(++copyEpoch, byId('copy-select').value); });

function reviewValues() {
  return { status: byId('review-result').value, reviewer: byId('review-reviewer').value,
    environment: byId('review-environment').value, notes: byId('review-notes').value,
    evidence: byId('review-evidence').value, performed: byId('review-performed').checked };
}
function rememberReviewDraft() {
  if (!reviewState || !selectedCheck) return;
  const record = reviewState.items.find(item => item.id === selectedCheck).record;
  const values = { ...reviewValues(), revision: Number(byId('review-form').dataset.revision) };
  if (Object.keys(values).some(key => values[key] !== record[key])) reviewDrafts.set(`${reviewState.scanId}:${selectedCheck}`, values);
  else reviewDrafts.delete(`${reviewState.scanId}:${selectedCheck}`);
}
function requireReviewFields() {
  const completed = byId('review-result').value !== 'not-tested';
  for (const name of ['reviewer', 'environment', 'notes', 'evidence', 'performed']) byId(`review-${name}`).required = completed;
  byId('review-performed').disabled = !completed;
  if (!completed) byId('review-performed').checked = false;
}
function showReviewCheck() {
  selectedCheck = byId('review-check').value;
  const item = reviewState.items.find(item => item.id === selectedCheck);
  const draft = reviewDrafts.get(`${reviewState.scanId}:${selectedCheck}`);
  const record = draft ?? item.record;
  byId('review-form').dataset.revision = record.revision;
  byId('review-check-title').textContent = `${item.category}: ${item.title}`;
  byId('review-instruction').textContent = item.instruction;
  byId('review-criteria').replaceChildren(...item.criteria.map(criterion => {
    const link = element('a', `WCAG ${criterion.code}`); link.href = criterion.url; return link;
  }));
  byId('review-result').value = record.status;
  for (const field of ['reviewer', 'environment', 'notes', 'evidence']) byId(`review-${field}`).value = record[field];
  byId('review-performed').checked = record.performed;
  byId('review-record-info').textContent = item.record.updatedAt ? `Saved revision ${item.record.revision} · ${new Date(item.record.updatedAt).toLocaleString('en-GB')}` : 'No saved observation. This check has not been tested.';
  byId('review-status').textContent = draft ? 'Unsaved edits restored. Save this check to record them.' : '';
  requireReviewFields();
}
function renderReview(review, preferred) {
  reviewState = review;
  byId('review-summary').textContent = `${review.summary.notTested} not tested · ${review.summary.pass} pass · ${review.summary.fail} fail · ${review.summary.total} checks. User-recorded observations; this is not a conformance statement.`;
  byId('review-check').replaceChildren(...review.items.map(item => {
    const option = element('option', `${item.category}: ${item.title} · ${reviewLabels[item.record.status]}`); option.value = item.id; return option;
  }));
  if (review.items.some(item => item.id === preferred)) byId('review-check').value = preferred;
  byId('review-form').hidden = false;
  showReviewCheck();
}
async function loadReview(scanId, epoch) {
  try {
    const response = await fetch(`/api/scans/${encodeURIComponent(scanId)}/review`);
    if (!response.ok) throw new Error('The checklist could not be loaded. Reload it before editing or downloading.');
    const review = await response.json();
    if (epoch !== reviewEpoch) return;
    renderReview(review); exportButtons(false);
  } catch (failure) {
    if (epoch !== reviewEpoch) return;
    byId('review-summary').textContent = 'Checklist unavailable.';
    byId('review-error').textContent = failure.message; byId('review-error').hidden = false;
  }
}
byId('review-check').addEventListener('change', () => { rememberReviewDraft(); showReviewCheck(); });
byId('review-result').addEventListener('change', requireReviewFields);
byId('review-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (!reviewState || !latestReport) return;
  const scanId = reviewState.scanId, checkId = selectedCheck, epoch = reviewEpoch;
  rememberReviewDraft();
  const input = { ...reviewValues(), revision: Number(byId('review-form').dataset.revision) };
  byId('review-fields').disabled = true; byId('review-reload').disabled = true; byId('review-error').hidden = true;
  byId('review-status').textContent = 'Saving check...';
  try {
    const response = await fetch(`/api/scans/${encodeURIComponent(scanId)}/review/${encodeURIComponent(checkId)}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input)
    });
    const review = await response.json();
    if (!response.ok) throw new Error(review.error ?? 'The check could not be saved.');
    reviewDrafts.delete(`${scanId}:${checkId}`);
    if (epoch !== reviewEpoch) return;
    renderReview(review, checkId); byId('review-status').textContent = 'Check saved.';
  } catch (failure) {
    if (epoch !== reviewEpoch) return;
    byId('review-error').textContent = failure.message; byId('review-error').hidden = false;
    byId('review-status').textContent = 'Check not saved. Your edits remain in the form.';
  } finally {
    if (epoch === reviewEpoch) { byId('review-fields').disabled = false; byId('review-reload').disabled = false; }
  }
});
byId('review-reload').addEventListener('click', () => {
  if (!latestReport) return;
  for (const key of reviewDrafts.keys()) if (key.startsWith(`${latestReport.id}:`)) reviewDrafts.delete(key);
  selectedCheck = undefined; reviewState = undefined; byId('review-form').hidden = true;
  byId('review-error').hidden = true; byId('review-status').textContent = ''; byId('review-summary').textContent = 'Loading checklist...';
  exportButtons(true);
  void loadReview(latestReport.id, ++reviewEpoch);
});

byId('example').addEventListener('change', () => {
  const url = byId('example').value === 'url';
  byId('url-field').hidden = !url;
  byId('url').required = url;
  byId('url').disabled = !url;
  byId('source-help').textContent = sourceDescriptions[byId('example').value];
});

function syncFindingSelection(focus = false) {
  const articles = [...byId('findings').querySelectorAll('.finding')];
  if (!articles.some(node => node.dataset.findingKey === selectedFindingKey)) selectedFindingKey = articles[0]?.dataset.findingKey;
  const index = articles.findIndex(node => node.dataset.findingKey === selectedFindingKey);
  for (const article of articles) {
    article.hidden = workspaceView === 'findings' && article.dataset.findingKey !== selectedFindingKey;
    for (const evidence of article.querySelectorAll('.node-evidence')) if (workspaceView === 'all') evidence.open = true;
  }
  for (const button of byId('finding-index').querySelectorAll('button')) {
    const active = button.dataset.findingKey === selectedFindingKey;
    if (active) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current');
  }
  byId('finding-select').value = selectedFindingKey ?? '';
  byId('finding-select').disabled = !articles.length;
  byId('finding-previous').disabled = index <= 0;
  byId('finding-next').disabled = index < 0 || index >= articles.length - 1;
  byId('finding-position').textContent = articles.length ? `${index + 1} / ${articles.length}` : '0 / 0';
  if (focus && index >= 0) {
    byId('findings').scrollTop = 0;
    articles[index].querySelector('h4').focus({ preventScroll: true });
  }
}
function moveFinding(direction) {
  const articles = [...byId('findings').querySelectorAll('.finding')];
  const index = articles.findIndex(node => node.dataset.findingKey === selectedFindingKey);
  const next = articles[index + direction];
  if (next) { selectedFindingKey = next.dataset.findingKey; syncFindingSelection(true); }
}
byId('finding-previous').addEventListener('click', () => moveFinding(-1));
byId('finding-next').addEventListener('click', () => moveFinding(1));
byId('finding-select').addEventListener('change', () => { selectedFindingKey = byId('finding-select').value; syncFindingSelection(true); });
function renderFindings() {
  if (!latestReport) return;
  const kind = byId('kind').value, impact = byId('impact').value;
  const rule = byId('rule').value.trim().toLowerCase(), query = byId('element').value.trim().toLowerCase();
  const findings = byId('findings'); findings.replaceChildren();
  byId('finding-index').replaceChildren(); byId('finding-select').replaceChildren();
  renderActiveFilters();
  const all = [...latestReport.violations.map(item => ({ ...item, kind: 'violation' })), ...latestReport.incomplete.map(item => ({ ...item, kind: 'incomplete' }))];
  let count = 0;
  for (const finding of all) {
    if (kind !== 'all' && finding.kind !== kind) continue;
    if (impact !== 'all' && (finding.impact ?? 'unknown') !== impact) continue;
    const recommendationText = latestReport.remediation?.items.filter(item => item.ruleId === finding.id && item.findingKind === finding.kind).map(item => `${item.title} ${item.recommendation}`).join(' ') ?? '';
    if (rule && !`${finding.id} ${finding.help} ${finding.criteria.map(item => item.code).join(' ')} ${recommendationText}`.toLowerCase().includes(rule)) continue;
    const nodes = finding.nodes.filter(node => !query || `${node.html} ${JSON.stringify(node.target)}`.toLowerCase().includes(query));
    if (!nodes.length) continue;
    count++;
    const article = element('article', ''); article.className = 'finding';
    article.id = `finding-${count}`; article.dataset.findingKey = `${finding.kind}:${finding.id}`;
    article.dataset.impact = finding.impact ?? 'unknown';
    const heading = element('h4', finding.help); heading.tabIndex = -1; article.append(heading);
    const indexButton = element('button', ''); indexButton.type = 'button'; indexButton.dataset.findingKey = article.dataset.findingKey; indexButton.setAttribute('aria-controls', article.id);
    indexButton.append(element('strong', finding.help), element('span', `${labels[finding.impact] ?? 'Review'} · ${nodes.length} elements · ${finding.id}`));
    indexButton.addEventListener('click', () => { selectedFindingKey = article.dataset.findingKey; syncFindingSelection(true); });
    byId('finding-index').append(indexButton);
    const option = element('option', `${count}. ${finding.help}`); option.value = article.dataset.findingKey; byId('finding-select').append(option);
    article.append(element('p', `${finding.kind === 'incomplete' ? 'Needs review' : 'Violation'} · ${labels[finding.impact] ?? 'Unspecified impact'} · ${finding.id} · ${nodes.length} matching elements`));
    if (finding.guidance) {
      const details = document.createElement('details'); details.className = 'semantic-guidance';
      details.append(element('summary', `${finding.guidance.category} explanation`));
      details.append(element('p', finding.guidance.explanation));
      const steps = document.createElement('ul');
      steps.append(...finding.guidance.inspect.map(step => element('li', step)));
      details.append(steps, element('p', `Human verification: ${finding.guidance.humanVerification}`));
      article.append(details);
    }
    for (const node of nodes) {
      const evidence = document.createElement('details'); evidence.className = 'node-evidence'; evidence.open = workspaceView === 'all';
      evidence.append(element('summary', `Affected element: ${JSON.stringify(node.target)}`), element('code', node.html));
      if (node.failureSummary) evidence.append(element('p', node.failureSummary));
      article.append(evidence);
      const suggestions = latestReport.remediation?.items.filter(item => item.ruleId === finding.id && item.findingKind === finding.kind && JSON.stringify(item.target) === JSON.stringify(node.target)) ?? [];
      for (const suggestion of suggestions) {
        const details = document.createElement('details'); details.className = 'remediation'; details.dataset.suggestionId = suggestion.id;
        details.append(element('summary', `Remediation: ${suggestion.title}`));
        details.append(element('p', `${suggestion.decision === 'deterministic-candidate' ? 'Deterministic candidate' : 'Human decision required'} · Not applied`));
        details.append(element('p', suggestion.recommendation));
        if (suggestion.context.nearbyText) details.append(element('p', `Surrounding text: ${suggestion.context.nearbyText}`));
        details.append(element('p', `Edit location: ${suggestion.editSelector}`));
        const conditions = document.createElement('ul'); conditions.append(...suggestion.preconditions.map(text => element('li', text)));
        details.append(element('h5', 'Before making a local change'), conditions);
        details.append(element('p', suggestion.proposal.qualification));
        if (suggestion.proposal.placeholders.length) details.append(element('p', `Replace before use: ${suggestion.proposal.placeholders.join(', ')}`));
        const code = element('pre', ''); code.append(element('code', suggestion.proposal.diff)); details.append(code);
        if (suggestion.calculation) details.append(element('p', `Candidate sampled ratio: ${suggestion.calculation.ratio.toFixed(2)}:1; required ${suggestion.calculation.requiredRatio}:1 against rgb(${suggestion.calculation.background.join(', ')}). This calculation is not a visual pass.`));
        details.append(element('p', `Human verification: ${suggestion.humanVerification}`));
        if (suggestion.decision === 'deterministic-candidate' && latestReport.sourceSnapshot?.available) {
          const label = element('label', ''); label.className = 'copy-choice';
          const choice = document.createElement('input'); choice.type = 'checkbox'; choice.checked = selectedCorrections.has(suggestion.id);
          choice.addEventListener('change', () => { if (choice.checked) selectedCorrections.add(suggestion.id); else selectedCorrections.delete(suggestion.id); copyButtons(); });
          label.append(choice, document.createTextNode('Apply this reviewed language-format correction to a local copy')); details.append(label);
          const next = element('a', 'Continue to local copy →'); next.href = '#local-copy-details'; next.className = 'button-link copy-next'; next.dataset.suggestionId = suggestion.id; next.hidden = !choice.checked;
          details.append(next);
        }
        article.append(details);
      }
    }
    const links = element('p', '');
    const help = element('a', 'Rule guidance'); help.href = finding.helpUrl; links.append(help);
    for (const criterion of finding.criteria) { const link = element('a', `WCAG ${criterion.code}`); link.href = criterion.url; links.append(document.createTextNode(' · '), link); }
    article.append(links); findings.append(article);
  }
  byId('filtered-count').textContent = `${count} of ${all.length} finding groups shown.`;
  if (!count) {
    const empty = element('div', ''); empty.className = 'empty-state';
    empty.append(element('h4', all.length ? 'No findings match these filters.' : 'No automated findings in this audit.'), element('p', all.length ? 'Remove an active filter or clear all filters to see the other findings.' : 'Continue with the human verification checklist. Automated results cover only the tested rules and states.'));
    findings.append(empty);
  }
  syncFindingSelection();
}

function showReport(report) {
  rememberReviewDraft();
  reviewState = undefined; selectedCheck = undefined;
  byId('review-form').hidden = true; byId('review-fields').disabled = false; byId('review-reload').disabled = false;
  byId('review-error').hidden = true; byId('review-status').textContent = ''; byId('review-summary').textContent = 'Loading checklist...';
  exportButtons(true); byId('export-status').textContent = ''; byId('export-error').hidden = true;
  latestReport = report;
  selectedFindingKey = undefined;
  for (const entry of byId('history').querySelectorAll('button')) {
    if (entry.dataset.auditId === report.id) entry.setAttribute('aria-current', 'true'); else entry.removeAttribute('aria-current');
  }
  byId('audit-empty').hidden = true;
  document.querySelectorAll('[data-audit-nav]').forEach(node => { node.hidden = false; });
  ++copyEpoch; selectedCopy = undefined; copyBusy = false; selectedCorrections.clear();
  byId('copy-current').hidden = true; byId('copy-saved').hidden = true; byId('copy-error').hidden = true; byId('copy-status').textContent = 'Loading saved local copies...';
  byId('copy-info').textContent = report.sourceSnapshot?.available
    ? 'Select a reviewed language-format correction in its finding, then create an offline local copy. Scripts, active content and external resources are excluded; comparisons use a separate offline baseline.'
    : 'This saved audit has no captured HTML within the copy limit. Run a new audit before creating a local copy. Existing saved copies can still be opened.';
  copyButtons(); void loadCopies(copyEpoch);
  const summary = report.summary;
  byId('metric-violations').textContent = String(summary.violationRules);
  byId('metric-elements').textContent = String(summary.affectedNodes);
  byId('metric-review').textContent = String(summary.needsReview);
  byId('target').textContent = `${report.target} · ${new Date(report.createdAt).toLocaleString('en-GB')}`;
  byId('summary').textContent = `${summary.violationRules} rule ${summary.violationRules === 1 ? 'violation' : 'violations'} · ${summary.affectedNodes} affected ${summary.affectedNodes === 1 ? 'element' : 'elements'} · ${summary.needsReview} ${summary.needsReview === 1 ? 'rule' : 'rules'} needing review`;
  byId('coverage').textContent = `${report.scope} ${report.renderingMode ?? 'Controlled local fixture.'}${report.network?.partial ? ` Partial rendering: ${report.network.blocked.length} requests were blocked. See the JSON report for reasons.` : ''}`;
  byId('remediation-info').textContent = report.remediation
    ? `${report.remediation.items.length} remediation previews. Expand recommendations in the affected findings. ${report.remediation.scope}${report.remediation.truncated ? ' The 100-node preview limit was reached.' : ''}${report.remediation.skipped.length || report.remediation.unsupportedNodes ? ` ${report.remediation.skipped.length} sampled nodes could not receive a preview; ${report.remediation.unsupportedNodes} nodes use unsupported rules. Original findings remain available.` : ''}`
    : 'This saved audit predates remediation previews. Run a new audit to collect current context; the saved record has not been changed.';
  byId('manual').replaceChildren(...report.manualChecks.map(check => element('li', check)));
  byId('kind').value = 'all'; byId('impact').value = 'all'; byId('rule').value = ''; byId('element').value = '';
  const rows = report.contrast.items.map(sample => {
    const row = document.createElement('tr');
    const description = element('td', sample.text); description.append(element('code', sample.selector));
    const colors = element('td', sample.foreground ? `rgb(${sample.foreground.join(', ')}) on rgb(${sample.background.join(', ')})` : 'Unresolved');
    const ratio = element('td', `${sample.ratio === null ? 'Unresolved' : sample.ratio.toFixed(2) + ':1'} / ${sample.requiredRatio}:1`);
    const result = element('td', sample.status.replaceAll('-', ' '));
    if (sample.reason) result.append(element('p', sample.reason));
    row.append(description, colors, ratio, result); return row;
  });
  byId('contrast-body').replaceChildren(...rows);
  byId('contrast-limit').textContent = `${report.contrast.items.length} samples. ${report.contrast.truncated ? 'The 500-sample limit was reached; remaining text needs review.' : 'Sample limit not reached.'}`;
  const imageItems = byId('image-review-items'); imageItems.replaceChildren();
  if (report.imageReview) {
    const review = report.imageReview;
    byId('image-review-info').textContent = `${review.items.length} image elements recorded for human review. ${review.instruction} ${review.scope}${review.truncated ? ' The 100-image limit was reached; remaining images need separate review.' : ''}`;
    for (const item of review.items) {
      const article = element('article', ''); article.className = 'image-context';
      article.append(element('h4', item.selector), element('p', 'Needs human review · purpose not determined'));
      article.append(element('p', item.observation));
      const declarations = document.createElement('dl');
      for (const [name, value] of [['alt', item.alt], ['aria-label', item.ariaLabel], ['aria-labelledby', item.labelledBy], ['role', item.role]]) {
        declarations.append(element('dt', name), element('dd', value === null ? 'Not declared' : value === '' ? 'Empty string' : value));
      }
      article.append(declarations); imageItems.append(article);
    }
    if (!review.items.length) imageItems.append(element('p', 'No image elements were recorded in this scope. Other image types and their meaning still need review.'));
  } else {
    byId('image-review-info').textContent = 'This saved audit predates image context review. Run a new audit to collect this evidence.';
  }
  const keyboardConcerns = byId('keyboard-concerns'); keyboardConcerns.replaceChildren();
  const keyboardSteps = byId('keyboard-steps'); keyboardSteps.replaceChildren();
  byId('keyboard-limitations').replaceChildren(); byId('keyboard-links').replaceChildren(); byId('keyboard-stops').textContent = '';
  if (report.keyboardReview) {
    const keyboard = report.keyboardReview;
    byId('keyboard-info').textContent = `${keyboard.steps.length} steps recorded; ${keyboard.concerns.length} review concerns. ${keyboard.scope}${keyboard.truncated ? ' The sample is incomplete; inspect the stop reasons and limits.' : ''}`;
    byId('keyboard-limitations').append(...keyboard.limitations.map(text => element('li', text)));
    if (keyboard.initialization) byId('keyboard-limitations').append(element('li', keyboard.initialization));
    for (const concern of keyboard.concerns) {
      const article = element('article', ''); article.className = 'keyboard-concern';
      article.append(element('h4', concern.code.replaceAll('-', ' ')), element('p', `Needs human review · WCAG ${concern.criterion}`), element('p', concern.explanation));
      for (const selector of concern.selectors) article.append(element('code', selector));
      keyboardConcerns.append(article);
    }
    if (!keyboard.concerns.length) keyboardConcerns.append(element('p', 'No concern was identified in this sample. Full keyboard operation and escape methods still require human verification.'));
    for (const step of keyboard.steps) {
      const row = document.createElement('tr');
      const observation = step.observation;
      const focused = element('td', observation.kind === 'document-boundary' ? 'Document or browser boundary' : observation.text || observation.tag);
      if (observation.kind !== 'document-boundary') focused.append(element('code', observation.selector));
      const evidence = element('td', step.indicator ? step.indicator.signal.replaceAll('-', ' ') : 'Not sampled at a document boundary');
      if (step.indicator?.changedProperties.length) evidence.append(element('p', step.indicator.changedProperties.join(', ')));
      if (observation.kind !== 'document-boundary') evidence.append(element('p', `:focus-visible ${observation.focusVisible}; in viewport ${observation.inViewport}; hidden ${observation.hidden}; covered at center ${observation.coveredAtCenter}`));
      row.append(element('td', `${step.direction === 'forward' ? 'Tab' : 'Shift+Tab'} ${step.step}`), focused, evidence); keyboardSteps.append(row);
    }
    byId('keyboard-stops').textContent = `Forward: ${keyboard.stopped.forward.replaceAll('-', ' ')}. Reverse: ${keyboard.stopped.reverse.replaceAll('-', ' ')}. ${keyboard.unvisited.length} candidate elements were not observed. Limits: ${keyboard.limits.maxStepsPerDirection} steps per direction, ${keyboard.limits.maxCandidates} candidates, ${keyboard.limits.timeBudgetMs} ms checked between steps.${keyboard.candidateLimitReached ? ' Candidate limit reached.' : ''}${keyboard.restored ? '' : ' Focus or scroll could not be restored.'}${keyboard.error ? ` ${keyboard.error}` : ''}`;
    for (const criterion of keyboard.criteria) {
      const link = element('a', `WCAG ${criterion.code}`); link.href = criterion.url;
      byId('keyboard-links').append(link, document.createTextNode(' '));
    }
  } else {
    byId('keyboard-info').textContent = 'This saved audit predates keyboard evidence. Run a new audit to collect a bounded traversal sample.';
  }
  renderImprovements(); renderFindings(); setWorkspaceView('improvements');
  void loadReview(report.id, ++reviewEpoch);
}

for (const id of ['kind', 'impact', 'rule', 'element']) byId(id).addEventListener('input', renderFindings);

form.addEventListener('submit', async event => {
  ++copyEpoch; selectedCopy = undefined; selectedCorrections.clear(); copyBusy = false;
  rememberReviewDraft(); ++reviewEpoch; reviewState = undefined; selectedCheck = undefined;
  event.preventDefault(); button.disabled = true; error.hidden = true; results.hidden = true; latestReport = undefined;
  setWorkspaceView('home');
  document.body.dataset.scanning = 'true'; form.setAttribute('aria-busy', 'true');
  byId('audit-empty').hidden = false; byId('audit-empty').querySelector('h3').textContent = 'Inspecting your page…'; byId('audit-empty').querySelector('p').textContent = 'Collecting automated findings and supporting evidence. Results will appear when the audit finishes.';
  document.querySelectorAll('[data-audit-nav]').forEach(node => { node.hidden = true; });
  status.textContent = 'Auditing the page in Chromium...';
  refreshAmbient();
  try {
    const example = byId('example').value;
    const response = await fetch(example === 'url' ? '/api/scans' : '/api/scans/demo', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(example === 'url' ? { url: byId('url').value } : { example })
    });
    const report = await response.json();
    if (!response.ok) throw new Error(report.error ?? 'The scan request failed.');
    showReport(report); status.textContent = 'Audit completed and saved.'; await loadHistory(true);
  } catch (failure) { status.textContent = 'The audit could not be completed.'; showError(failure.message); byId('audit-empty').querySelector('h3').textContent = 'Ready to try again'; byId('audit-empty').querySelector('p').textContent = 'Check the message above, choose a source and start a new audit. Saved audits remain available in History.'; }
  finally { button.disabled = false; form.removeAttribute('aria-busy'); delete document.body.dataset.scanning; refreshAmbient(); }
});

async function downloadAudit(format) {
  if (!latestReport) return;
  const report = latestReport;
  byId('export-error').hidden = true;
  try {
    const response = await fetch(`/api/scans/${encodeURIComponent(report.id)}/export/${format}`);
    if (!response.ok) { const failure = await response.json(); throw new Error(failure.error ?? 'The audit could not be exported.'); }
    const blob = await response.blob();
    if (latestReport !== report) return;
    const url = URL.createObjectURL(blob);
    const link = element('a', ''); link.href = url; link.download = `sds09-${report.id}.${format}`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    byId('export-status').textContent = `${format.toUpperCase()} report downloaded with current saved records.`;
  } catch (failure) {
    if (latestReport !== report) return;
    byId('export-error').textContent = failure.message; byId('export-error').hidden = false;
    byId('export-status').textContent = 'No report was downloaded.';
  }
}
byId('download').addEventListener('click', () => { void downloadAudit('json'); });
byId('download-html').addEventListener('click', () => { void downloadAudit('html'); });
byId('print-report').addEventListener('click', () => {
  if (!latestReport) return;
  const tab = window.open(`/api/scans/${encodeURIComponent(latestReport.id)}/print`, '_blank', 'noopener,noreferrer');
  if (tab) tab.opener = null;
  byId('export-status').textContent = 'Printable report requested in a new tab. Use the browser Print command; allow the new tab if it was blocked.';
});

async function loadHistory(reset = false) {
  if (reset) { historyOffset = 0; byId('history').replaceChildren(); }
  try {
    const response = await fetch(`/api/scans?limit=10&offset=${historyOffset}`);
    if (!response.ok) throw new Error('History is unavailable.');
    const history = await response.json();
    for (const item of history.items) {
      const row = document.createElement('li'); const open = element('button', `${item.target} · ${item.violations} ${item.violations === 1 ? 'violation' : 'violations'}`); open.className = 'history-link';
      open.dataset.auditId = item.id;
      if (item.id === latestReport?.id) open.setAttribute('aria-current', 'true');
      open.addEventListener('click', async () => {
        try {
          const response = await fetch(`/api/scans/${encodeURIComponent(item.id)}`);
          if (!response.ok) throw new Error('The saved audit could not be opened.');
          showReport(await response.json()); error.hidden = true; status.textContent = 'Saved audit loaded.';
        } catch (failure) { showError(failure.message); }
      });
      row.append(open, element('span', new Date(item.createdAt).toLocaleString('en-GB'))); byId('history').append(row);
    }
    historyOffset += history.items.length;
    byId('history-status').textContent = `${history.total} saved ${history.total === 1 ? 'audit' : 'audits'}.`;
    byId('history-empty').hidden = history.total > 0;
    byId('load-history').hidden = historyOffset >= history.total;
  } catch { byId('history-status').textContent = 'History could not be loaded.'; }
}
byId('load-history').addEventListener('click', () => loadHistory());
loadHistory(true);

fetch('/api/progress').then(response => {
  if (!response.ok) throw new Error('Progress is unavailable.');
  return response.json();
}).then(progress => {
  const done = progress.stages.filter(stage => stage.status === 'completed').length;
  byId('progress-count').textContent = `${done} / ${progress.stages.length} stages completed`;
  byId('development-schedule').hidden = done === progress.stages.length;
  byId('progress').max = progress.stages.length; byId('progress').value = done;
  byId('stages').replaceChildren(...progress.stages.map(stage => {
    const item = element('li', `${stage.title}${stage.status === 'completed' ? ' · Completed' : ''}`);
    item.dataset.done = String(stage.status === 'completed'); return item;
  }));
}).catch(() => { byId('progress-count').textContent = 'Progress could not be loaded.'; });

let crawlEpoch = 0, crawlTimer, viewedCrawl, crawlPagesKey = '';
function crawlFailure(failure) {
  byId('crawl-error').textContent = failure.message; byId('crawl-error').hidden = false;
}
function renderCrawl(crawl) {
  const wasActive = !viewedCrawl || viewedCrawl.id !== crawl.id || ['running', 'cancelling'].includes(viewedCrawl.state);
  viewedCrawl = crawl;
  const selectedOption = [...byId('crawl-select').options].find(option => option.value === crawl.id);
  if (selectedOption) selectedOption.textContent = `${crawl.state} · ${crawl.seed} · ${new Date(crawl.createdAt).toLocaleString('en-GB')}`;
  const active = ['running', 'cancelling'].includes(crawl.state);
  byId('crawl-current').hidden = false; byId('crawl-start').disabled = active;
  byId('crawl-cancel').hidden = !active; byId('crawl-cancel').disabled = crawl.state === 'cancelling';
  const savedCount = crawl.pages.filter(page => page.state === 'completed').length;
  const statusText = `Crawl ${crawl.state}. ${savedCount} page ${savedCount === 1 ? 'audit' : 'audits'} saved.`;
  if (byId('crawl-status').textContent !== statusText) byId('crawl-status').textContent = statusText;
  byId('crawl-target').textContent = crawl.seed;
  byId('crawl-scope').textContent = crawl.scope;
  byId('crawl-summary').textContent = `${crawl.pages.length} / ${crawl.maxPages} page attempts · ${crawl.pending} queued · maximum depth ${crawl.maxDepth} · ${crawl.pages.filter(page => page.state === 'failed').length} failed · stop: ${crawl.stopReason ?? 'in progress'}.`;
  byId('crawl-limits').textContent = `${crawl.network.requests} / ${crawl.network.maxRequests} request attempts · ${crawl.network.bytes} / ${crawl.network.maxBytes} response bytes · ${crawl.limits.timeoutMs / 1000}-second overall deadline. Each page retains its own resource limits. ${crawl.partial ? 'Partial results: inspect failed pages and page-level resource exclusions.' : 'Human checks remain Not tested.'}`;
  const skipped = crawl.skipped;
  byId('crawl-skipped').textContent = `Skipped links: ${skipped.duplicate} duplicates, ${skipped.offOrigin} outside origin, ${skipped.unsupported} unsupported, ${skipped.depth} beyond depth. ${crawl.linkLimitReached ? 'The per-page link sample was truncated. ' : ''}${crawl.candidateLimitReached ? 'The candidate limit was reached.' : ''}`;
  byId('crawl-failure').textContent = crawl.error ?? '';
  const key = JSON.stringify(crawl.pages);
  if (key !== crawlPagesKey) {
    crawlPagesKey = key;
    const focusedId = document.activeElement?.dataset.scanId;
    byId('crawl-pages').replaceChildren(...crawl.pages.map(page => {
      const row = element('li', ''); row.append(element('p', `Depth ${page.depth} · ${page.state} · ${page.url}`));
      if (page.finalUrl && page.finalUrl !== page.url) row.append(element('p', `Final address: ${page.finalUrl}`));
      if (page.error) row.append(element('p', page.error));
      if (page.scanId) {
        const open = element('button', `Open page audit: ${page.finalUrl ?? page.url}`); open.type = 'button'; open.className = 'history-link'; open.dataset.scanId = page.scanId;
        open.addEventListener('click', async () => {
          try {
            const response = await fetch(`/api/scans/${encodeURIComponent(page.scanId)}`);
            if (!response.ok) throw new Error('The saved page audit could not be loaded.');
            showReport(await response.json()); status.textContent = 'Saved audit loaded.';
          } catch (failure) { crawlFailure(failure); }
        }); row.append(open);
      }
      return row;
    }));
    if (focusedId) [...byId('crawl-pages').querySelectorAll('button')].find(node => node.dataset.scanId === focusedId)?.focus({ preventScroll: true });
  }
  if (!active && wasActive) void loadHistory(true);
}
async function pollCrawl(id, epoch) {
  clearTimeout(crawlTimer);
  try {
    const response = await fetch(`/api/crawls/${encodeURIComponent(id)}`);
    if (!response.ok) throw new Error('The saved crawl could not be loaded. Reload saved crawls to retry.');
    const crawl = await response.json();
    if (epoch !== crawlEpoch) return;
    renderCrawl(crawl);
    if (['running', 'cancelling'].includes(crawl.state)) crawlTimer = setTimeout(() => void pollCrawl(id, epoch), 1000);
  } catch (failure) {
    if (epoch === crawlEpoch) { crawlFailure(failure); byId('crawl-status').textContent = 'Crawl status unavailable. Reload saved crawls to retry.'; }
  }
}
async function loadCrawls(preferred) {
  const epoch = ++crawlEpoch; clearTimeout(crawlTimer); byId('crawl-error').hidden = true;
  try {
    const response = await fetch('/api/crawls');
    if (!response.ok) throw new Error('Saved crawls could not be loaded.');
    const list = await response.json(); if (epoch !== crawlEpoch) return;
    byId('crawl-select').replaceChildren(...list.items.map(item => {
      const option = element('option', `${item.state} · ${item.seed} · ${new Date(item.createdAt).toLocaleString('en-GB')}`); option.value = item.id; return option;
    }));
    byId('crawl-saved').hidden = !list.items.length;
    if (!list.items.length) { viewedCrawl = undefined; byId('crawl-current').hidden = true; byId('crawl-start').disabled = false; return; }
    if (list.items.some(item => item.id === preferred)) byId('crawl-select').value = preferred;
    await pollCrawl(byId('crawl-select').value, epoch);
  } catch (failure) { if (epoch === crawlEpoch) crawlFailure(failure); }
}
byId('crawl-form').addEventListener('submit', async event => {
  event.preventDefault(); byId('crawl-start').disabled = true; byId('crawl-error').hidden = true;
  try {
    const response = await fetch('/api/crawls', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: byId('crawl-url').value, maxPages: Number(byId('crawl-pages-limit').value), maxDepth: Number(byId('crawl-depth').value) }) });
    const crawl = await response.json(); if (!response.ok) throw new Error(crawl.error ?? 'The crawl could not be started.');
    await loadCrawls(crawl.id);
  } catch (failure) { crawlFailure(failure); byId('crawl-start').disabled = false; }
});
byId('crawl-cancel').addEventListener('click', async () => {
  if (!viewedCrawl) return;
  const id = viewedCrawl.id, epoch = crawlEpoch; byId('crawl-cancel').disabled = true;
  try {
    const response = await fetch(`/api/crawls/${encodeURIComponent(id)}/cancel`, { method: 'POST' });
    const body = await response.json(); if (!response.ok) throw new Error(body.error ?? 'Cancellation could not be requested.');
    if (epoch === crawlEpoch) await pollCrawl(id, epoch);
  } catch (failure) { if (epoch === crawlEpoch) { crawlFailure(failure); byId('crawl-cancel').disabled = false; } }
});
byId('crawl-select').addEventListener('change', () => { void pollCrawl(byId('crawl-select').value, ++crawlEpoch); });
byId('crawl-reload').addEventListener('click', () => { void loadCrawls(viewedCrawl?.id); });
void loadCrawls();
