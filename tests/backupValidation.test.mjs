import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTribeBackup } from '../src/utils/helpers.js';

test('validateTribeBackup validates real TRIBE backups, strips invalid fields, and rejects bad JSON shapes', () => {
  assert.equal(validateTribeBackup(null).valid, false);
  assert.equal(validateTribeBackup([]).valid, false);
  assert.equal(validateTribeBackup({ unrelated: 123 }).valid, false);

  const ok = validateTribeBackup({
    userProfile: { name: 'Tarang' },
    workoutLogs: [{ id: 'w1' }, { id: 'w2' }],
    weightLogs: [{ id: 'wt1' }],
    measurements: 'corrupt-string',
    photos: [{ id: 'p1' }],
    favoriteMeals: [{ id: 'fav1', name: 'Whey Shake', calories: 130, protein: 25 }],
    musicStats: {
      version: 1,
      months: { '2026-12': { totalMs: 120000, totalPlays: 2, songs: {}, artists: {}, days: {}, hours: {} } },
      lastSeen: null
    },
    evilKey: 'ignored'
  });

  assert.equal(ok.valid, true);
  assert.equal(ok.summary.workouts, 2);
  assert.equal(ok.summary.weights, 1);
  assert.equal(ok.summary.photos, 1);
  assert.equal(ok.summary.favoriteMeals, 1);
  assert.equal(ok.summary.musicMonths, 1);
  assert.equal(ok.data.favoriteMeals[0].name, 'Whey Shake');
  assert.equal(ok.data.musicStats.months['2026-12'].totalPlays, 2);
  assert.equal(ok.data.measurements, undefined);
  assert.equal(ok.data.evilKey, undefined);
});
