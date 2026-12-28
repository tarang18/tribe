import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyMusicStats,
  recordListeningTick,
  getMonthWrappedSummary,
  shouldShowMonthlyWrappedBanner,
  formatMonthlyWrappedShareText,
  clearMonthStats,
  getMusicStatsSyncKey,
  mergeMusicStats
} from '../src/utils/musicStats.js';

test('recordListeningTick counts new songs once and tracks real elapsed minutes accurately without double-counting', () => {
  let stats = createEmptyMusicStats();
  const baseMs = new Date(2026, 11, 28, 18, 0, 0).getTime(); // Dec 28, 2026 6 PM local

  // Song starts
  let res = recordListeningTick(stats, { id: 's1', title: 'Eye of the Tiger', artist: 'Survivor', isPlaying: true, progressMs: 2000 }, baseMs);
  stats = res.stats;
  assert.equal(stats.months['2026-12'].totalPlays, 1);
  assert.equal(stats.months['2026-12'].totalMs, 0);

  // 10s later, still playing same song -> adds 10s, does NOT increment play count
  res = recordListeningTick(stats, { id: 's1', title: 'Eye of the Tiger', artist: 'Survivor', isPlaying: true, progressMs: 12000 }, baseMs + 10_000);
  stats = res.stats;
  assert.equal(stats.months['2026-12'].totalPlays, 1);
  assert.equal(stats.months['2026-12'].totalMs, 10_000);

  // 5 hours later while phone slept -> capped safely to 60s max!
  res = recordListeningTick(stats, { id: 's1', title: 'Eye of the Tiger', artist: 'Survivor', isPlaying: true, progressMs: 40000 }, baseMs + 5 * 3600_000);
  stats = res.stats;
  assert.equal(stats.months['2026-12'].totalMs, 70_000);

  // Replay (progress jumped back from 40s to 2s) -> counts +1 replay
  res = recordListeningTick(stats, { id: 's1', title: 'Eye of the Tiger', artist: 'Survivor', isPlaying: true, progressMs: 2000 }, baseMs + 5 * 3600_000 + 5_000);
  stats = res.stats;
  assert.equal(stats.months['2026-12'].totalPlays, 2);

  // Paused -> does not add plays or time
  res = recordListeningTick(stats, { id: 's1', title: 'Eye of the Tiger', artist: 'Survivor', isPlaying: false, progressMs: 8000 }, baseMs + 5 * 3600_000 + 30_000);
  stats = res.stats;
  assert.equal(stats.months['2026-12'].totalPlays, 2);

  // Different song starts -> counts play #3
  res = recordListeningTick(stats, { id: 's2', title: 'Till I Collapse', artist: 'Eminem', isPlaying: true, progressMs: 1000 }, baseMs + 5 * 3600_000 + 40_000);
  stats = res.stats;
  assert.equal(stats.months['2026-12'].totalPlays, 3);

  const summary = getMonthWrappedSummary(stats, '2026-12');
  assert.equal(summary.hasData, true);
  assert.equal(summary.totalPlays, 3);
  assert.equal(summary.uniqueSongs, 2);
  assert.equal(summary.uniqueArtists, 2);
  assert.equal(summary.topSongs[0].title, 'Eye of the Tiger');
  // 60s capped tick happened at 23:00 (night) vs 10s at 18:00 (evening), so night leads
  assert.equal(summary.peakTime.id, 'night');

  const share = formatMonthlyWrappedShareText(summary, 'Tarang');
  assert.match(share, /December 2026 Music Wrapped/);
  assert.match(share, /Eye of the Tiger/);
});

test('shouldShowMonthlyWrappedBanner triggers during first 7 days of a new month when previous month has plays', () => {
  let stats = createEmptyMusicStats();
  const novMs = new Date(2026, 10, 20, 19, 0, 0).getTime(); // Nov 20, 2026
  stats = recordListeningTick(stats, { id: 'n1', title: 'Believer', artist: 'Imagine Dragons', isPlaying: true, progressMs: 5000 }, novMs).stats;
  stats = recordListeningTick(stats, { id: 'n1', title: 'Believer', artist: 'Imagine Dragons', isPlaying: true, progressMs: 65000 }, novMs + 60_000).stats;

  // Dec 2 -> should show November Wrapped
  const banner = shouldShowMonthlyWrappedBanner(stats, new Date(2026, 11, 2), '');
  assert.equal(banner?.monthKey, '2026-11');
  assert.equal(banner?.monthLabel, 'November 2026');

  // Dismissed -> null
  assert.equal(shouldShowMonthlyWrappedBanner(stats, new Date(2026, 11, 2), '2026-11'), null);

  // Dec 15 -> past first week -> null
  assert.equal(shouldShowMonthlyWrappedBanner(stats, new Date(2026, 11, 15), ''), null);

  // Clear month removes data cleanly
  const cleared = clearMonthStats(stats, '2026-11');
  assert.equal(getMonthWrappedSummary(cleared, '2026-11').hasData, false);
});

test('getMusicStatsSyncKey ignores lastSeen ticks and mergeMusicStats keeps higher listening progress per month', () => {
  const local = {
    version: 1,
    months: {
      '2026-12': { totalMs: 120_000, totalPlays: 3, songs: {}, artists: {}, days: {}, hours: {} },
      '2026-11': { totalMs: 60_000, totalPlays: 1, songs: {}, artists: {}, days: {}, hours: {} }
    },
    lastSeen: { songKey: 'id:a', progressMs: 1000, timestamp: 100 }
  };
  const sameBucketDiffAnchor = {
    ...local,
    months: {
      ...local.months,
      '2026-12': { ...local.months['2026-12'], totalMs: 135_000 }
    },
    lastSeen: { songKey: 'id:a', progressMs: 16000, timestamp: 15_100 }
  };
  assert.equal(getMusicStatsSyncKey(local), getMusicStatsSyncKey(sameBucketDiffAnchor));

  const remote = {
    version: 1,
    months: {
      '2026-12': { totalMs: 240_000, totalPlays: 5, songs: {}, artists: {}, days: {}, hours: {} },
      '2026-10': { totalMs: 180_000, totalPlays: 4, songs: {}, artists: {}, days: {}, hours: {} }
    },
    lastSeen: null
  };
  const merged = mergeMusicStats(local, remote);
  assert.equal(merged.months['2026-12'].totalPlays, 5);
  assert.equal(merged.months['2026-11'].totalPlays, 1);
  assert.equal(merged.months['2026-10'].totalPlays, 4);
  assert.equal(merged.lastSeen.timestamp, 100);
});
