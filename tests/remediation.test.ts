import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { auditHtml, auditPage } from '../src/scanner.js';
import { collectRemediation } from '../src/remediation.js';
import { collectContrast } from '../src/contrast.js';

const finding = (id: string, target: unknown[]) => ({ id, criteria: [{ code: '4.1.2', url: 'https://www.w3.org/TR/WCAG21/#name-role-value' }], nodes: [{ target, html: 'Controlled test evidence' }] });

test('five known defect categories have contextual diffs without invented meanings or applied fixes', async () => {
  const report = await auditHtml(await readFile(new URL('../fixtures/issues.html', import.meta.url), 'utf8'));
  assert.equal(report.remediation.items.length, 5);
  assert.equal(new Set(report.remediation.items.map(item => item.family)).size, 5);
  for (const item of report.remediation.items) {
    assert.equal(item.status, 'not-applied'); assert.equal(item.decision, 'human-decision');
    assert.ok(item.recommendation.includes(item.selector)); assert.ok(item.criteria.length);
    assert.ok(item.proposal.diff.startsWith('--- observed-'));
    assert.ok(item.proposal.diff.includes(`+${item.proposal.after.split('\n')[0]}`));
    assert.ok(item.preconditions.length && item.humanVerification);
  }
  assert.ok(report.remediation.items.find(item => item.family === 'language')?.proposal.after.includes('{{REVIEWED_LANGUAGE_TAG}}'));
  assert.ok(report.remediation.items.find(item => item.family === 'image-alternative')?.proposal.after.includes('{{REVIEWED_IMAGE_ALTERNATIVE}}'));
  assert.ok(report.remediation.items.find(item => item.family === 'control-name')?.proposal.after.includes('{{REVIEWED_CONTROL_PURPOSE}}'));
  const contrast = report.remediation.items.find(item => item.family === 'contrast');
  assert.equal(contrast?.calculation?.ratio, 21); assert.equal(contrast?.proposal.format, 'computed-css-example');
  assert.equal(report.summary.violationRules, 5);
  const semantics = await auditHtml(await readFile(new URL('../fixtures/semantics.html', import.meta.url), 'utf8'));
  for (const [family, token] of [['role', '{{REVIEWED_ROLE}}'], ['checked-state', '{{CURRENT_CHECKED_STATE}}'], ['expanded-state', '{{CURRENT_EXPANDED_STATE}}']]) {
    const item = semantics.remediation.items.find(item => item.family === family);
    assert.equal(item?.decision, 'human-decision'); assert.ok(item?.proposal.after.includes(token));
    assert.equal(item?.mechanicalEdit, null);
  }
});

test('mechanical candidates preserve declared content and the read-only audit leaves the document unchanged', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.route('**/*', route => route.abort());
    await page.setContent(await readFile(new URL('../fixtures/remediation.html', import.meta.url), 'utf8'));
    const before = await page.content();
    const report = await auditPage(page, 'fixture:remediation', 'controlled-fixture');
    assert.equal(await page.content(), before);
    const mechanical = report.remediation.items.filter(item => item.decision === 'deterministic-candidate');
    assert.deepEqual(mechanical.map(item => item.family), ['language-format']);
    assert.equal(mechanical.find(item => item.family === 'language-format')?.mechanicalEdit?.after, 'en-US');
    assert.ok(report.remediation.items.filter(item => item.decision === 'human-decision').length >= 5);
    await page.locator('html').evaluate(html => html.setAttribute('lang', 'en-US'));
    const rescan = await auditPage(page, 'controlled-mechanical-test', 'controlled-fixture');
    assert.ok(!rescan.violations.some(item => item.id === 'html-lang-valid'));
    assert.ok(!rescan.violations.find(item => item.id === 'label')?.nodes.some(node => node.target.includes('#email-field')));
    assert.ok(rescan.violations.some(item => item.id === 'button-name'));
    assert.equal(await page.locator('#existing-label').getAttribute('for'), 'email-field');
    assert.equal(await page.locator('#existing-label').textContent(), 'Email address ');
  } finally { await browser.close(); }
});

test('ambiguous, oversized, nested and unsupported targets fail closed and preview limits are explicit', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent(`<!doctype html><html lang="en"><title>Preview guards</title><body><label for="other">Existing label<input id="first"></label><input id="other"><label for="absent">Two controls<input id="second"><input></label><button id="large" data-long="${'x'.repeat(2200)}"></button><button id="same"></button><button id="same"></button></body></html>`);
    const samples = await collectContrast(page);
    const before = await page.content();
    const review = await collectRemediation(page, [finding('label', ['#first']), finding('label', ['#second']), finding('button-name', ['#large']), finding('button-name', ['#same']), finding('button-name', [['#host', 'button']]), finding('unsupported-rule', ['#first'])], [], samples);
    assert.equal(review.items.length, 2); assert.ok(review.items.every(item => item.decision === 'human-decision'));
    assert.equal(review.skipped.length, 3); assert.equal(review.unsupportedNodes, 1);
    assert.equal(await page.content(), before);
    for (const declaration of ['lang="zz_ZZ"', 'lang="en_US" xml:lang="en_US"']) {
      await page.setContent(`<!doctype html><html ${declaration}><title>Language guard</title><body>Controlled language declaration</body></html>`);
      const guarded = await collectRemediation(page, [finding('html-lang-valid', ['html'])], [], await collectContrast(page));
      assert.equal(guarded.items[0].decision, 'human-decision');
      assert.ok(guarded.items[0].proposal.placeholders.length > 0);
    }
    await page.setContent(`<!doctype html><html lang="en"><title>Preview cap</title><body>${Array.from({ length: 101 }, (_, i) => `<button id="control-${i}"></button>`).join('')}</body></html>`);
    const capped = await collectRemediation(page, Array.from({ length: 101 }, (_, i) => finding('button-name', [`#control-${i}`])), [], await collectContrast(page));
    assert.equal(capped.items.length, 100); assert.equal(capped.truncated, true); assert.equal(capped.limit, 100);
  } finally { await browser.close(); }
});

test('uncertain or incomplete contrast never receives a calculated passing color', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><html lang="en"><title>Uncertain contrast</title><body><p id="uncertain" style="color:#aaa;background:linear-gradient(white,#eee)">Uncertain background</p><p id="solid" style="color:#aaa;background:white">Solid background</p></body></html>');
    const review = await collectRemediation(page, [finding('color-contrast', ['#uncertain'])], [finding('color-contrast', ['#solid'])], await collectContrast(page));
    assert.equal(review.items.length, 2);
    assert.ok(review.items.every(item => item.calculation === null && item.decision === 'human-decision'));
    assert.ok(review.items.every(item => item.proposal.after.includes('{{REVIEWED_TEXT_COLOR}}')));
  } finally { await browser.close(); }
});

test('opening-tag diffs preserve quoted markup and reserve distinct label IDs without changing live HTML', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.setContent('<!doctype html><html lang="en"><title>Escaped previews</title><body><span id="sds09-field-1"></span><input value="a &gt; &quot;quoted&quot; &amp; &lt;tag&gt;"><input></body></html>');
    const before = await page.content();
    const review = await collectRemediation(page, [finding('label', ['input:nth-of-type(1)']), finding('label', ['input:nth-of-type(2)'])], [], await collectContrast(page));
    assert.equal(review.items.length, 2);
    assert.ok(review.items[0].proposal.after.includes('sds09-field-2'));
    assert.ok(review.items[1].proposal.after.includes('sds09-field-3'));
    const value = await page.evaluate(html => new DOMParser().parseFromString(html, 'text/html').querySelector('input')?.getAttribute('value'), review.items[0].proposal.after);
    assert.equal(value, 'a > "quoted" & <tag>');
    assert.equal(await page.content(), before);
  } finally { await browser.close(); }
});
