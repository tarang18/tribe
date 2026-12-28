import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAdaptiveCalories } from '../src/utils/adaptiveCalories.js';

const today = new Date('2026-12-28T12:00:00Z');

test('returns need_data when fewer than 3 weigh-ins or under 5 day span', () => {
  const res = computeAdaptiveCalories({
    weightLogs: [
      { date: '2026-12-27', weightKg: 72.0 },
      { date: '2026-12-28', weightKg: 71.8 }
    ],
    dailyCalorieGoal: 2300,
    goal: 'cut',
    today
  });
  assert.equal(res.ready, false);
  assert.equal(res.status, 'need_data');
});

test('nudges calories down when weight stalls on a cut', () => {
  const res = computeAdaptiveCalories({
    weightLogs: [
      { date: '2026-12-10', weightKg: 75.0 },
      { date: '2026-12-15', weightKg: 75.1 },
      { date: '2026-12-21', weightKg: 75.0 },
      { date: '2026-12-27', weightKg: 75.0 }
    ],
    dailyCalorieGoal: 2300,
    dailyProteinGoal: 150,
    goal: 'cut',
    today
  });
  assert.equal(res.ready, true);
  assert.equal(res.status, 'adjust_down');
  assert.ok(res.deltaCalories <= -100 && res.deltaCalories >= -250);
  assert.equal(res.suggestedCalories, 2300 + res.deltaCalories);
});

test('reports on_track when weight drops at steady fat-loss pace', () => {
  const res = computeAdaptiveCalories({
    weightLogs: [
      { date: '2026-12-13', weightKg: 75.0 },
      { date: '2026-12-20', weightKg: 74.55 },
      { date: '2026-12-27', weightKg: 74.1 }
    ],
    dailyCalorieGoal: 2200,
    goal: 'cut',
    today
  });
  assert.equal(res.ready, true);
  assert.equal(res.status, 'on_track');
  assert.equal(res.deltaCalories, 0);
});

test('nudges calories up when lean bulk weight is flat and respects safe floor', () => {
  const bulkRes = computeAdaptiveCalories({
    weightLogs: [
      { date: '2026-12-10', weightKg: 68.0 },
      { date: '2026-12-18', weightKg: 68.0 },
      { date: '2026-12-26', weightKg: 68.0 }
    ],
    dailyCalorieGoal: 2600,
    goal: 'lean_bulk',
    today
  });
  assert.equal(bulkRes.status, 'adjust_up');
  assert.ok(bulkRes.suggestedCalories > 2600);

  const floorRes = computeAdaptiveCalories({
    weightLogs: [
      { date: '2026-12-10', weightKg: 70.0 },
      { date: '2026-12-18', weightKg: 70.2 },
      { date: '2026-12-26', weightKg: 70.4 }
    ],
    dailyCalorieGoal: 1400,
    goal: 'cut',
    today
  });
  assert.equal(floorRes.suggestedCalories, 1400);
});

test('respects 7-day cooldown after user applies a new target', () => {
  const res = computeAdaptiveCalories({
    weightLogs: [
      { date: '2026-12-10', weightKg: 75.0 },
      { date: '2026-12-18', weightKg: 75.0 },
      { date: '2026-12-27', weightKg: 75.0 }
    ],
    dailyCalorieGoal: 2000,
    goal: 'cut',
    lastAdjustDate: '2026-12-26',
    today
  });
  assert.equal(res.status, 'on_track');
  assert.equal(res.deltaCalories, 0);
  assert.equal(res.headline, 'Target locked in');
  assert.equal(res.cooldownDaysLeft, 5);
});
