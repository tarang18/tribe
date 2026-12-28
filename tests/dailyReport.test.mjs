import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailyReport,
  buildDailyReportHtml,
  getIstDateKey
} from '../src/utils/dailyReportFormatter.js';
import { handleApiRoute } from '../server/apiRouter.js';
import { createFreshProfileSnapshot } from '../src/data/defaultData.js';

test('getIstDateKey shifts UTC timestamps across midnight accurately into IST', () => {
  // 2026-12-27T19:00:00Z is 2026-12-28 00:30:00 IST
  assert.equal(getIstDateKey(new Date('2026-12-27T19:00:00Z')), '2026-12-28');
  // 2026-12-27T18:00:00Z is 2026-12-27 23:30:00 IST
  assert.equal(getIstDateKey(new Date('2026-12-27T18:00:00Z')), '2026-12-27');
});

test('buildDailyReportHtml renders logged meals and custom carbsGoal instead of empty/300g defaults', () => {
  const dateKey = '2026-12-28';
  const snapshot = createFreshProfileSnapshot({ name: 'Tarang' });
  snapshot.userProfile.dailyCarbsGoal = 225;
  snapshot.nutritionToday = {
    date: dateKey,
    waterGlasses: 6,
    meals: [
      { id: 'm1', name: 'Paneer Bowl', category: 'Lunch', calories: 540, protein: 34, carbs: 42, fat: 24 },
      { id: 'm2', name: 'Whey Shake', category: 'Snack', calories: 160, protein: 28, carbs: 6, fat: 2 }
    ]
  };

  const report = buildDailyReport(snapshot, dateKey);
  const html = buildDailyReportHtml(report);

  assert.match(html, /Meals Logged \(2\)/);
  assert.match(html, /Paneer Bowl/);
  assert.match(html, /Whey Shake/);
  assert.match(html, /48\/225g/);
  assert.doesNotMatch(html, /No meals logged for this date/);
});

test('GET /api/steps returns 0 defaults (not fabricated 8420 steps) for a fresh account', async () => {
  const accId = 'acc_fresh';
  const gmail = 'fresh@example.com';
  const token = 'tok_fresh';
  const accountsIndex = {
    accountsById: { [accId]: { id: accId, gmail, name: 'Fresh', sessionToken: token } },
    emailToId: { [gmail]: accId },
    phoneToId: {}
  };
  const freshDb = createFreshProfileSnapshot({ name: 'Fresh' });
  delete freshDb.todaySteps;

  const res = await handleApiRoute({
    pathname: '/api/steps',
    method: 'GET',
    headers: { 'x-tribe-account': accId, 'x-tribe-token': token },
    loadDb: async () => freshDb,
    saveDb: async () => {},
    loadScope: async (scope) => (scope === 'accounts_index' ? accountsIndex : freshDb),
    saveScope: async () => {}
  });

  assert.equal(res.status, 200);
  assert.equal(res.body.today.steps, 0);
  assert.equal(res.body.today.distanceKm, 0);
  assert.equal(res.body.today.caloriesBurned, 0);
});
