import test from 'node:test';
import assert from 'node:assert/strict';
import { handleApiRoute } from '../server/apiRouter.js';

function createMemoryStore() {
  const scopes = new Map();
  let failNextSave = false;
  return {
    setFailNextSave(v) {
      failNextSave = v;
    },
    async loadScope(scope = 'default') {
      const val = scopes.get(scope);
      return val ? JSON.parse(JSON.stringify(val)) : null;
    },
    async saveScope(data, scope = 'default') {
      if (failNextSave) {
        failNextSave = false;
        return false;
      }
      if (data === null) {
        scopes.delete(scope);
      } else {
        scopes.set(scope, JSON.parse(JSON.stringify(data)));
      }
      return true;
    },
    async loadDb(scope = 'default') {
      return (await this.loadScope(scope)) || {};
    },
    async saveDb(data, scope = 'default') {
      return this.saveScope(data, scope);
    }
  };
}

test('full account lifecycle persists musicStats, favoriteMeals, workout notes, and fails honestly on storage write error', async () => {
  const store = createMemoryStore();
  const call = (pathname, method, { body = {}, headers = {} } = {}) =>
    handleApiRoute({
      pathname,
      method,
      headers,
      getBody: async () => body,
      loadDb: (s) => store.loadDb(s),
      saveDb: (d, s) => store.saveDb(d, s),
      loadScope: (s) => store.loadScope(s),
      saveScope: (d, s) => store.saveScope(d, s)
    });

  // 1. Register account
  const reg = await call('/api/auth/login', 'POST', {
    body: { gmail: 'persist@tribe-test.local', passcode: 'Pass9988!', name: 'Tester', mode: 'register' }
  });
  assert.equal(reg.status, 201);
  const authHeaders = {
    'X-Tribe-Account': reg.body.account.id,
    'X-Tribe-Token': reg.body.token
  };

  // 2. Sync full snapshot including musicStats, favoriteMeals, workout notes, thighLeftCm
  const syncRes = await call('/api/sync', 'POST', {
    headers: authHeaders,
    body: {
      userProfile: { ...reg.body.database.userProfile, name: 'Tarang Personal' },
      workoutLogs: [{ id: 'wo_1', date: '2026-12-28', routineName: 'Pull Day', durationMinutes: 50, totalVolumeKg: 3500, notes: 'PR grip', exercises: [] }],
      favoriteMeals: [{ id: 'fav_1', name: 'Paneer Bowl', calories: 380, protein: 24, carbs: 14, fat: 25 }],
      musicStats: { version: 1, months: { '2026-12': { totalMs: 180000, totalPlays: 3, songs: {}, artists: {}, days: {}, hours: {} } }, lastSeen: null },
      measurements: [{ id: 'ms_1', date: '2026-12-28', thighLeftCm: 57 }]
    }
  });
  assert.equal(syncRes.status, 200);
  assert.equal(syncRes.body.success, true);

  // 3. Direct POST /api/workouts preserves notes
  const woRes = await call('/api/workouts', 'POST', {
    headers: authHeaders,
    body: { date: '2026-12-28', routineName: 'Core Finisher', durationMinutes: 15, totalVolumeKg: 400, notes: 'Unbroken plank' }
  });
  assert.equal(woRes.status, 201);
  assert.equal(woRes.body.notes, 'Unbroken plank');

  // 4. Re-login on a second simulated device reads everything back intact
  const relogin = await call('/api/auth/login', 'POST', {
    body: { gmail: 'persist@tribe-test.local', passcode: 'Pass9988!', mode: 'login' }
  });
  assert.equal(relogin.status, 200);
  assert.equal(relogin.body.database.userProfile.name, 'Tarang Personal');
  assert.equal(relogin.body.database.favoriteMeals[0].name, 'Paneer Bowl');
  assert.equal(relogin.body.database.musicStats.months['2026-12'].totalPlays, 3);
  assert.equal(relogin.body.database.measurements[0].thighLeftCm, 57);
  assert.equal(relogin.body.database.workoutLogs.length, 2);
  assert.equal(relogin.body.database.workoutLogs[0].notes, 'Unbroken plank');
  assert.equal(relogin.body.database.workoutLogs[1].notes, 'PR grip');

  // 5. Storage write failure returns 503 instead of claiming success
  store.setFailNextSave(true);
  const failSync = await call('/api/sync', 'POST', {
    headers: authHeaders,
    body: { favoriteMeals: [] }
  });
  assert.equal(failSync.status, 503);

  // 6. Delete account removes data completely
  const delRes = await call('/api/auth/account', 'DELETE', { headers: authHeaders });
  assert.equal(delRes.status, 200);
  const goneRes = await call('/api/auth/login', 'POST', {
    body: { gmail: 'persist@tribe-test.local', passcode: 'Pass9988!', mode: 'login' }
  });
  assert.equal(goneRes.status, 404);
});
