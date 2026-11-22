import { criteriaForTags } from './standards.js';

const check = (id: string, category: string, title: string, instruction: string, tags: string[]) =>
  ({ id, category, title, instruction, criteria: criteriaForTags(tags) });

export const reviewChecklist = [
  check('keyboard-operation', 'Keyboard', 'Operate every function',
    'Without a pointer, use Tab, Shift+Tab and the documented activation and arrow keys. Test links, forms, menus and dialogs in each relevant state. Record the page state, controls and actions covered.', ['wcag211']),
  check('keyboard-focus', 'Keyboard', 'Follow visible, meaningful focus',
    'Follow focus forward and backward through the page and opened components. Check that its sequence supports the task and that the focused control has a visible indicator. Record any skipped, hidden or confusing stops.', ['wcag243', 'wcag247']),
  check('keyboard-exit', 'Keyboard', 'Leave every component',
    'Enter dialogs, menus and embedded content using the keyboard. Test documented exit methods, including Escape where appropriate. An intentional modal loop needs a usable exit; record the keys and resulting focus.', ['wcag212']),
  check('reader-structure', 'Screen reader', 'Navigate page structure',
    'Using an actual screen reader, navigate headings, landmarks and reading order. Compare the announced structure with the content and task. Record the screen reader, browser, versions, navigation mode and sampled regions.', ['wcag131', 'wcag246']),
  check('reader-controls', 'Screen reader', 'Hear names, roles and states',
    'Operate form controls and interactive components with an actual screen reader. Check meaningful names, labels, roles and changing states. Record the controls, actions and actual announcements, including any missing information.', ['wcag332', 'wcag412']),
  check('reader-feedback', 'Screen reader', 'Hear errors and status updates',
    'Trigger relevant validation errors and status changes with an actual screen reader. Check that errors are identified and relevant updates are announced without unnecessary focus movement. Record the trigger, expected message and actual announcement.', ['wcag331', 'wcag413']),
  check('image-meaning', 'Content', 'Review image alternatives in context',
    'Compare each sampled image with its purpose in the page or control. Check useful alternatives and appropriate decorative treatment. Record which images were reviewed and why the alternative conveys their purpose.', ['wcag111'])
] as const;

export class ReviewError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

export type ReviewInput = {
  revision: number; status: 'not-tested' | 'pass' | 'fail'; reviewer: string;
  environment: string; notes: string; evidence: string; performed: boolean;
};
export type ReviewRecord = ReviewInput & { updatedAt: string | null };
export type SavedReview = { checkId: string; record: ReviewRecord };

export function validateReview(checkId: string, input: unknown): ReviewInput {
  if (!reviewChecklist.some(item => item.id === checkId)) throw new ReviewError('Unknown checklist item.');
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new ReviewError('A review record is required.');
  const value = input as Record<string, unknown>;
  const fields = ['revision', 'status', 'reviewer', 'environment', 'notes', 'evidence', 'performed'];
  if (Object.keys(value).some(key => !fields.includes(key))) throw new ReviewError('Unexpected review field.');
  if (!Number.isSafeInteger(value.revision) || Number(value.revision) < 0 || Number(value.revision) >= Number.MAX_SAFE_INTEGER) throw new ReviewError('A valid non-negative revision is required.');
  if (typeof value.status !== 'string' || !['not-tested', 'pass', 'fail'].includes(value.status)) throw new ReviewError('Choose Not tested, Pass or Fail.');
  if (typeof value.performed !== 'boolean') throw new ReviewError('State whether this check was performed.');
  const text = (key: string, max: number) => {
    if (typeof value[key] !== 'string' || value[key].length > max) throw new ReviewError(`${key} must be text of at most ${max} characters.`);
    return value[key].trim();
  };
  const result: ReviewInput = { revision: Number(value.revision), status: value.status as ReviewInput['status'],
    reviewer: text('reviewer', 120), environment: text('environment', 400), notes: text('notes', 1200), evidence: text('evidence', 1200), performed: value.performed };
  if (result.status !== 'not-tested' && (!result.performed || !result.reviewer || !result.environment || !result.notes || !result.evidence)) {
    throw new ReviewError('Pass or Fail requires a reviewer, test environment, observation notes, evidence and confirmation that the check was performed.');
  }
  if (result.status === 'not-tested' && result.performed) throw new ReviewError('Not tested must leave the performed confirmation unchecked.');
  return result;
}

export function buildReview(scanId: string, saved: SavedReview[]) {
  const records = new Map(saved.map(item => [item.checkId, item.record]));
  const items = reviewChecklist.map(item => ({ ...item, record: records.get(item.id) ?? {
    revision: 0, status: 'not-tested' as const, reviewer: '', environment: '', notes: '', evidence: '', performed: false, updatedAt: null
  } }));
  return { scanId, catalogVersion: 1, source: 'user-recorded',
    scope: 'User-recorded observations for this audit and the environment and page states described in each record. This checklist is a partial review, not a conformance statement. Evidence references are stored as text; files are not uploaded or verified.',
    items, summary: { total: items.length, notTested: items.filter(item => item.record.status === 'not-tested').length,
      pass: items.filter(item => item.record.status === 'pass').length, fail: items.filter(item => item.record.status === 'fail').length } };
}
