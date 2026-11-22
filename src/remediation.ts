import { readFile } from 'node:fs/promises';
import type { Page } from 'playwright';
import { contrastRatio, type collectContrast } from './contrast.js';

type Finding = { id: string; criteria: { code: string; url: string }[]; nodes: { target: unknown[]; html: string }[] };
type MechanicalEdit = { attribute: string; before: string | null; after: string | null };
type Context = { resolved: false; reason: string } | {
  resolved: true; selector: string; tag: string; before: string; after: string | null; editSelector: string;
  family: string | null; placeholders: string[]; mechanical: MechanicalEdit | null;
  text: string; nearbyText: string; inputType: string | null; role: string | null; language: string | null;
  sampleIndex: number | null; computedColor: string;
};
type Guidance = { title: string; recommendation: string; preconditions: string[]; verify: string };
const guidance: Record<string, Guidance> = {
  language: { title: 'Declare the reviewed page language', recommendation: 'Determine the primary language of this page and replace the language token with its valid language tag. No language has been inferred from text, URL or project settings.', preconditions: ['Confirm the primary language and separately mark passages in another language.'], verify: 'Check pronunciation and language changes with the relevant screen reader settings.' },
  'language-format': { title: 'Normalize the declared language tag', recommendation: 'Replace the underscore in the existing two-part declaration with its canonical language-tag format. This preserves the declared language and region; it does not confirm that they describe the page.', preconditions: ['The original declaration must still match the observed value.', 'Confirm that the declared language and region match the content.'], verify: 'Rescan the language rule and verify actual pronunciation; syntax alone does not establish the correct language.' },
  'image-alternative': { title: 'Choose an image alternative in context', recommendation: 'Inspect this image and its surrounding content. Replace the token with a reviewed description or function. Use an empty alternative only after confirming purely decorative purpose; do not derive text from the filename.', preconditions: ['Determine whether the image conveys information, performs a function or is decorative.', 'Check existing ARIA names and referenced text before choosing an alternative.'], verify: 'Review the image in context and verify the meaningful alternative with assistive technology.' },
  'control-name': { title: 'Name the actual control action', recommendation: 'Choose a name describing this control or link. The aria-label change is an illustrative option; prefer useful visible native text where possible and include any visible label in the accessible name.', preconditions: ['Confirm the actual destination or action; no purpose has been guessed.', 'Inspect aria-labelledby and visible text so the proposed name does not contradict them.'], verify: 'Operate the control and verify the announced name, role and state.' },
  'field-label': { title: 'Associate a reviewed field label', recommendation: 'Add a visible label describing this field. The preview reuses its unique ID or reserves a new one; replace the label token with reviewed wording rather than using its placeholder as the label.', preconditions: ['Confirm the field purpose and any format instructions.', 'Check the proposed ID remains unique and that existing ARIA labeling does not override the intended label.'], verify: 'Activate the label, focus the field and verify its name and instructions with a screen reader.' },
  role: { title: 'Choose the component semantics', recommendation: 'Compare the invalid role with the component behavior. Prefer a suitable native HTML control where possible. The role token is an illustration, not a guess at the intended component.', preconditions: ['Choose a role or native element based on actual behavior.', 'Implement required structure, states and keyboard interaction together.'], verify: 'Test keyboard operation and actual role/state announcements; a valid role string alone is insufficient.' },
  'checked-state': { title: 'Expose the actual checkbox state', recommendation: 'This checkbox role lacks aria-checked. Replace the token with the actual true, false or supported mixed state and keep the property synchronized when the component changes.', preconditions: ['Determine the actual checked state; no default has been guessed.', 'Verify the component pattern and update logic, including keyboard activation.'], verify: 'Toggle the control with the keyboard and verify every resulting state announcement.' },
  'expanded-state': { title: 'Expose the actual expansion state', recommendation: 'Replace this invalid aria-expanded value with the actual true or false state and update it when the controlled content opens or closes.', preconditions: ['Identify the controlled content and its current visibility.', 'Check role support, references and the component update logic.'], verify: 'Open and close the content and verify state changes and announcements.' },
  contrast: { title: 'Review a scoped contrast change', recommendation: 'Review the sampled text and background before editing the authored style. The CSS diff illustrates a color candidate for this selector; it is not the original stylesheet or a verified cascade change.', preconditions: ['Check visual exceptions, meaning, design intent and every relevant state.', 'Locate the authored rule and account for inheritance, specificity and other affected elements.'], verify: 'Inspect the local rendered result, resample contrast and test hover, focus, disabled and other relevant states.' }
};

export function previewDiff(before: string, after: string, format: string) {
  const previous = before.split('\n'), next = after.split('\n');
  return [`--- observed-${format}`, `+++ proposed-${format}`, `@@ -1,${previous.length} +1,${next.length} @@`,
    ...previous.map(line => `-${line}`), ...next.map(line => `+${line}`)].join('\n');
}

export async function collectRemediation(page: Page, violations: Finding[], incomplete: Finding[], contrast: Awaited<ReturnType<typeof collectContrast>>) {
  const supported = new Set(['html-has-lang', 'html-lang-valid', 'image-alt', 'input-image-alt', 'button-name', 'link-name', 'input-button-name', 'label', 'label-title-only', 'select-name', 'aria-roles', 'aria-required-attr', 'aria-valid-attr-value', 'color-contrast']);
  const all = [...violations.map(item => ({ ...item, findingKind: 'violation' as const })), ...incomplete.map(item => ({ ...item, findingKind: 'incomplete' as const }))]
    .flatMap(finding => finding.nodes.map(node => ({ finding, node })));
  const requests = all.filter(item => supported.has(item.finding.id)).slice(0, 100);
  const reader = await page.evaluateHandle<(args: unknown) => Context[]>(await readFile(new URL('./remediation-context.js', import.meta.url), 'utf8'));
  let contexts: Context[];
  try {
    contexts = await reader.evaluate((fn, args) => fn(args), { requests: requests.map(item => ({ ruleId: item.finding.id, target: item.node.target })), sampleSelectors: contrast.items.map(item => item.selector) });
  } finally { await reader.dispose(); }
  const skipped: { ruleId: string; target: unknown[]; reason: string }[] = [];
  const items = requests.flatMap(({ finding, node }, index) => {
    const context = contexts[index];
    if (!context.resolved || !context.family || !guidance[context.family]) {
      skipped.push({ ruleId: finding.id, target: node.target, reason: !context.resolved ? context.reason : 'This element does not meet a supported preview pattern.' });
      return [];
    }
    const instruction = guidance[context.family];
    let before = context.before, after = context.after, format = 'dom-opening-tag';
    let calculation: { foreground: number[]; background: number[]; ratio: number; requiredRatio: number } | null = null;
    let placeholders = context.placeholders;
    if (context.family === 'contrast') {
      format = 'computed-css-example';
      const sample = context.sampleIndex === null ? null : contrast.items[context.sampleIndex];
      let color = '{{REVIEWED_TEXT_COLOR}}'; placeholders = [color];
      if (finding.findingKind === 'violation' && sample?.status === 'fail' && sample.ratio !== null && !sample.reason && !sample.disabled) {
        const black = [0, 0, 0], white = [255, 255, 255];
        const foreground = contrastRatio(black, sample.background) >= contrastRatio(white, sample.background) ? black : white;
        const ratio = contrastRatio(foreground, sample.background);
        if (ratio >= sample.requiredRatio) {
          color = `rgb(${foreground.join(', ')})`; placeholders = [];
          calculation = { foreground, background: sample.background, ratio, requiredRatio: sample.requiredRatio };
        }
      }
      before = `${context.selector} { color: ${context.computedColor}; }`;
      after = `${context.selector} { color: ${color}; }`;
    }
    if (!after || before === after || after.length > 4000) {
      skipped.push({ ruleId: finding.id, target: node.target, reason: 'A complete bounded change preview could not be produced.' }); return [];
    }
    const mechanical = finding.findingKind === 'violation' ? context.mechanical : null;
    return [{ id: `recommendation-${index + 1}`, ruleId: finding.id, findingKind: finding.findingKind,
      target: node.target, selector: context.selector, editSelector: context.editSelector, family: context.family,
      decision: mechanical ? 'deterministic-candidate' : 'human-decision', status: 'not-applied',
      title: instruction.title, recommendation: `${instruction.recommendation} Observed element: ${context.selector}${context.text ? `; text: ${context.text}` : ''}.`,
      context: { tag: context.tag, text: context.text, nearbyText: context.nearbyText, inputType: context.inputType, role: context.role, language: context.language },
      proposal: { before, after, format, placeholders, diff: previewDiff(before, after, format),
        qualification: format === 'dom-opening-tag' ? 'Serialized DOM opening-tag preview; this is not a source-file patch. Replace every placeholder before use.' : 'Illustrative CSS from computed styles; this is not an authored stylesheet patch or a verified visual result.' },
      mechanicalEdit: mechanical, calculation, preconditions: instruction.preconditions,
      humanVerification: instruction.verify, criteria: finding.criteria }];
  });
  return { version: 1, status: 'not-applied', items, skipped,
    unsupportedNodes: all.filter(item => !supported.has(item.finding.id)).length,
    limit: 100, snippetLimit: 2000, truncated: all.filter(item => supported.has(item.finding.id)).length > requests.length,
    scope: 'Read-only previews from current main-document HTML and sampled styles. No source, page, file or human result was changed. Unsupported patterns, frames and shadow trees require separate review. Apply reviewed changes only to a local copy, then rescan and verify manually.' };
}
