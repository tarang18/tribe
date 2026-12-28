import test from 'node:test';
import assert from 'node:assert/strict';
import { formatWorkoutShareText } from '../src/utils/analyticsMetrics.js';
import { safeSetItem } from '../src/utils/helpers.js';

test('formatWorkoutShareText formats routine, volume, top set 1RM, and session notes (metric & imperial)', () => {
  const workout = {
    routineName: 'Push Day A',
    date: '2026-12-28',
    durationMinutes: 52,
    totalVolumeKg: 4820,
    notes: 'Strong pause reps on bench; add +2.5kg next week.',
    exercises: [
      {
        exerciseName: 'Barbell Bench Press',
        sets: [
          { weightKg: 80, reps: 8, completed: true },
          { weightKg: 90, reps: 5, completed: true },
          { weightKg: 90, reps: 5, completed: false }
        ]
      }
    ]
  };

  const metricText = formatWorkoutShareText(workout, { isMetric: true });
  assert.match(metricText, /TRIBE Workout — Push Day A \(2026-12-28\)/);
  assert.match(metricText, /52 min · 4,820 kg volume · 2 sets/);
  assert.match(metricText, /Barbell Bench Press: 2 sets · Top 90 kg × 5 \(1RM ~102 kg\)/);
  assert.match(metricText, /Note: Strong pause reps on bench; add \+2\.5kg next week\./);

  const imperialText = formatWorkoutShareText(workout, { isMetric: false });
  assert.match(imperialText, /lbs volume/);
  assert.match(imperialText, /1RM ~\d+ lbs/);
});

test('safeSetItem catches QuotaExceededError without throwing and triggers callback', () => {
  const prevWindow = globalThis.window;
  let notified = 0;
  try {
    globalThis.window = {
      localStorage: {
        setItem() {
          const err = new Error('Storage quota exceeded');
          err.name = 'QuotaExceededError';
          throw err;
        }
      }
    };
    const res = safeSetItem('gymtrack_photos', 'huge', {
      onQuotaExceeded: () => {
        notified += 1;
      }
    });
    assert.equal(res.ok, false);
    assert.equal(res.quotaExceeded, true);
    assert.equal(notified, 1);
  } finally {
    globalThis.window = prevWindow;
  }
});
