import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDailyCoachInsight } from '../src/utils/dailyCoach.js';

const now = new Date('2026-12-28T15:00:00');

test('prompts protein recovery fuel when user already trained today with protein remaining', () => {
  const insight = buildDailyCoachInsight({
    workoutLogs: [
      {
        date: '2026-12-28',
        exercises: [
          {
            exerciseId: 'bench_press',
            exerciseName: 'Barbell Bench Press',
            sets: Array.from({ length: 6 }, () => ({ weightKg: 80, reps: 8, completed: true }))
          }
        ]
      }
    ],
    nutritionToday: { meals: [{ calories: 600, protein: 35 }] },
    userProfile: { dailyProteinGoal: 140, dailyCalorieGoal: 2400 },
    now
  });
  assert.equal(insight.badge, 'Recovery Fuel');
  assert.equal(insight.actionTab, 'nutrition');
});

test('recommends fresh muscle groups when recent muscles are still recovering', () => {
  const insight = buildDailyCoachInsight({
    workoutLogs: [
      {
        date: '2026-12-27',
        exercises: [
          {
            exerciseId: 'bench_press',
            exerciseName: 'Barbell Bench Press',
            sets: Array.from({ length: 8 }, () => ({ weightKg: 80, reps: 8, completed: true }))
          }
        ]
      }
    ],
    userProfile: { dailyProteinGoal: 140, dailyCalorieGoal: 2400 },
    now
  });
  assert.equal(insight.badge, 'Ready to Train');
  assert.equal(insight.actionTab, 'workouts');
});

test('returns 100% rested message for fresh accounts', () => {
  const insight = buildDailyCoachInsight({ workoutLogs: [], now });
  assert.equal(insight.badge, 'Daily Coach');
  assert.match(insight.title, /100% rested/i);
});
