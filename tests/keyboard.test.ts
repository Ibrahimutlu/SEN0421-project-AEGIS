import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { auditHtml } from '../src/scanner.js';
import { probeKeyboard } from '../src/keyboard.js';

test('observed traversal exposes positive tabindex, missing style evidence and a controlled Tab trap', async () => {
  const report = await auditHtml(await readFile(new URL('../fixtures/keyboard.html', import.meta.url), 'utf8'));
  const keyboard = report.keyboardReview;
  const forward = keyboard.steps.filter(step => step.direction === 'forward' && step.observation.kind === 'element');
  assert.equal(forward[0]?.observation.kind === 'element' && forward[0].observation.selector, '#first-priority');
  assert.equal(forward[1]?.observation.kind === 'element' && forward[1].observation.selector, '#second-priority');
  assert.ok(keyboard.concerns.some(item => item.code === 'positive-tabindex'));
  assert.ok(keyboard.concerns.some(item => item.code === 'focus-indicator-unresolved' && item.selectors.includes('#no-indicator')));
  assert.ok(keyboard.concerns.some(item => item.code === 'possible-keyboard-trap' && item.selectors.includes('#trap')));
  assert.equal(keyboard.stopped.forward, 'repeated-focus');
  assert.equal(keyboard.status, 'needs-human-review');
  assert.equal(keyboard.restored, true);
});

test('a single tab stop reaches the document boundary without being called a trap', async () => {
  const report = await auditHtml('<!doctype html><html lang="en"><title>One stop</title><body><main><h1>One stop</h1><button id="only">Only control</button><button disabled>Disabled</button><button hidden>Hidden</button><button tabindex="-1">Not sequential</button></main></body></html>');
  const keyboard = report.keyboardReview;
  assert.equal(keyboard.candidates.length, 1);
  assert.ok(keyboard.steps.some(step => step.direction === 'forward' && step.observation.kind === 'element' && step.observation.selector === '#only'));
  assert.ok(keyboard.steps.some(step => step.direction === 'reverse' && step.observation.kind === 'element' && step.observation.selector === '#only'));
  assert.equal(keyboard.stopped.forward, 'document-boundary');
  assert.ok(!keyboard.concerns.some(item => item.code === 'possible-keyboard-trap'));
});

test('probe restores focus, scroll and body attributes and discloses step or time limits', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><html lang="en"><title>Probe bounds</title><body tabindex="3"><main><h1>Probe bounds</h1><button id="initial">Initial</button><button>Second</button><button>Third</button><div style="height:2000px"></div></main></body></html>');
    await page.locator('#initial').focus(); await page.evaluate(() => window.scrollTo(0, 300));
    const before = await page.evaluate(() => ({ id: document.activeElement?.id, y: scrollY, tabIndex: document.body.getAttribute('tabindex') }));
    const bounded = await probeKeyboard(page, 'controlled-fixture', { maxSteps: 1 });
    assert.equal(bounded.truncated, true);
    assert.ok(bounded.steps.length <= 2);
    assert.deepEqual(await page.evaluate(() => ({ id: document.activeElement?.id, y: scrollY, tabIndex: document.body.getAttribute('tabindex') })), before);
    const timeout = await probeKeyboard(page, 'controlled-fixture', { timeBudgetMs: 0 });
    assert.equal(timeout.steps.length, 0);
    assert.equal(timeout.stopped.forward, 'time-budget');
    assert.equal(timeout.stopped.reverse, 'time-budget');
    assert.equal(timeout.truncated, true);
  } finally { await browser.close(); }
});

test('candidate truncation and invisible focused controls remain review evidence', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><html lang="en"><title>Inventory cap</title><body><main><h1>Inventory</h1><button id="invisible" style="opacity:0">Invisible</button>${Array.from({ length: 205 }, (_, i) => `<button>Control ${i}</button>`).join('')}</main></body></html>`);
    const report = await probeKeyboard(page, 'controlled-fixture', { maxSteps: 2 });
    assert.equal(report.candidateLimitReached, true);
    assert.equal(report.candidates.length, 200);
    assert.ok(report.concerns.some(item => item.code === 'focus-not-exposed' && item.selectors.includes('#invisible')));
  } finally { await browser.close(); }
});

test('intercepted preparation keys leave an incomplete sample and remove temporary markers', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><html lang="en"><title>Intercepted keys</title><body><button id="only">Only control</button><script>document.addEventListener("keydown", event => { if (event.key === "Tab") event.preventDefault(); });</script></body></html>');
    const before = await page.locator('body').innerHTML();
    const report = await probeKeyboard(page, 'controlled-fixture');
    assert.equal(report.stopped.forward, 'entry-not-reached');
    assert.equal(report.stopped.reverse, 'entry-not-reached');
    assert.equal(report.steps.length, 0);
    assert.equal(report.entry.forward.preparationKeys, 4);
    assert.equal(report.truncated, true);
    assert.equal(report.status, 'needs-human-review');
    assert.deepEqual(report.unvisited, ['#only']);
    assert.equal(await page.locator('body').innerHTML(), before);
  } finally { await browser.close(); }
});
