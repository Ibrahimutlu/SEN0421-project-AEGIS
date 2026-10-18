import { readFile } from 'node:fs/promises';
import type { Page } from 'playwright';

type Guidance = {
  category: string; explanation: string; inspect: string[]; humanVerification: string;
};

const name: Guidance = {
  category: 'Accessible name',
  explanation: 'Assistive technology needs a meaningful name to identify the purpose of this control or link.',
  inspect: [
    'Check the visible text and any aria-label or aria-labelledby references on the reported element.',
    'Prefer native HTML naming, such as button text or an associated label. Referenced label IDs must exist and contain useful text.'
  ],
  humanVerification: 'Confirm that the announced name describes the actual action and includes its visible label. This audit does not verify screen reader announcements.'
};
const label: Guidance = {
  category: 'Form label',
  explanation: 'A form field needs a programmatic label so its purpose can be identified independently of its position or placeholder.',
  inspect: [
    'Check that a label wraps the field or its for attribute matches the field ID.',
    'If aria-labelledby supplies the name, inspect every referenced ID. A placeholder alone is not a persistent label.'
  ],
  humanVerification: 'Check the label, instructions and required format in context, then verify the announcement with assistive technology.'
};
const role: Guidance = {
  category: 'ARIA role and structure',
  explanation: 'A role declares what a component is. An invalid role or missing required parent/child structure can make that declaration unusable.',
  inspect: [
    'Inspect the reported role and its required parent/child relationships against the component pattern.',
    'Use a native HTML element where possible. A role alone does not implement keyboard behavior or state changes.'
  ],
  humanVerification: 'Verify that the declared role matches the actual behavior. Keyboard interaction and screen reader operation still need separate testing.'
};
const state: Guidance = {
  category: 'ARIA state and properties',
  explanation: 'ARIA properties must be supported by the role, use valid values and expose the current state of the component.',
  inspect: [
    'Use the rule evidence to identify unsupported, missing or invalid ARIA attributes and unresolved ID references.',
    'Check required states such as aria-checked, aria-expanded or aria-valuenow against the role and actual component state.'
  ],
  humanVerification: 'Operate the component and verify that its state and announcements update. A static scan checks only the captured state.'
};
const image: Guidance = {
  category: 'Image alternative',
  explanation: 'An image needs a text alternative appropriate to its purpose, or an intentional empty alternative when it is purely decorative.',
  inspect: [
    'Inspect the existing alt, aria-label and aria-labelledby declarations and the surrounding text or link.',
    'Use the image context review to decide whether information, function or decoration is intended. Do not generate a description from a filename.'
  ],
  humanVerification: 'A person must decide the image purpose and whether its alternative conveys the relevant meaning. Existing or empty alt text is not proof of suitability.'
};

const guidance = new Map<string, Guidance>();
for (const id of ['button-name', 'link-name', 'input-button-name', 'select-name', 'aria-command-name', 'aria-input-field-name', 'aria-toggle-field-name', 'aria-dialog-name', 'aria-meter-name', 'aria-progressbar-name', 'aria-tooltip-name', 'aria-treeitem-name']) guidance.set(id, name);
for (const id of ['label', 'label-title-only']) guidance.set(id, label);
for (const id of ['aria-roles', 'aria-allowed-role', 'aria-required-children', 'aria-required-parent', 'aria-deprecated-role']) guidance.set(id, role);
for (const id of ['aria-allowed-attr', 'aria-required-attr', 'aria-valid-attr', 'aria-valid-attr-value', 'aria-prohibited-attr', 'aria-conditional-attr']) guidance.set(id, state);
for (const id of ['image-alt', 'input-image-alt', 'svg-img-alt', 'role-img-alt', 'area-alt', 'object-alt']) guidance.set(id, image);
guidance.set('label-content-name-mismatch', {
  ...name,
  explanation: 'The accessible name does not contain the visible label, which can prevent a speech input user from identifying the control by what they see.',
  inspect: ['Compare the visible label with aria-label and aria-labelledby text.', 'Keep the visible label in the accessible name and confirm the wording still describes the action.']
});
guidance.set('aria-hidden-focus', {
  ...state,
  explanation: 'An element hidden from assistive technology contains content that can still receive keyboard focus.',
  inspect: ['Inspect aria-hidden on the element and its ancestors, along with focusable descendants.', 'Align visibility and focus behavior; do not hide an active control from assistive technology.']
});

export function guidanceForRule(ruleId: string): Guidance | null {
  return guidance.get(ruleId) ?? null;
}

export type ImageContext = {
  selector: string; element: string; alt: string | null; ariaLabel: string | null;
  labelledBy: string | null; role: string | null; linked: boolean; hiddenFromAT: boolean;
  observation: string; status: 'needs-human-review'; purpose: 'not-determined';
};

export async function collectImageContext(page: Page) {
  const context = await page.evaluate<{ items: ImageContext[]; truncated: boolean }>(
    await readFile(new URL('./image-context.js', import.meta.url), 'utf8')
  );
  return { ...context, limit: 100,
    scope: 'Visible img and input[type=image] elements in the main document. CSS backgrounds, SVG/canvas and shadow trees require separate review.',
    instruction: 'Decide whether each image conveys information, performs a function or is purely decorative. Meaning and alternative text remain human decisions.',
    guidanceUrl: 'https://www.w3.org/WAI/tutorials/images/decision-tree/'
  };
}
