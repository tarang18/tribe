import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createEmptyMusicStats,
  recordListeningTick,
  getMonthWrappedSummary,
  shouldShowMonthlyWrappedBanner,
  formatMonthlyWrappedShareText,
  formatListenDuration,
  clearMonthStats,
  getMusicStatsSyncKey,
  mergeMusicStats,
  mergeRecentPlaysIntoMusicStats,
  importSpotifyExtendedHistoryJson,
  buildWrappedDisplayData
} from '../src/utils/musicStats.js';
import { fetchCompleteSpotifyData, handleSpotifyOAuthRoutes } from '../server/spotifyRouter.js';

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

test('mergeRecentPlaysIntoMusicStats deduplicates Spotify recently-played items into exact calendar months', () => {
  const recentTracks = [
    { id: 't1', title: 'Track A', artist: 'Artist One', durationMs: 180_000, playedAt: '2026-12-20T14:30:00.000Z' },
    { id: 't2', title: 'Track B', artist: 'Artist Two', durationMs: 210_000, playedAt: '2026-11-29T10:00:00.000Z' }
  ];
  const first = mergeRecentPlaysIntoMusicStats(createEmptyMusicStats(), recentTracks);
  assert.equal(first.changed, true);
  assert.equal(first.addedCount, 2);
  assert.equal(first.stats.months['2026-12'].totalPlays, 1);
  assert.equal(first.stats.months['2026-12'].totalMs, 180_000);
  assert.equal(first.stats.months['2026-11'].totalPlays, 1);

  // Calling again with identical items adds 0 (strict deduplication)
  const second = mergeRecentPlaysIntoMusicStats(first.stats, recentTracks);
  assert.equal(second.changed, false);
  assert.equal(second.addedCount, 0);
  assert.equal(second.stats.months['2026-12'].totalPlays, 1);
});

test('importSpotifyExtendedHistoryJson imports >=30s plays across both Spotify export formats and skips short skips', () => {
  const records = [
    {
      ts: '2026-12-05T18:10:00Z',
      ms_played: 240_000,
      master_metadata_track_name: 'Power Song',
      master_metadata_album_artist_name: 'Hero Band',
      spotify_track_uri: 'spotify:track:abc123'
    },
    {
      ts: '2026-12-05T18:14:00Z',
      ms_played: 8_000,
      master_metadata_track_name: 'Skipped Track',
      master_metadata_album_artist_name: 'Skip Artist'
    },
    {
      endTime: '2026-11-15 09:20',
      msPlayed: 195_000,
      trackName: 'Classic Run',
      artistName: 'Pace Setter'
    }
  ];
  const res = importSpotifyExtendedHistoryJson(createEmptyMusicStats(), records);
  assert.equal(res.changed, true);
  assert.equal(res.importedPlays, 2);
  assert.deepEqual(res.monthsTouched, ['2026-11', '2026-12']);
  assert.equal(res.stats.months['2026-12'].totalMs, 240_000);
  assert.equal(res.stats.months['2026-12'].hasFullImport, true);
  assert.equal(res.stats.months['2026-11'].totalPlays, 1);

  // Re-importing the exact same file skips duplicates
  const dup = importSpotifyExtendedHistoryJson(res.stats, records);
  assert.equal(dup.changed, false);
  assert.equal(dup.importedPlays, 0);
});

test('fetchCompleteSpotifyData requests limit=50 recent plays plus short_term top tracks and top artists', async () => {
  const calledUrls = [];
  const mockFetch = async (url) => {
    calledUrls.push(String(url));
    const u = String(url);
    if (u.includes('/me/top/artists')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          items: [{ id: 'ar1', name: 'Eminem', genres: ['hip hop', 'rap'], images: [{ url: 'https://img/em.jpg' }], popularity: 90 }]
        })
      };
    }
    if (u.includes('/me/top/tracks')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          items: [{ id: 'tr1', name: 'Lose Yourself', artists: [{ name: 'Eminem' }], duration_ms: 326000, album: { images: [{ url: 'https://img/ly.jpg' }] } }]
        })
      };
    }
    if (u.includes('/recently-played')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ items: [] })
      };
    }
    if (u.includes('/v1/me/player?')) return { ok: false, status: 204, json: async () => ({}) };
    if (u.includes('/currently-playing')) return { ok: false, status: 204, json: async () => ({}) };
    if (u.includes('/devices')) return { ok: true, status: 200, json: async () => ({ devices: [] }) };
    if (u.includes('/playlists')) return { ok: true, status: 200, json: async () => ({ items: [] }) };
    return { ok: true, status: 200, json: async () => ({ id: 'u1', display_name: 'Tarang' }) };
  };
  const data = await fetchCompleteSpotifyData('tok', { fetchFn: mockFetch });
  assert.ok(calledUrls.some((u) => u.includes('recently-played?limit=50')));
  assert.ok(calledUrls.some((u) => u.includes('/me/top/tracks?limit=20&time_range=short_term')));
  assert.ok(calledUrls.some((u) => u.includes('/me/top/artists?limit=20&time_range=short_term')));
  assert.equal(data.monthlyWindow, 'short_term');
  assert.equal(data.topArtists[0].name, 'Eminem');
  assert.equal(data.topArtists[0].genres[0], 'hip hop');
  assert.equal(data.topTracks[0].title, 'Lose Yourself');
});

test('mergeRecentPlaysIntoMusicStats avoids double-counting live-tracked plays and formats sub-minute durations', () => {
  assert.equal(formatListenDuration(0), '0 min');
  assert.equal(formatListenDuration(25_000), '<1 min');
  assert.equal(formatListenDuration(125_000), '2 min');

  const liveAt = Date.parse('2026-12-28T10:00:00.000Z');
  let stats = recordListeningTick(
    createEmptyMusicStats(),
    { id: 'dup1', title: 'Numb', artist: 'Linkin Park', isPlaying: true, progressMs: 1000 },
    liveAt
  ).stats;
  stats = recordListeningTick(
    stats,
    { id: 'dup1', title: 'Numb', artist: 'Linkin Park', isPlaying: true, progressMs: 41000 },
    liveAt + 40_000
  ).stats;
  assert.equal(stats.months['2026-12'].totalPlays, 1);
  assert.equal(stats.months['2026-12'].totalMs, 40_000);

  // Same track returned in Spotify recently-played 3 minutes later should NOT add a second play
  const merged = mergeRecentPlaysIntoMusicStats(stats, [
    { id: 'dup1', title: 'Numb', artist: 'Linkin Park', durationMs: 185_000, playedAt: '2026-12-28T10:03:00.000Z' }
  ]);
  assert.equal(merged.stats.months['2026-12'].totalPlays, 1);
  assert.equal(merged.stats.months['2026-12'].totalMs, 185_000);
});

test('buildWrappedDisplayData keeps Spotify top charts visible even with zero tracked plays and share text includes them', () => {
  const emptySummary = getMonthWrappedSummary(createEmptyMusicStats(), '2026-12');
  const display = buildWrappedDisplayData(
    emptySummary,
    {
      topTracks: [{ id: 't1', title: 'Starboy', artist: 'The Weeknd', durationMs: 230_000 }],
      topArtists: [{ id: 'a1', name: 'The Weeknd', genres: ['pop'] }]
    },
    { isCurrentMonth: true, rankSource: 'tracked' }
  );
  assert.equal(display.hasAnyContent, true);
  assert.equal(display.useSpotifyRanking, true);
  assert.equal(display.displayedTopSongs[0].title, 'Starboy');
  assert.equal(display.topGenre, 'pop');
  const share = formatMonthlyWrappedShareText(emptySummary, 'Tarang', display);
  assert.match(share, /Starboy/);
  assert.match(share, /The Weeknd/);
});

test('importSpotifyExtendedHistoryJson accepts timestamps with seconds', () => {
  const res = importSpotifyExtendedHistoryJson(createEmptyMusicStats(), [
    { endTime: '2026-12-10 14:25:30', msPlayed: 180_000, trackName: 'Run It', artistName: 'DJ Pace' }
  ]);
  assert.equal(res.importedPlays, 1);
  assert.equal(res.stats.months['2026-12'].totalPlays, 1);
});

test('/api/integrations/spotify/monthly surfaces 403 scopeReconnectRequired cleanly and syncs active profile', async () => {
  const scopes = new Map();
  const acctId = 'u_test';
  const { encryptSecretJson } = await import('../server/cryptoVault.js');
  scopes.set(`spotify_secret_${acctId}`, encryptSecretJson({ accessToken: 'tok', refreshToken: '', expiresAt: Date.now() + 60_000 }));
  scopes.set(`acct_${acctId}`, {
    activeProfileId: 'p1',
    profiles: [{ id: 'p1', data: { spotifyState: {}, musicStats: createEmptyMusicStats() } }],
    spotifyState: {},
    musicStats: createEmptyMusicStats()
  });

  const res = await handleSpotifyOAuthRoutes({
    pathname: '/api/integrations/spotify/monthly',
    method: 'GET',
    loadScope: async (k) => scopes.get(k) || null,
    saveScope: async (v, k) => { scopes.set(k, v); },
    resolveAccountSession: async () => ({
      authenticated: true,
      account: { id: acctId, name: 'Tarang' },
      scopeKey: `acct_${acctId}`
    }),
    fetchFn: async (url) => {
      if (String(url).includes('/top/')) return { ok: false, status: 403, json: async () => ({}) };
      return { ok: true, status: 200, json: async () => ({ items: [] }) };
    }
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.scopeReconnectRequired, true);
  assert.ok(res.body.warnings.length > 0);
  assert.ok(scopes.get(`acct_${acctId}`).profiles[0].data.spotifyState.monthlySyncedAt);
});
