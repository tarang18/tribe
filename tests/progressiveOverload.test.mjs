import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWarmupRampSets,
  computeExerciseStrengthHistory,
  getExerciseProgressionSuggestion,
  getLoggedExercisesSummary
} from '../src/utils/progressiveOverload.js';

test('buildWarmupRampSets creates ascending plate-rounded warm-up sets below target weight', () => {
  const ramp = buildWarmupRampSets(100, { isMetric: true });
  assert.equal(ramp.length, 3);
  assert.ok(ramp[0].weight < ramp[1].weight && ramp[1].weight < ramp[2].weight && ramp[2].weight < 100);
  assert.ok(ramp.every((s) => s.type === 'warmup'));
});

test('getExerciseProgressionSuggestion bumps weight after 8-10+ reps and ignores warm-up sets', () => {
  const logs = [
    {
      date: '2026-12-24',
      exercises: [
        {
          exerciseId: 'bench_press',
          exerciseName: 'Barbell Bench Press',
          sets: [
            { weightKg: 40, reps: 12, type: 'warmup', completed: true },
            { weightKg: 80, reps: 10, type: 'normal', completed: true }
          ]
        }
      ]
    }
  ];
  const s = getExerciseProgressionSuggestion(
    { exerciseId: 'bench_press', exerciseName: 'Barbell Bench Press' },
    logs,
    { isMetric: true }
  );
  assert.equal(s.hasHistory, true);
  assert.equal(s.targetWeight, 82.5);
  assert.equal(s.targetReps, 8);
  assert.ok(s.warmupRamp.length > 0);
});

test('getExerciseProgressionSuggestion pushes +1 rep when under 8 reps', () => {
  const logs = [
    {
      date: '2026-12-26',
      exercises: [
        {
          exerciseId: 'deadlift',
          exerciseName: 'Conventional Deadlift',
          sets: [{ weightKg: 140, reps: 5, type: 'normal', completed: true }]
        }
      ]
    }
  ];
  const s = getExerciseProgressionSuggestion(
    { exerciseId: 'deadlift', exerciseName: 'Conventional Deadlift' },
    logs,
    { isMetric: true }
  );
  assert.equal(s.targetWeight, 140);
  assert.equal(s.targetReps, 6);
});

test('strength history and summary rank exercises and compute chronological 1RM progression', () => {
  const logs = [
    {
      date: '2026-12-20',
      routineName: 'Push A',
      exercises: [
        { exerciseId: 'bench_press', exerciseName: 'Barbell Bench Press', sets: [{ weightKg: 70, reps: 8, completed: true }] }
      ]
    },
    {
      date: '2026-12-27',
      routineName: 'Push B',
      exercises: [
        { exerciseId: 'bench_press', exerciseName: 'Barbell Bench Press', sets: [{ weightKg: 75, reps: 8, completed: true }] }
      ]
    }
  ];
  const summary = getLoggedExercisesSummary(logs);
  assert.equal(summary[0].exerciseId, 'bench_press');
  assert.equal(summary[0].sessions, 2);

  const hist = computeExerciseStrengthHistory(logs, 'bench_press');
  assert.equal(hist.length, 2);
  assert.ok(hist[1].est1RMKg > hist[0].est1RMKg);
});
