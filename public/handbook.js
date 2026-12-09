(() => {
  const get = id => document.getElementById(id);
  const text = (tag, value) => { const node = document.createElement(tag); node.textContent = value; return node; };
  const help = get('help-dialog'), tour = get('tour-dialog');
  let content, loadPromise, tourStep = 0, tourOrigin, returnFocus;
  const steps = [
    { title: 'Start with a built-in example', target: 'main', selector: '.source-panel', body: 'Choose Example with known issues and select Start audit. Five automated rule groups are expected. Corrected example produces zero selected automated violations. All six examples are included and work offline.' },
    { title: 'Read the scope before interpreting a result', target: 'improvements', selector: '#results', body: 'Audit results retain the target, automatic findings, incomplete checks and scope. Public URL scans use a bounded static representation. Zero automatic findings does not establish full WCAG conformance.' },
    { title: 'Inspect one finding at a time', target: 'findings-panel', selector: '#findings-panel', body: 'Use the finding index, Previous/Next actions or the mobile selector. Rule/criterion and element filters narrow the display. Affected element opens raw HTML and failure evidence. Filters do not rewrite the saved audit.' },
    { title: 'Find a reviewed correction', target: 'improvements', selector: '#improvements', body: 'Run Remediation preview examples, then choose Normalize the declared language tag. The exact finding opens. Read the preconditions and proposal before selecting the reviewed language-format correction. Other suggestions can require a human decision.' },
    { title: 'Create, compare and undo a local copy', target: 'local-copy-details', selector: '#local-copy-details', body: 'Continue to local copy and select Create local copy. The controlled offline baseline has six rule groups and the applied copy has five. Undo local change and Rescan local copy return to six. External websites and original audit evidence are not changed.' },
    { title: 'Keep automated evidence and human checks separate', target: 'human-review-details', selector: '#human-review-details', body: 'Evidence contains contrast, image and keyboard observations. Human checks records what you actually tested. Leave unperformed checks as Not tested. Pass/Fail requires your reviewer details, environment, actual observations, evidence and performed confirmation.' },
    { title: 'Save and share the evidence', target: 'audit-export', selector: '#audit-export', body: 'Save checklist edits before exporting JSON, HTML or the printable report. Exports include saved evidence and current local-copy comparisons. Unsaved notes are excluded. History reopens saved audits after restart.' },
    { title: 'Your local workspace and help', target: 'main', selector: '#welcome-card', body: 'Installed AEGIS keeps data under your Windows Local AppData folder, separately from program files. Closing all installed AEGIS windows stops its local service. Back up data after shutdown. Reopen this tour, Terms, Privacy and team information from Help & guide at any time.' }
  ];
  function updateWelcome() {
    let dismissed = false; try { dismissed = localStorage.getItem('aegis-welcome-dismissed') === 'true'; } catch {}
    get('welcome-card').hidden = dismissed || !['home', 'all'].includes(document.body.dataset.view);
  }
  async function load() {
    if (content) return content;
    if (!loadPromise) loadPromise = fetch('/help-content.json').then(response => {
      if (!response.ok) throw new Error('Help content could not be loaded. Close Help and try again.'); return response.json();
    }).then(value => { content = value; return value; }).catch(error => { loadPromise = undefined; throw error; });
    return loadPromise;
  }
  async function openHelp(topic) {
    if (!help.open) { returnFocus = document.activeElement; help.showModal(); }
    get('help-error').hidden = true;
    get('help-content').replaceChildren(text('p', 'Loading local help...'));
    for (const button of get('help-topics').querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.helpTopic === topic));
    try {
      const data = await load(); const section = data[topic] ?? data.guide;
      const fragment = document.createDocumentFragment(); fragment.append(text('h3', section.title));
      for (const block of section.blocks) {
        if (block.heading) fragment.append(text('h4', block.heading));
        if (block.leader) { const card = text('p', block.leader); card.className = 'leader-responsibility'; fragment.append(card); }
        if (block.text) fragment.append(text('p', block.text));
        if (block.items) { const list = document.createElement('ul'); for (const item of block.items) list.append(text('li', item)); fragment.append(list); }
      }
      if (topic === 'guide') { const start = text('button', 'Start guided tour'); start.type = 'button'; start.dataset.startTour = ''; fragment.append(start); }
      get('help-content').replaceChildren(fragment); get('help-content').scrollTop = 0;
    } catch (error) { get('help-content').replaceChildren(); get('help-error').textContent = error.message; get('help-error').hidden = false; }
  }
  function cleanHighlight() { document.querySelectorAll('.tour-target').forEach(node => node.classList.remove('tour-target')); }
  function renderStep() {
    cleanHighlight(); const step = steps[tourStep];
    const available = step.target === 'main' || [...document.querySelectorAll('[data-audit-nav]')].some(node => !node.hidden);
    if (available) document.dispatchEvent(new CustomEvent('aegis:preview-tool', { detail: { target: step.target } }));
    const target = available ? document.querySelector(step.selector) : null;
    if (target?.getClientRects().length) target.classList.add('tour-target');
    get('tour-position').textContent = `STEP ${tourStep + 1} OF ${steps.length}`;
    get('tour-title').textContent = step.title; get('tour-text').textContent = step.body;
    get('tour-context').textContent = available ? 'This tour explains the workspace. It does not start scans, apply corrections or save human-check results.' : 'Run a built-in example after the tour to unlock this tool. No sample scan is started automatically.';
    get('tour-back').disabled = tourStep === 0; get('tour-next').textContent = tourStep === steps.length - 1 ? 'Finish tour' : 'Next step';
  }
  function startTour() {
    const originFocus = help.open ? returnFocus : document.activeElement;
    if (help.open) help.close(); returnFocus = originFocus; tourOrigin = document.body.dataset.view;
    tourStep = 0; renderStep(); tour.showModal();
  }
  function closeTour() { tour.close(); }
  tour.addEventListener('close', () => {
    cleanHighlight();
    const targets = { home: 'main', all: 'all-tools', history: 'history-title', project: 'progress-title', crawl: 'crawl-workspace', findings: 'findings-panel', improvements: 'improvements', copies: 'local-copy-details', evidence: 'evidence-panel', human: 'human-review-details', export: 'audit-export' };
    document.dispatchEvent(new CustomEvent('aegis:preview-tool', { detail: { target: targets[tourOrigin] ?? 'main' } }));
    if (returnFocus?.getClientRects().length) returnFocus.focus();
  });
  help.addEventListener('close', () => { if (returnFocus?.getClientRects().length) returnFocus.focus(); });
  document.addEventListener('click', event => {
    if (event.target.closest('[data-start-tour]')) startTour();
    const button = event.target.closest('[data-help-topic]'); if (button) void openHelp(button.dataset.helpTopic);
  });
  get('help-close').addEventListener('click', () => help.close()); get('tour-close').addEventListener('click', closeTour);
  get('tour-next').addEventListener('click', () => { if (tourStep === steps.length - 1) closeTour(); else { tourStep++; renderStep(); } });
  get('tour-back').addEventListener('click', () => { if (tourStep) { tourStep--; renderStep(); } });
  get('welcome-dismiss').addEventListener('click', () => { try { localStorage.setItem('aegis-welcome-dismissed', 'true'); } catch {} get('welcome-card').hidden = true; });
  document.addEventListener('aegis:view-changed', updateWelcome); updateWelcome();
  const query = new URLSearchParams(location.search);
  if (query.get('tour') === '1') startTour(); else if (query.has('help')) void openHelp(query.get('help'));
})();
