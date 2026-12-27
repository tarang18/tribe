import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDailyReport, buildPreciseDailyMetrics } from '../src/utils/dailyReportFormatter.js';
import { computeWatchReadiness } from '../src/utils/watchReadiness.js';
import { computeAdherenceStats, computeTrainingStreaks } from '../src/utils/analyticsMetrics.js';
import { handleApiRoute } from '../server/apiRouter.js';
import { createFreshProfileSnapshot } from '../src/data/defaultData.js';

test('buildDailyReport includes Merge / Health Connect watch telemetry, sleep stages, and workout count', () => {
  const dateKey = '2026-12-27';
  const snapshot = createFreshProfileSnapshot({ name: 'Tarang' });
  snapshot.todaySteps = {
    date: dateKey,
    steps: 9120,
    goal: 10000,
    distanceKm: 6.7,
    caloriesBurned: 365
  };
  snapshot.appleWatchData = {
    connected: true,
    date: dateKey,
    source: 'health-connect',
    deviceName: 'Apple Watch via Merge (Health Connect)',
    avgHeartRate: 74,
    latestHeartRate: 82,
    minHeartRate: 54,
    maxHeartRate: 146,
    restingHeartRate: 58,
    activeCalories: 410,
    exerciseMinutes: 42,
    sleepHours: 7.4,
    sleepStages: {
      deepMinutes: 88,
      remMinutes: 102,
      lightMinutes: 235,
      awakeMinutes: 19
    },
    workouts: [
      { id: 'hc1', title: 'Running', durationMinutes: 35, sourcePackage: 'watch.merge.app' }
    ]
  };

  const metrics = buildPreciseDailyMetrics(snapshot, dateKey);
  assert.equal(metrics.appleWatch.connected, true);
  assert.equal(metrics.appleWatch.latestHeartRate, 82);
  assert.equal(metrics.appleWatch.sleepStages.deepMinutes, 88);
  assert.equal(metrics.appleWatch.workoutsCount, 1);

  const report = buildDailyReport(snapshot, dateKey);
  assert.match(report.preciseText, /Latest 82 bpm/);
  assert.match(report.preciseText, /Deep 88m, REM 102m/);
  assert.match(report.preciseText, /Watch Workouts Synced: 1 session\(s\)/);
});

test('buildDailyReport marks Apple Watch unconnected for mismatched date', () => {
  const snapshot = createFreshProfileSnapshot({ name: 'Tarang' });
  snapshot.appleWatchData = {
    connected: true,
    date: '2026-12-20',
    source: 'health-connect',
    avgHeartRate: 70
  };
  const metrics = buildPreciseDailyMetrics(snapshot, '2026-12-27');
  assert.equal(metrics.appleWatch.connected, false);
});

test('apiRouter /api/integrations/apple-watch stores, fetches, and clears watch sync payload', async () => {
  const baseDb = createFreshProfileSnapshot({ name: 'Tarang' });
  const accId = 'acc_test_1';
  const gmail = 'tarang@example.com';
  const sessionToken = 'tok_test_watch';

  const accountsIndex = {
    accountsById: {
      [accId]: {
        id: accId,
        gmail,
        name: 'Tarang',
        sessionToken
      }
    },
    emailToId: { [gmail]: accId },
    phoneToId: {}
  };

  let savedDb = {
    ...baseDb,
    ownerAccountId: accId,
    ownerGmail: gmail
  };

  const loadScope = async (scope) => {
    if (scope === 'accounts_index') return accountsIndex;
    return savedDb;
  };
  const saveScope = async (data, scope) => {
    if (scope !== 'accounts_index') savedDb = data;
  };

  const headers = {
    'x-tribe-account': accId,
    'x-tribe-token': sessionToken
  };

  const postRes = await handleApiRoute({
    pathname: '/api/integrations/apple-watch',
    method: 'POST',
    headers,
    getBody: async () => ({
      deviceName: 'Apple Watch via Merge (Health Connect)',
      source: 'health-connect',
      date: '2026-12-27',
      steps: 8400,
      activeCalories: 390,
      avgHeartRate: 71,
      latestHeartRate: 79,
      sleepHours: 7.2
    }),
    loadDb: async () => savedDb,
    saveDb: async (d) => {
      savedDb = d;
    },
    loadScope,
    saveScope
  });

  assert.equal(postRes.status, 200);
  assert.equal(postRes.body.appleWatchData.connected, true);
  assert.equal(postRes.body.appleWatchData.latestHeartRate, 79);
  assert.equal(savedDb.todaySteps.steps, 8400);

  const getRes = await handleApiRoute({
    pathname: '/api/integrations/apple-watch',
    method: 'GET',
    headers,
    loadDb: async () => savedDb,
    saveDb: async (d) => {
      savedDb = d;
    },
    loadScope,
    saveScope
  });

  assert.equal(getRes.status, 200);
  assert.equal(getRes.body.steps, 8400);

  const delRes = await handleApiRoute({
    pathname: '/api/integrations/apple-watch',
    method: 'DELETE',
    headers,
    loadDb: async () => savedDb,
    saveDb: async (d) => {
      savedDb = d;
    },
    loadScope,
    saveScope
  });

  assert.equal(delRes.status, 200);
  assert.equal(delRes.body.appleWatchData.connected, false);
  assert.equal(delRes.body.appleWatchData.source, 'unconnected');
});

test('computeWatchReadiness returns Peak tier for strong sleep, low resting HR, and active movement', () => {
  const r = computeWatchReadiness(
    {
      connected: true,
      sleepHours: 8.0,
      sleepStages: { deepMinutes: 95, remMinutes: 105, lightMinutes: 260, awakeMinutes: 20 },
      restingHeartRate: 54,
      exerciseMinutes: 45,
      steps: 10500
    },
    { steps: 10500 },
    10000
  );
  assert.ok(r);
  assert.ok(r.score >= 85, `Expected Peak score >= 85, got ${r.score}`);
  assert.equal(r.tier, 'Peak');
  assert.equal(r.factors.length, 3);
});

test('computeWatchReadiness returns null when disconnected or empty', () => {
  assert.equal(computeWatchReadiness({ connected: false }), null);
  assert.equal(computeWatchReadiness({ connected: true }), null);
});

test('computeAdherenceStats and computeTrainingStreaks compute step goal hits accurately', () => {
  const stats = computeAdherenceStats({
    stepLogs: [
      { date: '2026-12-25', steps: 11000 },
      { date: '2026-12-26', steps: 6000 }
    ],
    todaySteps: { date: '2026-12-27', steps: 10500 },
    dailyStepGoal: 10000
  });
  assert.equal(stats.loggedStepDays, 3);
  assert.equal(stats.stepGoalHitDays, 2);
  assert.equal(stats.avgSteps, 9167);

  const streaks = computeTrainingStreaks(
    [{ date: '2026-12-26' }, { date: '2026-12-27' }],
    [{ date: '2026-12-25' }],
    new Date('2026-12-27T12:00:00')
  );
  assert.equal(streaks.currentStreak, 3);
  assert.equal(streaks.bestStreak, 3);
});
