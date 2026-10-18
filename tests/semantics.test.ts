import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { auditHtml } from '../src/scanner.js';
import { guidanceForRule } from '../src/semantic-guidance.js';

test('name, label, role and state defects receive distinct explanations and retain rule evidence', async () => {
  const report = await auditHtml(await readFile(new URL('../fixtures/semantics.html', import.meta.url), 'utf8'));
  const expected = new Map([
    ['button-name', 'Accessible name'], ['label', 'Form label'],
    ['aria-roles', 'ARIA role and structure'], ['aria-required-attr', 'ARIA state and properties'],
    ['aria-valid-attr-value', 'ARIA state and properties'], ['image-alt', 'Image alternative']
  ]);
  for (const [id, category] of expected) {
    const finding = report.violations.find(item => item.id === id);
    assert.ok(finding, `${id} should be detected`);
    assert.equal(finding.guidance?.category, category);
    assert.ok(finding.guidance?.humanVerification);
    assert.ok(finding.nodes.every(node => node.html && node.target.length && node.checks.length));
  }
  assert.equal(guidanceForRule('color-contrast'), null);
  assert.equal(guidanceForRule('unrecognised-rule'), null);
  assert.match(guidanceForRule('label-content-name-mismatch')!.explanation, /visible label/);
});

test('empty, missing, existing and linked image alternatives all remain human decisions', async () => {
  const report = await auditHtml(await readFile(new URL('../fixtures/semantics.html', import.meta.url), 'utf8'));
  const images = report.imageReview.items;
  assert.equal(images.length, 4);
  for (const image of images) {
    assert.equal(image.status, 'needs-human-review');
    assert.equal(image.purpose, 'not-determined');
  }
  assert.equal(images.find(item => item.selector === '#missing-alt')?.alt, null);
  assert.equal(images.find(item => item.selector === '#empty-alt')?.alt, '');
  assert.equal(images.find(item => item.selector === '#existing-alt')?.alt, 'Quarterly revenue chart');
  assert.equal(images.find(item => item.selector === '#linked-empty-alt')?.linked, true);
  const known = report.violations.find(item => item.id === 'image-alt');
  assert.equal(known?.nodes.length, 1);
  assert.match(report.imageReview.scope, /main document/);
});

test('image context preserves declared ARIA text, excludes hidden elements and discloses the review cap', async () => {
  const image = '<img width="20" height="20" src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'20\' height=\'20\'/%3E"';
  const html = `<!doctype html><html lang="en"><title>Image context limits</title><body><main><h1>Review</h1>
    ${image} id="named" aria-label="Declared name" aria-labelledby="caption" alt="&lt;script&gt;untrusted&lt;/script&gt;">
    <span id="caption">Visible caption</span>
    ${image} id="hidden" hidden alt="Hidden">
    ${Array.from({ length: 101 }, (_, i) => `${image} id="image-${i}" alt="">`).join('')}
    </main></body></html>`;
  const report = await auditHtml(html);
  assert.equal(report.imageReview.items.length, 100);
  assert.equal(report.imageReview.truncated, true);
  const named = report.imageReview.items.find(item => item.selector === '#named');
  assert.equal(named?.ariaLabel, 'Declared name');
  assert.equal(named?.labelledBy, 'caption');
  assert.equal(named?.alt, '<script>untrusted</script>');
  assert.ok(!report.imageReview.items.some(item => item.selector === '#hidden'));
});
