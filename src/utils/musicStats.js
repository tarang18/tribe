import { safeGetItem, safeSetItem } from './helpers.js';

export const MUSIC_STATS_STORAGE_KEY = 'tribe_music_stats_v1';
export const WRAPPED_DISMISSED_KEY = 'tribe_wrapped_dismissed_month';
export const MUSIC_STATS_EVENT = 'tribe-music-stats-updated';

const MAX_TICK_MS = 60_000;
const REPLAY_BACKJUMP_MS = 15_000;
const REPLAY_MIN_PREV_MS = 25_000;

export function getMonthKey(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getPreviousMonthKey(monthKey = getMonthKey()) {
  const [y, m] = String(monthKey).split('-').map(Number);
  if (!y || !m) return getMonthKey();
  const d = new Date(y, m - 2, 1);
  return getMonthKey(d);
}

export function getLocalDayKey(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatMonthLabel(monthKey) {
  const [y, m] = String(monthKey || '').split('-').map(Number);
  if (!y || !m) return String(monthKey || '');
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });
}

export function formatMonthShort(monthKey) {
  const [y, m] = String(monthKey || '').split('-').map(Number);
  if (!y || !m) return String(monthKey || '');
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric'
  });
}

export function formatListenDuration(totalMs = 0) {
  const totalMin = Math.floor(Math.max(0, Number(totalMs) || 0) / 60_000);
  if (totalMin < 60) return `${totalMin} min`;
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

export function createEmptyMusicStats() {
  return {
    version: 1,
    months: {},
    lastSeen: null
  };
}

export function loadMusicStats() {
  try {
    const raw = safeGetItem(MUSIC_STATS_STORAGE_KEY, '');
    if (!raw) return createEmptyMusicStats();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.months !== 'object') {
      return createEmptyMusicStats();
    }
    return {
      version: 1,
      months: parsed.months || {},
      lastSeen: parsed.lastSeen && typeof parsed.lastSeen === 'object' ? parsed.lastSeen : null
    };
  } catch {
    return createEmptyMusicStats();
  }
}

export function saveMusicStats(stats) {
  const result = safeSetItem(MUSIC_STATS_STORAGE_KEY, JSON.stringify(stats));
  if (typeof window !== 'undefined') {
    try {
      window.dispatchEvent(new CustomEvent(MUSIC_STATS_EVENT, { detail: stats }));
    } catch {
      // Ignore event errors in restricted environments
    }
  }
  return result;
}

function normKey(str = '') {
  return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export function getTrackSongKey(track) {
  if (!track || !track.title) return '';
  if (track.id && String(track.id).trim()) return `id:${String(track.id).trim()}`;
  return `t:${normKey(track.title)}::${normKey(track.artist || 'unknown')}`;
}

function ensureMonthBucket(months, monthKey) {
  if (!months[monthKey]) {
    months[monthKey] = {
      totalMs: 0,
      totalPlays: 0,
      songs: {},
      artists: {},
      days: {},
      hours: {}
    };
  }
  const b = months[monthKey];
  if (!b.songs) b.songs = {};
  if (!b.artists) b.artists = {};
  if (!b.days) b.days = {};
  if (!b.hours) b.hours = {};
  return b;
}

/**
 * Pure listening tracker — safe to call on every poll or timer tick while playing.
 * Prevents double-counting and caps single-tick elapsed time to 60s so sleeping apps
 * never fabricate hours of fake listening.
 */
export function recordListeningTick(prevStats, track, nowMs = Date.now()) {
  const base = prevStats && typeof prevStats === 'object'
    ? {
        version: 1,
        months: { ...(prevStats.months || {}) },
        lastSeen: prevStats.lastSeen ? { ...prevStats.lastSeen } : null
      }
    : createEmptyMusicStats();

  if (!track || !track.title || !track.isPlaying) {
    // Pause resets timing anchor without discarding last song key
    if (base.lastSeen && base.lastSeen.timestamp) {
      return {
        stats: { ...base, lastSeen: { ...base.lastSeen, timestamp: 0 } },
        changed: true
      };
    }
    return { stats: base, changed: false };
  }

  const songKey = getTrackSongKey(track);
  if (!songKey) return { stats: base, changed: false };

  const artistName = String(track.artist || 'Unknown Artist').trim() || 'Unknown Artist';
  const artistKey = normKey(artistName) || 'unknown artist';
  const nowDate = new Date(nowMs);
  const monthKey = getMonthKey(nowDate);
  const dayKey = getLocalDayKey(nowDate);
  const hourKey = String(nowDate.getHours());
  const progressMs = Math.max(0, Number(track.progressMs) || 0);

  const prev = base.lastSeen;
  const isNewSong = !prev || prev.songKey !== songKey;
  const isReplay =
    !isNewSong &&
    prev.progressMs > REPLAY_MIN_PREV_MS &&
    progressMs < prev.progressMs - REPLAY_BACKJUMP_MS;

  let deltaMs = 0;
  if (!isNewSong && prev?.timestamp > 0) {
    const rawDelta = nowMs - prev.timestamp;
    if (rawDelta > 0) {
      deltaMs = Math.min(rawDelta, MAX_TICK_MS);
    }
  }

  const shouldCountPlay = isNewSong || isReplay;

  if (!shouldCountPlay && deltaMs === 0) {
    // Still anchor timestamp for next tick
    if (!prev || prev.timestamp !== nowMs || prev.progressMs !== progressMs) {
      return {
        stats: {
          ...base,
          lastSeen: { songKey, progressMs, timestamp: nowMs }
        },
        changed: true
      };
    }
    return { stats: base, changed: false };
  }

  const oldBucket = base.months[monthKey];
  const bucket = ensureMonthBucket(
    { [monthKey]: oldBucket ? JSON.parse(JSON.stringify(oldBucket)) : undefined },
    monthKey
  );
  base.months[monthKey] = bucket;

  if (!bucket.songs[songKey]) {
    bucket.songs[songKey] = {
      title: String(track.title).trim(),
      artist: artistName,
      albumArt: track.albumArt || '',
      plays: 0,
      listenMs: 0
    };
  } else if (track.albumArt && !bucket.songs[songKey].albumArt) {
    bucket.songs[songKey].albumArt = track.albumArt;
  }

  if (!bucket.artists[artistKey]) {
    bucket.artists[artistKey] = {
      name: artistName,
      plays: 0,
      listenMs: 0
    };
  }

  if (!bucket.days[dayKey]) {
    bucket.days[dayKey] = { listenMs: 0, plays: 0 };
  }

  if (shouldCountPlay) {
    bucket.totalPlays += 1;
    bucket.songs[songKey].plays += 1;
    bucket.artists[artistKey].plays += 1;
    bucket.days[dayKey].plays += 1;
  }

  if (deltaMs > 0) {
    bucket.totalMs += deltaMs;
    bucket.songs[songKey].listenMs += deltaMs;
    bucket.artists[artistKey].listenMs += deltaMs;
    bucket.days[dayKey].listenMs += deltaMs;
    bucket.hours[hourKey] = (bucket.hours[hourKey] || 0) + deltaMs;
  }

  base.lastSeen = {
    songKey,
    progressMs,
    timestamp: nowMs
  };

  return { stats: base, changed: true };
}

export function clearMonthStats(prevStats, monthKey) {
  const base = prevStats && typeof prevStats === 'object'
    ? {
        version: 1,
        months: { ...(prevStats.months || {}) },
        lastSeen: prevStats.lastSeen || null
      }
    : createEmptyMusicStats();
  delete base.months[monthKey];
  return base;
}

export function listAvailableMonths(stats, currentMonthKey = getMonthKey()) {
  const keys = Object.keys(stats?.months || {});
  if (!keys.includes(currentMonthKey)) keys.push(currentMonthKey);
  return keys.sort((a, b) => String(b).localeCompare(String(a)));
}

function resolvePeakTime(hours = {}) {
  const buckets = [
    { id: 'morning', label: 'Morning Grind', range: '5 AM – 11 AM', hrs: [5, 6, 7, 8, 9, 10, 11] },
    { id: 'afternoon', label: 'Afternoon Power', range: '12 PM – 4 PM', hrs: [12, 13, 14, 15, 16] },
    { id: 'evening', label: 'Evening Pump', range: '5 PM – 9 PM', hrs: [17, 18, 19, 20, 21] },
    { id: 'night', label: 'Late Night Mode', range: '10 PM – 4 AM', hrs: [22, 23, 0, 1, 2, 3, 4] }
  ];
  let best = null;
  let bestMs = 0;
  for (const b of buckets) {
    const ms = b.hrs.reduce((s, h) => s + (Number(hours[String(h)]) || 0), 0);
    if (ms > bestMs) {
      bestMs = ms;
      best = b;
    }
  }
  return best || { id: 'any', label: 'Anytime Listener', range: 'All day', hrs: [] };
}

function resolveMusicPersonality({ totalPlays, uniqueSongs, topSongPlays, peakTime }) {
  if (totalPlays === 0) {
    return {
      title: 'Ready to Press Play',
      tagline: 'Play music in Spotify while TRIBE is open to unlock your monthly recap.'
    };
  }
  const replayRatio = totalPlays > 0 ? topSongPlays / totalPlays : 0;
  if (totalPlays >= 5 && replayRatio >= 0.35) {
    return {
      title: 'Replay Champion',
      tagline: 'When a track hits right, you keep it locked on repeat.'
    };
  }
  if (uniqueSongs >= 15 && uniqueSongs / Math.max(1, totalPlays) >= 0.7) {
    return {
      title: 'Fresh Finder',
      tagline: 'You love variety — always queueing up new tracks to lift to.'
    };
  }
  if (peakTime?.id === 'morning') {
    return {
      title: 'Sunrise Lifter',
      tagline: 'Early hours, heavy beats, zero excuses.'
    };
  }
  if (peakTime?.id === 'night') {
    return {
      title: 'Night Owl DJ',
      tagline: 'Quiet gym, loud headphones, late-night PR energy.'
    };
  }
  return {
    title: 'Steady Groover',
    tagline: 'Consistent beats fueling every rep this month.'
  };
}

export function getMonthWrappedSummary(stats, monthKey = getMonthKey()) {
  const b = stats?.months?.[monthKey] || {
    totalMs: 0,
    totalPlays: 0,
    songs: {},
    artists: {},
    days: {},
    hours: {}
  };

  const songEntries = Object.entries(b.songs || {})
    .map(([key, s]) => ({
      key,
      title: s.title,
      artist: s.artist,
      albumArt: s.albumArt || '',
      plays: Number(s.plays || 0),
      listenMs: Number(s.listenMs || 0),
      minutes: Math.round(Number(s.listenMs || 0) / 60_000)
    }))
    .sort((a, b2) => b2.plays - a.plays || b2.listenMs - a.listenMs);

  const artistEntries = Object.entries(b.artists || {})
    .map(([key, a]) => ({
      key,
      name: a.name,
      plays: Number(a.plays || 0),
      listenMs: Number(a.listenMs || 0),
      minutes: Math.round(Number(a.listenMs || 0) / 60_000)
    }))
    .sort((a, b2) => b2.listenMs - a.listenMs || b2.plays - a.plays);

  const dayEntries = Object.entries(b.days || {})
    .map(([date, d]) => ({
      date,
      label: (() => {
        const [y, m, day] = date.split('-').map(Number);
        if (!y || !m || !day) return date;
        return new Date(y, m - 1, day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      })(),
      plays: Number(d.plays || 0),
      listenMs: Number(d.listenMs || 0),
      minutes: Math.round(Number(d.listenMs || 0) / 60_000)
    }))
    .sort((a, b2) => String(a.date).localeCompare(String(b2.date)));

  const peakDay =
    dayEntries.length > 0
      ? [...dayEntries].sort((a, b2) => b2.listenMs - a.listenMs || b2.plays - a.plays)[0]
      : null;

  const totalMs = Number(b.totalMs || 0);
  const totalMinutes = Math.floor(totalMs / 60_000);
  const totalPlays = Number(b.totalPlays || 0);
  const peakTime = resolvePeakTime(b.hours);
  const personality = resolveMusicPersonality({
    totalPlays,
    uniqueSongs: songEntries.length,
    topSongPlays: songEntries[0]?.plays || 0,
    peakTime
  });

  const maxArtistMs = Math.max(1, artistEntries[0]?.listenMs || artistEntries[0]?.plays || 1);
  const topArtists = artistEntries.slice(0, 5).map((a) => ({
    ...a,
    sharePct: Math.max(
      12,
      Math.round((((artistEntries[0]?.listenMs || 0) > 0 ? a.listenMs : a.plays) / maxArtistMs) * 100)
    )
  }));

  const maxDayMetric = Math.max(1, ...dayEntries.map((d) => d.listenMs || d.plays || 0));
  const dailyBars = dayEntries.slice(-14).map((d) => ({
    ...d,
    heightPct: Math.max(14, Math.round(((d.listenMs || d.plays || 0) / maxDayMetric) * 100))
  }));

  return {
    monthKey,
    monthLabel: formatMonthLabel(monthKey),
    shortLabel: formatMonthShort(monthKey),
    totalMs,
    totalMinutes,
    durationLabel: formatListenDuration(totalMs),
    totalPlays,
    uniqueSongs: songEntries.length,
    uniqueArtists: artistEntries.length,
    topSongs: songEntries.slice(0, 5),
    topArtists,
    peakDay,
    peakTime,
    activeDays: dayEntries.length,
    dailyBars,
    personality,
    hasData: totalPlays > 0
  };
}

export function shouldShowMonthlyWrappedBanner(stats, today = new Date(), dismissedMonth = '') {
  const dayOfMonth = today.getDate();
  if (dayOfMonth > 7) return null;
  const prevMonthKey = getPreviousMonthKey(getMonthKey(today));
  if (dismissedMonth === prevMonthKey) return null;
  const prev = stats?.months?.[prevMonthKey];
  if (!prev || Number(prev.totalPlays || 0) < 1) return null;
  return {
    monthKey: prevMonthKey,
    monthLabel: formatMonthLabel(prevMonthKey),
    totalPlays: Number(prev.totalPlays || 0),
    durationLabel: formatListenDuration(prev.totalMs || 0)
  };
}

export function getMusicStatsSyncKey(stats) {
  const months = stats?.months && typeof stats.months === 'object' ? stats.months : {};
  const keys = Object.keys(months).sort();
  return keys
    .map((k) => {
      const b = months[k] || {};
      const mins = Math.floor(Math.max(0, Number(b.totalMs) || 0) / 60_000);
      const plays = Math.max(0, Number(b.totalPlays) || 0);
      return `${k}:${plays}:${mins}`;
    })
    .join('|');
}

export function mergeMusicStats(localStats, remoteStats) {
  const local = localStats && typeof localStats === 'object' && localStats.months ? localStats : createEmptyMusicStats();
  const remote = remoteStats && typeof remoteStats === 'object' && remoteStats.months ? remoteStats : createEmptyMusicStats();
  const allMonthKeys = new Set([...Object.keys(local.months || {}), ...Object.keys(remote.months || {})]);
  const mergedMonths = {};
  for (const mk of allMonthKeys) {
    const lm = local.months?.[mk];
    const rm = remote.months?.[mk];
    if (lm && !rm) {
      mergedMonths[mk] = lm;
    } else if (rm && !lm) {
      mergedMonths[mk] = rm;
    } else if (lm && rm) {
      const lMs = Number(lm.totalMs || 0);
      const rMs = Number(rm.totalMs || 0);
      const lPlays = Number(lm.totalPlays || 0);
      const rPlays = Number(rm.totalPlays || 0);
      if (rMs > lMs || (rMs === lMs && rPlays > lPlays)) {
        mergedMonths[mk] = rm;
      } else {
        mergedMonths[mk] = lm;
      }
    }
  }
  return {
    version: 1,
    months: mergedMonths,
    lastSeen: local.lastSeen || remote.lastSeen || null
  };
}

/**
 * Deduplicates and imports Spotify's recently-played tracks (max 50 returned by Spotify Web API)
 * into their exact calendar-month buckets using each item's real playedAt timestamp and durationMs.
 */
export function mergeRecentPlaysIntoMusicStats(prevStats, recentTracks = []) {
  const base =
    prevStats && typeof prevStats === 'object'
      ? {
          version: 1,
          months: JSON.parse(JSON.stringify(prevStats.months || {})),
          lastSeen: prevStats.lastSeen ? { ...prevStats.lastSeen } : null
        }
      : createEmptyMusicStats();

  if (!Array.isArray(recentTracks) || recentTracks.length === 0) {
    return { stats: base, addedCount: 0, changed: false };
  }

  let addedCount = 0;
  for (const item of recentTracks) {
    if (!item || !item.title || !item.playedAt) continue;
    const playedMs = Date.parse(item.playedAt);
    if (!Number.isFinite(playedMs) || playedMs <= 0) continue;

    const playedDate = new Date(playedMs);
    const monthKey = getMonthKey(playedDate);
    const dayKey = getLocalDayKey(playedDate);
    const hourKey = String(playedDate.getHours());
    const songKey = getTrackSongKey(item);
    if (!songKey) continue;

    const dedupeKey = `${songKey}@${item.playedAt}`;
    const bucket = ensureMonthBucket(base.months, monthKey);
    if (!Array.isArray(bucket.seenPlays)) bucket.seenPlays = [];
    if (bucket.seenPlays.includes(dedupeKey)) continue;

    bucket.seenPlays.push(dedupeKey);
    if (bucket.seenPlays.length > 400) {
      bucket.seenPlays = bucket.seenPlays.slice(-400);
    }

    const durationMs = Math.max(0, Math.min(Number(item.durationMs) || 0, 20 * 60_000));
    const artistName = String(item.artist || 'Unknown Artist').trim() || 'Unknown Artist';
    const artistKey = normKey(artistName) || 'unknown artist';

    if (!bucket.songs[songKey]) {
      bucket.songs[songKey] = {
        title: String(item.title).trim(),
        artist: artistName,
        albumArt: item.albumArt || '',
        plays: 0,
        listenMs: 0
      };
    } else if (item.albumArt && !bucket.songs[songKey].albumArt) {
      bucket.songs[songKey].albumArt = item.albumArt;
    }

    if (!bucket.artists[artistKey]) {
      bucket.artists[artistKey] = { name: artistName, plays: 0, listenMs: 0 };
    }
    if (!bucket.days[dayKey]) {
      bucket.days[dayKey] = { listenMs: 0, plays: 0 };
    }

    bucket.totalPlays += 1;
    bucket.totalMs += durationMs;
    bucket.songs[songKey].plays += 1;
    bucket.songs[songKey].listenMs += durationMs;
    bucket.artists[artistKey].plays += 1;
    bucket.artists[artistKey].listenMs += durationMs;
    bucket.days[dayKey].plays += 1;
    bucket.days[dayKey].listenMs += durationMs;
    bucket.hours[hourKey] = (bucket.hours[hourKey] || 0) + durationMs;
    bucket.hasSpotifyBackfill = true;
    addedCount += 1;
  }

  return { stats: base, addedCount, changed: addedCount > 0 };
}

/**
 * Imports official Spotify Privacy Export JSON files (Extended Streaming History OR Account Data
 * StreamingHistory_music_*.json) into exact calendar-month buckets.
 * Mirrors Spotify Wrapped by counting plays >= 30 seconds.
 */
export function importSpotifyExtendedHistoryJson(prevStats, records = [], { minPlayMs = 30_000 } = {}) {
  const base =
    prevStats && typeof prevStats === 'object'
      ? {
          version: 1,
          months: JSON.parse(JSON.stringify(prevStats.months || {})),
          lastSeen: prevStats.lastSeen ? { ...prevStats.lastSeen } : null
        }
      : createEmptyMusicStats();

  if (!Array.isArray(records) || records.length === 0) {
    return { stats: base, importedPlays: 0, monthsTouched: [], changed: false };
  }

  let importedPlays = 0;
  const touched = new Set();

  for (const row of records) {
    if (!row || typeof row !== 'object') continue;
    // Supports both Extended Streaming History and standard Account Data format
    const rawTitle = row.master_metadata_track_name ?? row.trackName ?? '';
    const rawArtist = row.master_metadata_album_artist_name ?? row.artistName ?? '';
    const rawTs = row.ts ?? row.endTime ?? '';
    const msPlayed = Number(row.ms_played ?? row.msPlayed ?? 0);

    if (!rawTitle || !rawTs || !Number.isFinite(msPlayed) || msPlayed < minPlayMs) continue;
    const normalizedTs = String(rawTs).includes('T')
      ? String(rawTs)
      : String(rawTs).replace(' ', 'T') + ':00Z';
    const playedMs = Date.parse(normalizedTs);
    if (!Number.isFinite(playedMs) || playedMs <= 0) continue;

    const playedDate = new Date(playedMs);
    const monthKey = getMonthKey(playedDate);
    const dayKey = getLocalDayKey(playedDate);
    const hourKey = String(playedDate.getHours());
    const artistName = String(rawArtist || 'Unknown Artist').trim() || 'Unknown Artist';
    const trackUri = String(row.spotify_track_uri || '').replace(/^spotify:track:/, '');
    const songKey = trackUri ? `id:${trackUri}` : `t:${normKey(rawTitle)}::${normKey(artistName)}`;
    const artistKey = normKey(artistName) || 'unknown artist';

    const dedupeKey = `${songKey}@${playedDate.toISOString()}`;
    const bucket = ensureMonthBucket(base.months, monthKey);
    if (!Array.isArray(bucket.seenImports)) bucket.seenImports = [];
    if (bucket.seenImports.includes(dedupeKey)) continue;
    bucket.seenImports.push(dedupeKey);
    if (bucket.seenImports.length > 5000) {
      bucket.seenImports = bucket.seenImports.slice(-5000);
    }

    if (!bucket.songs[songKey]) {
      bucket.songs[songKey] = {
        title: String(rawTitle).trim(),
        artist: artistName,
        albumArt: '',
        plays: 0,
        listenMs: 0
      };
    }
    if (!bucket.artists[artistKey]) {
      bucket.artists[artistKey] = { name: artistName, plays: 0, listenMs: 0 };
    }
    if (!bucket.days[dayKey]) {
      bucket.days[dayKey] = { listenMs: 0, plays: 0 };
    }

    bucket.totalPlays += 1;
    bucket.totalMs += msPlayed;
    bucket.songs[songKey].plays += 1;
    bucket.songs[songKey].listenMs += msPlayed;
    bucket.artists[artistKey].plays += 1;
    bucket.artists[artistKey].listenMs += msPlayed;
    bucket.days[dayKey].plays += 1;
    bucket.days[dayKey].listenMs += msPlayed;
    bucket.hours[hourKey] = (bucket.hours[hourKey] || 0) + msPlayed;
    bucket.hasFullImport = true;
    touched.add(monthKey);
    importedPlays += 1;
  }

  return {
    stats: base,
    importedPlays,
    monthsTouched: [...touched].sort(),
    changed: importedPlays > 0
  };
}

export function formatMonthlyWrappedShareText(summary, athleteName = 'Athlete') {
  if (!summary || !summary.hasData) {
    return `My ${summary?.monthLabel || 'Monthly'} Music Wrapped on TRIBE — start playing Spotify to build yours!`;
  }
  const lines = [
    `${athleteName}'s ${summary.monthLabel} Music Wrapped (TRIBE)`,
    `${summary.durationLabel} listened · ${summary.totalPlays} ${summary.totalPlays === 1 ? 'song' : 'songs'} played · ${summary.uniqueArtists} ${summary.uniqueArtists === 1 ? 'artist' : 'artists'}`,
    `Vibe: ${summary.personality.title} (${summary.peakTime.label})`
  ];
  if (summary.topSongs.length > 0) {
    lines.push('', 'Top Songs:');
    summary.topSongs.slice(0, 3).forEach((s, i) => {
      lines.push(`${i + 1}. ${s.title} — ${s.artist} (${s.plays} ${s.plays === 1 ? 'play' : 'plays'})`);
    });
  }
  if (summary.topArtists.length > 0) {
    lines.push('', `Top Artist: ${summary.topArtists[0].name}`);
  }
  return lines.join('\n');
}
