import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWeeklySummaryText,
  buildWorkoutsCsv,
  computeAdherenceStats,
  computeTopPRs,
  computeTrainingStreaks,
  computeWeeklyVolume
} from '../src/utils/analyticsMetrics.js';

test('computeTrainingStreaks calculates current and best streaks using local dates', () => {
  const today = new Date(2026, 11, 27, 12, 0, 0); // Dec 27, 2026 local
  const workouts = [
    { date: '2026-12-26' },
    { date: '2026-12-25' },
    { date: '2026-12-24' },
    { date: '2026-12-10' },
    { date: '2026-12-11' },
    { date: '2026-12-12' },
    { date: '2026-12-13' },
    { date: '2026-12-14' }
  ];
  const weights = [{ date: '2026-12-27' }];
  const res = computeTrainingStreaks(workouts, weights, today);
  assert.equal(res.currentStreak, 4); // Dec 24, 25, 26, 27
  assert.equal(res.bestStreak, 5); // Dec 10-14
  assert.equal(res.activeDays30d, 9);
});

test('computeWeeklyVolume buckets rolling 7-day windows accurately', () => {
  const today = new Date(2026, 11, 27, 12, 0, 0);
  const workouts = [
    { date: '2026-12-27', totalVolumeKg: 3000, durationMinutes: 45 },
    { date: '2026-12-23', totalVolumeKg: 2500, durationMinutes: 40 },
    { date: '2026-12-18', totalVolumeKg: 4000, durationMinutes: 55 }
  ];
  const weeks = computeWeeklyVolume(workouts, 4, today);
  assert.equal(weeks.length, 4);
  assert.equal(weeks[3].volumeKg, 5500);
  assert.equal(weeks[3].sessions, 2);
  assert.equal(weeks[2].volumeKg, 4000);
});

test('computeTopPRs ranks by estimated 1RM descending', () => {
  const prs = {
    bench: { exerciseName: 'Bench', weightKg: 80, reps: 5 },
    deadlift: { exerciseName: 'Deadlift', weightKg: 140, reps: 5, estimated1RM: 158 },
    zero: { exerciseName: 'Empty', weightKg: 0, reps: 0 }
  };
  const top = computeTopPRs(prs, 5);
  assert.equal(top.length, 2);
  assert.equal(top[0].id, 'deadlift');
  assert.ok(top[1].estimated1RM > 80);
});

test('computeAdherenceStats merges today live metrics with historical logs', () => {
  const res = computeAdherenceStats({
    stepLogs: [{ date: '2026-12-26', steps: 11000 }],
    todaySteps: { date: '2026-12-27', steps: 9000 },
    nutritionLogs: [{ date: '2026-12-26', meals: [{ calories: 2300, protein: 140 }] }],
    nutritionToday: { date: '2026-12-27', meals: [{ calories: 2500, protein: 160 }] },
    dailyStepGoal: 10000,
    dailyCalorieGoal: 2400
  });
  assert.equal(res.avgSteps, 10000);
  assert.equal(res.stepGoalHitDays, 1);
  assert.equal(res.avgCalories, 2400);
  assert.equal(res.avgProtein, 150);
  assert.equal(res.calGoalHitDays, 2);
});

test('buildWorkoutsCsv escapes quotes/commas and buildWeeklySummaryText formats lines', () => {
  const csv = buildWorkoutsCsv([
    {
      date: '2026-12-27',
      routineName: 'Push, "Heavy"',
      durationMinutes: 50,
      totalVolumeKg: 4200,
      exercises: [{ exerciseName: 'Bench Press', sets: [{ completed: true }, { completed: false }] }]
    }
  ]);
  assert.ok(csv.includes('"Push, ""Heavy"""'));
  assert.ok(csv.includes(',1'));
  const txt = buildWeeklySummaryText({
    athleteName: 'Tarang',
    streaks: { currentStreak: 4, bestStreak: 7, activeDays30d: 12 },
    thisWeek: { sessions: 3, volumeKg: 9500 },
    adherence: { loggedStepDays: 2, avgSteps: 10200, stepGoalHitDays: 1, loggedNutDays: 0 },
    topPR: { exerciseName: 'Deadlift', weightKg: 140, reps: 5, estimated1RM: 158 }
  });
  assert.ok(txt.includes('TRIBE Weekly Summary — Tarang'));
  assert.ok(txt.includes('Deadlift'));
});
