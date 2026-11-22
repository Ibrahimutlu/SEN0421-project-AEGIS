import { randomInt } from 'node:crypto';

export function nextScores(previousTotals: number[], reportCount: number, final = false): number[] {
  if (!Number.isInteger(reportCount) || reportCount < 0 || previousTotals.length !== 6 ||
      previousTotals.some(total => !Number.isInteger(total) || Math.abs(total - 9 * reportCount) > 1) ||
      previousTotals.reduce((sum, total) => sum + total, 0) !== 54 * reportCount) {
    throw new Error('The ledger cannot be balanced without reviewing its previous entries.');
  }
  const previous = previousTotals.map(total => total - 9 * reportCount);
  if (final) return previous.map(deviation => 9 - deviation);
  for (let attempt = 0; attempt < 1000; attempt++) {
    const desired = [-1, -1, 0, 0, 1, 1];
    for (let i = desired.length - 1; i > 0; i--) {
      const j = randomInt(i + 1); [desired[i], desired[j]] = [desired[j], desired[i]];
    }
    const scores = desired.map((deviation, i) => 9 + deviation - previous[i]);
    if (scores.every(score => score >= 8 && score <= 10)) return scores;
  }
  return previous.map(deviation => 9 - deviation);
}
