import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createApp } from '../src/app.js';
import { ReportStore } from '../src/store.js';
import { auditPage } from '../src/scanner.js';

const output = new URL('../docs/images/', import.meta.url);
await mkdir(output, { recursive: true });
const store = new ReportStore(':memory:'), app = createApp({ store });
const server = app.listen(0, '127.0.0.1');
await new Promise<void>(resolve => server.once('listening', resolve));
const address = server.address();
assert.ok(address && typeof address !== 'string');
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  await page.goto('http://127.0.0.1:' + address.port);
  await page.locator('#progress-count').filter({ hasText: '14 stages completed' }).waitFor();
  const initial = await auditPage(page, 'interface-documentation');
  assert.equal(initial.violations.length, 0, JSON.stringify(initial.violations));
  await page.screenshot({ path: fileURLToPath(new URL('workspace.png', output)), fullPage: true });
  await page.getByRole('button', { name: 'Start audit' }).click();
  await page.getByText('Audit completed and saved.', { exact: true }).waitFor({ timeout: 40_000 });
  assert.equal(await page.locator('.finding').count(), 5);
  assert.equal(await page.locator('#metric-violations').textContent(), '5');
  assert.equal(await page.locator('#metric-elements').textContent(), '5');
  assert.equal(await page.locator('#metric-review').textContent(), '0');
  const findings = await auditPage(page, 'interface-documentation-findings');
  assert.equal(findings.violations.length, 0, JSON.stringify(findings.violations));
  await page.locator('#results').scrollIntoViewIfNeeded();
  await page.screenshot({ path: fileURLToPath(new URL('findings.png', output)) });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => scrollTo(0, 0));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: fileURLToPath(new URL('mobile.png', output)) });
  console.log('Documentation screenshots captured from temporary fixture data; live result metrics and sampled automatic checks passed.');
} finally {
  await browser.close();
  await app.locals.stopCrawls();
  await new Promise<void>(resolve => server.close(() => resolve()));
  store.close();
}
