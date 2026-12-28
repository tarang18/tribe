import test from 'node:test';
import assert from 'node:assert/strict';
import { computeMuscleRecovery } from '../src/utils/muscleRecovery.js';

const now = new Date('2026-12-28T16:00:00');

test('all muscles are 100% ready when there are no recent workouts', () => {
  const res = computeMuscleRecovery([], now);
  assert.equal(res.totalRecentSessions, 0);
  assert.equal(res.readyNow.length, 8);
  assert.equal(res.recoveringNow.length, 0);
  assert.equal(res.zones.chest.freshnessPct, 100);
});

test('marks chest recovering after heavy chest session today and arms partially fatigued', () => {
  const workouts = [
    {
      date: '2026-12-28',
      exercises: [
        {
          exerciseId: 'bench_press',
          exerciseName: 'Barbell Bench Press',
          sets: Array.from({ length: 8 }, () => ({ weightKg: 80, reps: 8, completed: true }))
        }
      ]
    }
  ];
  const res = computeMuscleRecovery(workouts, now);
  assert.equal(res.totalRecentSessions, 1);
  assert.equal(res.zones.chest.status, 'recovering');
  assert.ok(res.zones.chest.freshnessPct < 45);
  assert.ok(res.zones.arms.freshnessPct < 100);
  assert.equal(res.zones.calves.status, 'fresh');
});

test('ignores workouts older than 7 days and resolves custom exercise names', () => {
  const workouts = [
    {
      date: '2026-12-10',
      exercises: [
        {
          exerciseName: 'Barbell Bench Press',
          sets: [{ weightKg: 90, reps: 5, completed: true }]
        }
      ]
    },
    {
      date: '2026-12-27',
      exercises: [
        {
          exerciseName: 'Seated Calf Raise',
          sets: Array.from({ length: 5 }, () => ({ weightKg: 40, reps: 15, completed: true }))
        }
      ]
    }
  ];
  const res = computeMuscleRecovery(workouts, now);
  assert.equal(res.totalRecentSessions, 1);
  assert.equal(res.zones.chest.freshnessPct, 100);
  assert.ok(res.zones.calves.freshnessPct < 100);
});
