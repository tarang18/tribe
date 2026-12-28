import test from 'node:test';
import assert from 'node:assert/strict';
import { computeMilestones } from '../src/utils/analyticsMetrics.js';

test('computeMilestones starts at 0/8 unlocked for a brand-new user with no fake progress', () => {
  const res = computeMilestones({
    workoutLogs: [],
    weightLogs: [],
    personalRecords: {},
    stepLogs: [],
    todaySteps: null,
    nutritionLogs: [],
    nutritionToday: null,
    dailyProteinGoal: 120,
    today: new Date('2026-12-28T12:00:00Z')
  });
  assert.equal(res.length, 8);
  assert.equal(res.filter((m) => m.unlocked).length, 0);
  assert.equal(res.find((m) => m.id === 'steps_10k').progressLabel, '0 / 10,000');
  assert.equal(res.find((m) => m.id === 'protein_hit').progressLabel, '0 / 120g');
});

test('computeMilestones unlocks earned badges accurately from real logs', () => {
  const res = computeMilestones({
    workoutLogs: [
      { id: '1', date: '2026-12-28' },
      { id: '2', date: '2026-12-27' },
      { id: '3', date: '2026-12-26' }
    ],
    weightLogs: [
      { date: '2026-12-25', weightKg: 72 },
      { date: '2026-12-24', weightKg: 72.4 }
    ],
    personalRecords: { bench_press: { weightKg: 90, reps: 5 } },
    stepLogs: [{ date: '2026-12-27', steps: 10450 }],
    todaySteps: { date: '2026-12-28', steps: 6000 },
    nutritionLogs: [],
    nutritionToday: { date: '2026-12-28', meals: [{ protein: 65 }, { protein: 70 }] },
    dailyProteinGoal: 130,
    today: new Date('2026-12-28T12:00:00Z')
  });
  const byId = Object.fromEntries(res.map((m) => [m.id, m]));
  assert.equal(byId.first_workout.unlocked, true);
  assert.equal(byId.streak_3.unlocked, true);
  assert.equal(byId.streak_7.unlocked, false);
  assert.equal(byId.workouts_10.unlocked, false);
  assert.equal(byId.steps_10k.unlocked, true);
  assert.equal(byId.protein_hit.unlocked, true);
  assert.equal(byId.first_pr.unlocked, true);
  assert.equal(byId.active_week.unlocked, true);
  assert.equal(res.filter((m) => m.unlocked).length, 6);
});
