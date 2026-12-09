import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium, type Locator, type Page } from 'playwright';
import { createApp } from '../src/app.js';
import { auditPage } from '../src/scanner.js';
import { ReportStore } from '../src/store.js';

const artifacts = new URL('../artifacts/stage13/', import.meta.url); await mkdir(artifacts, { recursive: true });
const store = new ReportStore(':memory:'), app = createApp({ store }), server = app.listen(0, '127.0.0.1');
await new Promise<void>(resolve => server.once('listening', resolve));
const address = server.address(); assert.ok(address && typeof address !== 'string');
const base = `http://127.0.0.1:${address.port}`, browser = await chromium.launch();
const observations: unknown[] = [], errors: string[] = [], checks: unknown[] = [];
async function tabTo(page: Page, target: Locator, direction = 'Tab') {
  await target.waitFor({ state: 'visible' });
  for (let step = 0; step < 180; step++) {
    if (await target.evaluate(node => node === document.activeElement)) {
      const focus = await target.evaluate(node => {
        const style = getComputedStyle(node), rect = node.getBoundingClientRect();
        return { id: node.id, label: node.getAttribute('aria-label') ?? node.textContent?.trim().slice(0, 90),
          outline: style.outlineStyle, outlineWidth: parseFloat(style.outlineWidth),
          inViewport: rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth };
      });
      assert.equal(focus.inViewport, true, JSON.stringify(focus));
      assert.notEqual(focus.outline, 'none', JSON.stringify(focus)); assert.ok(focus.outlineWidth >= 2, JSON.stringify(focus));
      observations.push({ width: page.viewportSize()?.width, direction, ...focus }); return;
    }
    await page.keyboard.press(direction);
  }
  throw new Error(`Keyboard could not reach ${target} using ${direction}.`);
}
async function check(page: Page, state: string) {
  const report = await auditPage(page, `regression:${state}`);
  assert.equal(report.violations.length, 0, JSON.stringify(report.violations));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${state}: page overflow`);
  checks.push({ state, width: page.viewportSize()?.width, automaticViolations: 0,
    incompleteRules: report.incomplete.map(item => item.id) });
}
async function shot(page: Page, name: string) {
  await page.screenshot({ path: fileURLToPath(new URL(name + '.png', artifacts)) });
}
try {
  for (const width of [1440, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 960 } });
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base); await page.locator('#progress-count').filter({ hasText: '14 stages completed' }).waitFor();
    await check(page, 'empty');
    await tabTo(page, page.getByRole('link', { name: 'Skip to content', exact: true }));
    await shot(page, `skip-${width}`); await page.keyboard.press('Enter');
    assert.equal(await page.locator('#main').evaluate(node => node === document.activeElement), true);
    await page.keyboard.press('Tab'); assert.equal(await page.locator('#example').evaluate(node => node === document.activeElement), true);
    await page.keyboard.press('Home'); for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowDown');
    assert.equal(await page.locator('#example').inputValue(), 'remediation');
    await tabTo(page, page.locator('#scan-button')); await page.keyboard.press('Enter');
    await page.getByText('Audit completed and saved.', { exact: true }).waitFor({ timeout: 40_000 });
    await tabTo(page, page.locator('.result-nav a[href="#all-tools"]')); await page.keyboard.press('Enter');
    const id = String(store.list(1).items[0].id);
    await tabTo(page, page.locator('#rule')); await page.keyboard.insertText('image-alt');
    assert.equal(await page.locator('.finding').count(), 1);
    await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Backspace');
    await page.keyboard.press('Tab'); assert.equal(await page.locator('#element').evaluate(node => node === document.activeElement), true);
    await page.keyboard.press('Shift+Tab'); assert.equal(await page.locator('#rule').evaluate(node => node === document.activeElement), true);
    await check(page, 'findings');
    await tabTo(page, page.locator('.remediation > summary').filter({ hasText: 'Normalize the declared language tag' }));
    await page.keyboard.press('Enter');
    await tabTo(page, page.getByRole('checkbox', { name: 'Apply this reviewed language-format correction to a local copy', exact: true }));
    await page.keyboard.press('Space');
    await tabTo(page, page.locator('#local-copy-details > summary')); await page.keyboard.press('Enter');
    await tabTo(page, page.locator('#copy-create')); await page.keyboard.press('Enter');
    await page.getByText('Local copy created and rescanned.', { exact: true }).waitFor({ timeout: 40_000 });
    await tabTo(page, page.locator('#copy-diff')); await shot(page, `local-copy-focus-${width}`);
    assert.equal(store.getCopy(await page.locator('#copy-select').inputValue())?.humanStatus, 'not-tested');
    await check(page, 'local-copy');
    await tabTo(page, page.locator('#contrast-details > summary')); await page.keyboard.press('Enter');
    await tabTo(page, page.getByRole('region', { name: 'Contrast sample table', exact: true }));
    for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight');
    if (width === 320) {
      await page.waitForFunction(() => document.querySelector('#contrast-details .table-scroll')!.scrollLeft > 0);
      await shot(page, 'mobile-table-scroll');
    }
    await tabTo(page, page.locator('#human-review-details > summary')); await page.keyboard.press('Enter');
    await tabTo(page, page.locator('#review-notes'));
    const note = `Automated keyboard regression at ${width}px. No human or screen reader check performed.`;
    await page.keyboard.insertText(note);
    await tabTo(page, page.locator('#review-save')); await page.keyboard.press('Enter');
    await page.getByText('Check saved.', { exact: true }).waitFor();
    assert.equal(store.getReview(id)?.summary.notTested, 7);
    assert.ok(store.getReview(id)?.items.some(item => item.record.notes === note));
    await check(page, 'saved-review'); await shot(page, `review-${width}`);
    await tabTo(page, page.locator('#download'));
    const download = page.waitForEvent('download'); await page.keyboard.press('Enter');
    const path = await (await download).path(); assert.ok(path);
    const json = JSON.parse(await readFile(path, 'utf8'));
    assert.equal(json.id, id); assert.equal(json.humanReview.summary.notTested, 7);
    await tabTo(page, page.locator('#history button').first()); await page.keyboard.press('Enter');
    await page.getByText('Saved audit loaded.', { exact: true }).waitFor();
    await tabTo(page, page.locator('.result-nav a[href="#all-tools"]')); await page.keyboard.press('Enter');
    await page.route('**/api/scans/demo', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"Synthetic scan unavailable"}' }));
    await tabTo(page, page.locator('#scan-button')); await page.keyboard.press('Enter');
    await page.locator('#error').filter({ hasText: 'Synthetic scan unavailable' }).waitFor();
    assert.equal(await page.locator('#scan-button').isEnabled(), true);
    assert.equal(store.getReview(id)?.summary.notTested, 7);
    await tabTo(page, page.locator('#scan-button')); await shot(page, `error-${width}`); await check(page, 'scan-failure');
    await page.unroute('**/api/scans/demo');
    await tabTo(page, page.locator('#example'), 'Shift+Tab'); await page.keyboard.press('Home'); await page.keyboard.press('ArrowDown');
    await tabTo(page, page.locator('#scan-button')); await page.keyboard.press('Enter');
    await page.getByText('Audit completed and saved.', { exact: true }).waitFor({ timeout: 40_000 });
    await tabTo(page, page.locator('.result-nav a[href="#all-tools"]')); await page.keyboard.press('Enter');
    assert.equal(await page.locator('.finding').count(), 0); await check(page, 'scan-recovered');
    for (const extra of width === 320 ? [390, 768] : []) {
      await page.setViewportSize({ width: extra, height: 960 }); await check(page, 'responsive'); await shot(page, `responsive-${extra}`);
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  await writeFile(new URL('result.json', artifacts), JSON.stringify({ passed: true, checks, focusObservations: observations,
    pageErrors: errors, humanChecksPerformed: false,
    limitations: 'Automated Chromium keyboard, computed focus styles, axe checks and viewport observations. No real assistive technology session or full conformance claim.' }, null, 2) + '\n');
  console.log(`Regression passed: ${checks.length} application states; keyboard-only audit/filter/local-copy/note/export/history/error/retry workflows at 1440px and 320px; additional 390px and 768px layouts. Human checks remain untested.`);
} finally {
  await browser.close(); await app.locals.stopCrawls(); await new Promise<void>(resolve => server.close(() => resolve())); store.close();
}
