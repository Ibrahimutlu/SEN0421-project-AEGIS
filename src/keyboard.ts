import { readFile } from 'node:fs/promises';
import type { Page } from 'playwright';

export type KeyboardMode = 'static-page' | 'controlled-fixture' | 'current-page' | 'offline-copy';
type Candidate = { key: number; selector: string; tag: string; text: string; html: string;
  tabIndex: number; styles: Record<string, string>; domOrder: number };
type Focus = Omit<Candidate, 'domOrder'> & {
  kind: 'element' | 'embedded-boundary'; focusVisible: boolean;
  rect: { x: number; y: number; width: number; height: number };
  inViewport: boolean; hidden: boolean; coveredAtCenter: boolean;
};
type Observation = Focus | { kind: 'document-boundary' };
type StopReason = 'document-boundary' | 'repeated-focus' | 'step-limit' | 'time-budget' | 'embedded-content' | 'entry-not-reached' | 'probe-error';
type Direction = 'forward' | 'reverse';
type Step = { direction: Direction; step: number; observation: Observation;
  indicator: { signal: 'style-change-observed' | 'no-style-change-observed' | 'unresolved'; changedProperties: string[]; before: Record<string, string> | null } | null };
type Concern = { code: string; selectors: string[]; explanation: string; criterion: string; status: 'needs-human-review' };

export async function probeKeyboard(page: Page, mode: KeyboardMode = 'current-page', options: { maxSteps?: number; timeBudgetMs?: number } = {}) {
  const maxSteps = Math.max(1, Math.min(32, options.maxSteps ?? 32));
  const timeBudgetMs = Math.max(0, Math.min(5000, options.timeBudgetMs ?? 5000));
  const deadline = Date.now() + timeBudgetMs;
  const reader = await page.evaluateHandle<(action: string) => unknown>(await readFile(new URL('./keyboard-dom.js', import.meta.url), 'utf8'));
  const read = <T>(action: string) => reader.evaluate((fn, command) => fn(command), action) as Promise<T>;
  const steps: Step[] = [];
  const concerns: Concern[] = [];
  let inventory: { items: Candidate[]; truncated: boolean } = { items: [], truncated: false };
  const stopped: Record<Direction, StopReason> = { forward: 'step-limit', reverse: 'step-limit' };
  const entry = { forward: { ready: false, preparationKeys: 0 }, reverse: { ready: false, preparationKeys: 0 } };
  let restored = false;
  let error: string | null = null;
  const addConcern = (code: string, selectors: string[], explanation: string, criterion: string) => {
    concerns.push({ code, selectors, explanation, criterion, status: 'needs-human-review' });
  };
  try {
    await read('reset');
    inventory = await read('inventory');
    const baseline = new Map(inventory.items.map(item => [item.key, item]));
    for (const direction of ['forward', 'reverse'] as const) {
      if (Date.now() >= deadline) { stopped[direction] = 'time-budget'; continue; }
      await read(`start-${direction}`);
      for (let preparation = 0; preparation < 4 && Date.now() < deadline; preparation++) {
        await page.keyboard.press(direction === 'forward' ? 'Tab' : 'Shift+Tab');
        entry[direction].preparationKeys++;
        if ((await read<Observation>('observe')).kind === 'document-boundary') {
          entry[direction].ready = true; break;
        }
      }
      await read('finish-start');
      if (!entry[direction].ready) {
        stopped[direction] = Date.now() >= deadline ? 'time-budget' : 'entry-not-reached';
        continue;
      }
      const seen = new Set<number>();
      let previous: number | null = null;
      let consecutive = 0;
      let leadingBoundaries = 0;
      for (let step = 1; step <= maxSteps; step++) {
        if (Date.now() >= deadline) { stopped[direction] = 'time-budget'; break; }
        await page.keyboard.press(direction === 'forward' ? 'Tab' : 'Shift+Tab');
        const observation = await read<Observation>('observe');
        if (observation.kind === 'document-boundary') {
          steps.push({ direction, step, observation, indicator: null });
          if (seen.size || ++leadingBoundaries >= 2) { stopped[direction] = 'document-boundary'; break; }
          continue;
        }
        const unfocused = baseline.get(observation.key)?.styles ?? null;
        const paintedOutline = (styles: Record<string, string>) => !['none', 'hidden'].includes(styles.outlineStyle) && parseFloat(styles.outlineWidth) > 0;
        const changes = unfocused ? Object.keys(observation.styles).filter(key => {
          if (key.startsWith('outline') && !paintedOutline(unfocused) && !paintedOutline(observation.styles)) return false;
          return observation.styles[key] !== unfocused[key];
        }) : [];
        const indicator: NonNullable<Step['indicator']> = { signal: unfocused ? changes.length ? 'style-change-observed' : 'no-style-change-observed' : 'unresolved', changedProperties: changes, before: unfocused };
        steps.push({ direction, step, observation, indicator });
        if (observation.kind === 'embedded-boundary') {
          addConcern('embedded-content', [observation.selector], 'Focus entered a frame or shadow host. Its internal navigation requires separate testing.', '2.1.2');
          stopped[direction] = 'embedded-content'; break;
        }
        consecutive = previous === observation.key ? consecutive + 1 : 1;
        if (seen.has(observation.key) && (previous !== observation.key || consecutive >= 3)) {
          addConcern('possible-keyboard-trap', [observation.selector], `${direction === 'forward' ? 'Tab' : 'Shift+Tab'} repeated focus without reaching a document boundary. Verify an exit method such as Escape or documented keys; an intentional modal loop is not automatically a failure.`, '2.1.2');
          stopped[direction] = 'repeated-focus'; break;
        }
        seen.add(observation.key); previous = observation.key;
      }
    }
    const positive = inventory.items.filter(item => item.tabIndex > 0);
    if (positive.length) addConcern('positive-tabindex', positive.map(item => item.selector), 'Positive tabindex values alter sequential navigation. Compare the observed order with the meaning and operation of the page; DOM or visual differences alone do not prove a failure.', '2.4.3');
    const noIndicator = new Set<string>();
    const obscured = new Set<string>();
    for (const step of steps) {
      if (step.observation.kind === 'document-boundary') continue;
      if (step.indicator?.signal !== 'style-change-observed') noIndicator.add(step.observation.selector);
      if (step.observation.hidden || !step.observation.inViewport || step.observation.coveredAtCenter) obscured.add(step.observation.selector);
    }
    if (noIndicator.size) addConcern('focus-indicator-unresolved', [...noIndicator], 'The sampled CSS did not show a focus style change, or an unfocused baseline was unavailable. Inspect the actual indicator; outlines, pseudo-elements, images and other effects may need visual review.', '2.4.7');
    if (obscured.size) addConcern('focus-not-exposed', [...obscured], 'A focused element was hidden, outside the viewport or covered at its center in the sampled state. Inspect clipping, overlays and the visible focus indicator.', '2.4.7');
  } catch {
    error = 'The keyboard probe could not finish in this page state. Review navigation manually.';
    stopped.forward = stopped.reverse = 'probe-error';
  } finally {
    try { restored = await read<boolean>('restore'); } catch { restored = false; }
    await reader.dispose().catch(() => {});
  }
  const observed = new Set(steps.flatMap(step => step.observation.kind === 'document-boundary' ? [] : [step.observation.key]));
  return {
    version: 1, mode, status: 'needs-human-review',
    scope: 'Bounded Tab and Shift+Tab traversal of the current main-document state. Controls are not activated; focus events can run in controlled fixtures or the current application page.',
    initialization: 'A temporary focus marker and up to four preparation keys per direction reach a document boundary before sampling. The marker is removed before recorded traversal. Focus and scroll are restored afterward where possible.',
    limitations: [
      mode === 'static-page' ? 'Site scripts and frames are disabled in URL scans, so dynamic traps and interaction states are not tested.' : mode === 'offline-copy' ? 'Author scripts, frames and external resources are disabled in local copies. These samples do not test the original interactive page.' : 'Only the current state is sampled; unopened dialogs and other interaction states are not tested.',
      'CSS changes are evidence, not a visual pass. Indicator contrast, pseudo-elements and meaningful order need human review.',
      'Arrow keys, Escape and control activation are not tested. Native groups, frames and shadow trees can have separate navigation rules.',
      'Unvisited candidate elements are not automatic failures. Native tab stops, grouping and sampling limits can explain them.'
    ],
    limits: { maxStepsPerDirection: maxSteps, timeBudgetMs, maxCandidates: 200 },
    candidates: inventory.items, candidateLimitReached: inventory.truncated,
    steps, stopped, entry, concerns, unvisited: inventory.items.filter(item => !observed.has(item.key)).map(item => item.selector),
    truncated: inventory.truncated || Object.values(stopped).some(reason => ['step-limit', 'time-budget', 'embedded-content', 'entry-not-reached', 'probe-error'].includes(reason)),
    restored, error,
    criteria: [
      { code: '2.4.3', url: 'https://www.w3.org/WAI/WCAG21/Understanding/focus-order.html' },
      { code: '2.4.7', url: 'https://www.w3.org/WAI/WCAG21/Understanding/focus-visible.html' },
      { code: '2.1.2', url: 'https://www.w3.org/WAI/WCAG21/Understanding/no-keyboard-trap.html' }
    ]
  };
}
