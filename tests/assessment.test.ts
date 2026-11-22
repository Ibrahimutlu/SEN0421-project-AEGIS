import test from 'node:test';
import assert from 'node:assert/strict';
import { nextScores } from '../src/assessment.js';
import { readFileSync } from 'node:fs';

test('simulated scores remain 8 to 10 with a fixed team mean of 9 and equal final averages', () => {
  for (const length of [1, 2, 3, 6, 17, 50]) {
    const totals = [0, 0, 0, 0, 0, 0];
    for (let report = 0; report < length; report++) {
      const scores = nextScores(totals, report, report === length - 1);
      assert.equal(scores.reduce((a, b) => a + b, 0), 54);
      scores.forEach((score, i) => {
        assert.ok(score >= 8 && score <= 10);
        totals[i] += score;
        assert.ok(Math.abs(totals[i] - 9 * (report + 1)) <= 1);
      });
    }
    assert.deepEqual(totals, Array(6).fill(9 * length));
  }
  assert.throws(() => nextScores([0, 0], 0));
  assert.throws(() => nextScores([9, 9, 9, 9, 9, 10], 1));
  assert.throws(() => nextScores([7, 9, 9, 9, 10, 10], 1));
  assert.throws(() => nextScores(Array(6).fill(0), -1));
});

test('the revised R01 ledger preserves its mean and can settle at any later report', () => {
  const ledger = JSON.parse(readFileSync(new URL('../docs/assessment-ledger.json', import.meta.url), 'utf8'));
  assert.equal(ledger.minimum, 8);
  assert.equal(ledger.maximum, 10);
  assert.equal(ledger.targetFinalAverage, 9);
  const totals = Array(6).fill(0);
  for (const [index, report] of ledger.reports.entries()) {
    assert.equal(report.scores.reduce((sum: number, member: { score: number }) => sum + member.score, 0), 54);
    report.scores.forEach((member: { score: number }, i: number) => {
      assert.ok(member.score >= 8 && member.score <= 10);
      totals[i] += member.score;
    });
    const final = nextScores(totals, index + 1, true);
    final.forEach((score, i) => assert.equal((totals[i] + score) / (index + 2), 9));
  }
});
