import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Music,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Share2,
  Check,
  Clock,
  Disc3,
  Users,
  Calendar,
  Flame,
  Trash2,
  Crown,
  Headphones,
  Zap,
  RefreshCw,
  Upload
} from 'lucide-react';
import {
  clearMonthStats,
  formatMonthlyWrappedShareText,
  getMonthKey,
  getMonthWrappedSummary,
  importSpotifyExtendedHistoryJson,
  listAvailableMonths,
  loadMusicStats,
  mergeMusicStats,
  saveMusicStats,
  MUSIC_STATS_EVENT
} from '../utils/musicStats';
import { apiFetchSpotifyMonthly } from '../utils/apiClient';
import { showSunriseToast } from '../utils/celebrate';
import { FLUTTER_SPRING, FLUTTER_BOUNCE, AnimatedCounter } from './MotionPrimitives';
import ConfirmDialog from './ConfirmDialog';

const SLIDE_COUNT = 5;
const SLIDE_LABELS = ['Sound', 'Top Tracks', 'Artists', 'Your Vibe', 'Poster'];

// Distinct Midnight Aurora / Neon Poster themes per story slide
const SLIDE_THEMES = [
  {
    bg: 'radial-gradient(120% 80% at 88% 12%, rgba(255,59,141,0.42), transparent 55%), radial-gradient(100% 80% at 8% 92%, rgba(139,92,246,0.48), transparent 58%), linear-gradient(160deg, #0b0816 0%, #170e2e 52%, #0d1626 100%)',
    accent: '#ccff00',
    accentText: '#0b0816',
    tag: 'WRAPPED EDITION'
  },
  {
    bg: 'radial-gradient(110% 80% at 85% 15%, rgba(255,59,141,0.48), transparent 55%), radial-gradient(95% 75% at 15% 88%, rgba(204,255,0,0.20), transparent 60%), linear-gradient(165deg, #160717 0%, #2b0b29 52%, #0d0a1a 100%)',
    accent: '#ff3b8d',
    accentText: '#ffffff',
    tag: 'ON HEAVY REPEAT'
  },
  {
    bg: 'radial-gradient(110% 80% at 20% 10%, rgba(139,92,246,0.55), transparent 56%), radial-gradient(95% 75% at 90% 90%, rgba(34,211,238,0.36), transparent 58%), linear-gradient(165deg, #12092b 0%, #1d1145 50%, #092030 100%)',
    accent: '#22d3ee',
    accentText: '#07141d',
    tag: 'SOUNDTRACK LEADERS'
  },
  {
    bg: 'radial-gradient(110% 80% at 80% 14%, rgba(34,211,238,0.38), transparent 56%), radial-gradient(95% 80% at 10% 92%, rgba(204,255,0,0.24), transparent 58%), linear-gradient(165deg, #071923 0%, #0e2433 50%, #1a1033 100%)',
    accent: '#ccff00',
    accentText: '#0b0816',
    tag: 'AUDIO PERSONALITY'
  },
  {
    bg: 'radial-gradient(120% 85% at 18% 8%, rgba(255,59,141,0.35), transparent 56%), radial-gradient(100% 80% at 86% 90%, rgba(34,211,238,0.32), transparent 58%), linear-gradient(165deg, #0b0816 0%, #140f26 52%, #0b1822 100%)',
    accent: '#ccff00',
    accentText: '#0b0816',
    tag: 'COLLECTIBLE CARD'
  }
];

const ARTIST_BAR_GRADIENTS = [
  'linear-gradient(90deg, #ccff00 0%, #22d3ee 100%)',
  'linear-gradient(90deg, #ff3b8d 0%, #a855f7 100%)',
  'linear-gradient(90deg, #22d3ee 0%, #6366f1 100%)',
  'linear-gradient(90deg, #f472b6 0%, #fb7185 100%)',
  'linear-gradient(90deg, #a78bfa 0%, #38bdf8 100%)'
];

function WaveformBackdrop({ color = '#ccff00', opacity = 0.16 }) {
  return (
    <svg
      viewBox="0 0 400 120"
      className="pointer-events-none select-none w-full h-24 absolute bottom-0 left-0 right-0"
      style={{ opacity }}
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <path
        d="M0 78 Q 40 28, 80 72 T 160 64 T 240 50 T 320 68 T 400 44 L 400 120 L 0 120 Z"
        fill={color}
        fillOpacity="0.26"
      />
      <path
        d="M0 86 Q 50 48, 100 80 T 200 58 T 300 76 T 400 56"
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeOpacity="0.7"
      />
    </svg>
  );
}

function NeonVinylDisc({ art, title = '', size = 'lg' }) {
  const dim = size === 'lg' ? 'w-20 h-20' : 'w-11 h-11';
  const monogram = String(title || '♪').trim().slice(0, 1).toUpperCase() || '♪';
  return (
    <div className={`relative ${dim} shrink-0 flex items-center justify-center`}>
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-0 rounded-full p-[2px]"
        style={{
          background: 'conic-gradient(from 0deg, #ccff00, #ff3b8d, #8b5cf6, #22d3ee, #ccff00)'
        }}
      >
        <div className="w-full h-full rounded-full bg-[#0d0a1a] flex items-center justify-center overflow-hidden">
          {art ? (
            <img src={art} alt={title} className="w-full h-full object-cover rounded-full" />
          ) : (
            <div className="w-full h-full rounded-full bg-gradient-to-br from-[#2a1245] via-[#130b24] to-[#0a2533] flex items-center justify-center text-[#ccff00] font-condensed font-black text-2xl">
              {monogram}
            </div>
          )}
        </div>
      </motion.div>
      <div
        className={`${size === 'lg' ? 'w-4 h-4' : 'w-2.5 h-2.5'} rounded-full bg-[#0b0816] border border-white/60 relative z-10`}
      />
    </div>
  );
}

export default function MonthlyMusicWrappedModal({
  isOpen,
  onClose,
  initialMonthKey = null,
  athleteName = 'Athlete',
  spotifyState = null,
  onSpotifyMonthlySync = null
}) {
  const [stats, setStats] = useState(() => loadMusicStats());
  const currentMonth = getMonthKey();
  const [selectedMonth, setSelectedMonth] = useState(initialMonthKey || currentMonth);
  const [slideIdx, setSlideIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [syncingSpotify, setSyncingSpotify] = useState(false);
  const [syncNote, setSyncNote] = useState('');
  const [rankSource, setRankSource] = useState('spotify'); // 'spotify' | 'tracked'
  const [importInputKey, setImportInputKey] = useState(0);

  const isServerSpotifyConnected = Boolean(
    spotifyState?.mode === 'server-oauth' && spotifyState?.connected
  );
  const spotifyTopTracks = Array.isArray(spotifyState?.topTracks) ? spotifyState.topTracks : [];
  const spotifyTopArtists = Array.isArray(spotifyState?.topArtists) ? spotifyState.topArtists : [];
  const hasSpotifyMonthly =
    selectedMonth === currentMonth && (spotifyTopTracks.length > 0 || spotifyTopArtists.length > 0);
  const useSpotifyRanking = hasSpotifyMonthly && rankSource === 'spotify';

  const handleSyncSpotifyMonthly = async ({ silent = false } = {}) => {
    if (!isServerSpotifyConnected || syncingSpotify) return;
    setSyncingSpotify(true);
    if (!silent) setSyncNote('');
    try {
      const res = await apiFetchSpotifyMonthly();
      if (res?.ok && res.data) {
        if (res.data.musicStats?.months) {
          const merged = mergeMusicStats(loadMusicStats(), res.data.musicStats);
          saveMusicStats(merged);
          setStats(merged);
        }
        onSpotifyMonthlySync?.(res.data);
        const tracksN = res.data.topTracks?.length || 0;
        const artistsN = res.data.topArtists?.length || 0;
        const addedN = res.data.addedRecentPlays || 0;
        const msg =
          addedN > 0
            ? `Synced ${tracksN} top songs, ${artistsN} artists & +${addedN} plays`
            : `Synced ${tracksN} top songs & ${artistsN} artists from Spotify`;
        setSyncNote(msg);
        if (!silent) showSunriseToast('Monthly Spotify data updated!');
      } else if (!silent) {
        setSyncNote(res?.error || 'Could not refresh Spotify monthly stats.');
      }
    } catch {
      if (!silent) setSyncNote('Spotify sync is temporarily unreachable.');
    } finally {
      setSyncingSpotify(false);
    }
  };

  const handleImportSpotifyFile = async (e) => {
    const file = e.target.files?.[0];
    setImportInputKey((k) => k + 1);
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const records = Array.isArray(parsed) ? parsed : [];
      if (records.length === 0) {
        showSunriseToast('Expected a Spotify Streaming History JSON array', 'error');
        return;
      }
      const res = importSpotifyExtendedHistoryJson(loadMusicStats(), records);
      if (!res.changed) {
        showSunriseToast('No new plays (>=30s) found in that file');
        return;
      }
      saveMusicStats(res.stats);
      setStats(res.stats);
      const msg = `Imported ${res.importedPlays.toLocaleString()} plays across ${res.monthsTouched.length} month${res.monthsTouched.length === 1 ? '' : 's'}!`;
      setSyncNote(msg);
      showSunriseToast(msg);
      if (res.monthsTouched.length > 0 && !res.monthsTouched.includes(selectedMonth)) {
        setSelectedMonth(res.monthsTouched[res.monthsTouched.length - 1]);
      }
    } catch {
      showSunriseToast('Could not read that JSON file — use Spotify Streaming History JSON.', 'error');
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const latest = loadMusicStats();
    setStats(latest);
    setSelectedMonth(initialMonthKey || currentMonth);
    setSlideIdx(0);
    setCopied(false);
    setSyncNote('');
    if (isServerSpotifyConnected) {
      handleSyncSpotifyMonthly({ silent: true });
    }
  }, [isOpen, initialMonthKey, currentMonth]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onStatsUpdate = (e) => {
      if (e?.detail) setStats(e.detail);
      else setStats(loadMusicStats());
    };
    window.addEventListener(MUSIC_STATS_EVENT, onStatsUpdate);
    return () => window.removeEventListener(MUSIC_STATS_EVENT, onStatsUpdate);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
      else if (e.key === 'ArrowRight') setSlideIdx((i) => Math.min(SLIDE_COUNT - 1, i + 1));
      else if (e.key === 'ArrowLeft') setSlideIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const months = useMemo(() => listAvailableMonths(stats, currentMonth), [stats, currentMonth]);
  const summary = useMemo(
    () => getMonthWrappedSummary(stats, selectedMonth),
    [stats, selectedMonth]
  );

  if (!isOpen) return null;

  const theme = SLIDE_THEMES[slideIdx] || SLIDE_THEMES[0];
  const workoutEq = Math.floor(summary.totalMinutes / 45);
  const cleanAthlete = (athleteName || 'Athlete').trim().split(/\s+/)[0] || 'Athlete';
  const monthBucket = stats?.months?.[selectedMonth] || null;
  const hasFullImport = Boolean(monthBucket?.hasFullImport);

  const displayedTopSongs = useSpotifyRanking
    ? spotifyTopTracks.slice(0, 5).map((t, i) => ({
        key: t.id || `sp_${i}`,
        title: t.title,
        artist: t.artist,
        albumArt: t.albumArt || '',
        rank: i + 1,
        fromSpotify: true,
        plays: null,
        minutes: Math.round((t.durationMs || 0) / 60_000)
      }))
    : summary.topSongs.map((s, i) => ({ ...s, rank: i + 1, fromSpotify: false }));

  const displayedTopArtists = useSpotifyRanking
    ? spotifyTopArtists.slice(0, 5).map((a, i) => ({
        key: a.id || `sa_${i}`,
        name: a.name,
        image: a.image || '',
        genres: Array.isArray(a.genres) ? a.genres : [],
        rank: i + 1,
        sharePct: Math.max(28, 100 - i * 16),
        fromSpotify: true
      }))
    : summary.topArtists.map((a, i) => ({ ...a, rank: i + 1, fromSpotify: false }));

  const topSongPlays = Math.max(1, summary.topSongs[0]?.plays || 1);
  const posterTopSong = displayedTopSongs[0] || summary.topSongs[0] || null;
  const posterTopArtist = displayedTopArtists[0] || summary.topArtists[0] || null;
  const sourceCaption = hasFullImport
    ? 'Full Spotify history imported'
    : hasSpotifyMonthly
      ? 'Spotify 4-week Top + last 50 plays'
      : 'Tracked while listening';

  const handleShare = async () => {
    const text = formatMonthlyWrappedShareText(summary, athleteName);
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `${summary.monthLabel} Music Wrapped`,
          text
        });
        showSunriseToast('Shared your Wrapped!');
        return;
      }
    } catch {
      // Fall back to clipboard copy
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      showSunriseToast('Wrapped summary copied!');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      showSunriseToast('Could not copy right now');
    }
  };

  const handleConfirmClearMonth = () => {
    const updated = clearMonthStats(stats, selectedMonth);
    saveMusicStats(updated);
    setStats(updated);
    setConfirmClear(false);
    setSlideIdx(0);
    showSunriseToast(`Cleared ${summary.shortLabel} music stats`);
  };

  const modal = (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center p-3 sm:p-4 bg-[#06040d]/85 backdrop-blur-xl"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={FLUTTER_SPRING}
        onClick={(e) => e.stopPropagation()}
        style={{ background: theme.bg }}
        className="relative w-full max-w-[420px] rounded-[32px] border border-white/15 shadow-[0_32px_90px_rgba(0,0,0,0.75)] overflow-hidden flex flex-col max-h-[90dvh] text-white transition-[background] duration-500"
      >
        {/* Subtle Editorial Grain & Top Glow Accent */}
        <div
          className="pointer-events-none absolute -top-24 -right-20 w-64 h-64 rounded-full blur-3xl opacity-35"
          style={{ background: theme.accent }}
          aria-hidden="true"
        />

        {/* Story Progress Bars + Header */}
        <div className="relative z-10 px-4 pt-4 pb-3 space-y-3 border-b border-white/10">
          <div className="grid grid-cols-5 gap-1.5" role="tablist" aria-label="Wrapped slides">
            {SLIDE_LABELS.map((label, idx) => (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={slideIdx === idx}
                aria-label={label}
                onClick={() => setSlideIdx(idx)}
                className="h-1.5 rounded-full bg-white/18 overflow-hidden focus:outline-none"
              >
                <motion.div
                  initial={false}
                  animate={{ width: idx <= slideIdx ? '100%' : '0%' }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className="h-full rounded-full"
                  style={{
                    background: 'linear-gradient(90deg, #ccff00 0%, #22d3ee 52%, #ff3b8d 100%)'
                  }}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 shadow-lg"
                style={{
                  background: 'linear-gradient(135deg, #ccff00 0%, #22d3ee 55%, #ff3b8d 100%)',
                  color: '#0b0816'
                }}
              >
                <Headphones className="w-5 h-5 stroke-[2.4]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-nowrap">
                  <h3 className="font-condensed font-black text-[17px] text-white uppercase tracking-[0.05em] leading-none whitespace-nowrap">
                    Music Wrapped
                  </h3>
                  <span
                    className="px-1.5 py-[3px] rounded text-[8.5px] font-black uppercase tracking-wider leading-none whitespace-nowrap shrink-0"
                    style={{ background: theme.accent, color: theme.accentText }}
                  >
                    {summary.shortLabel}
                  </span>
                </div>
                <p className="text-[10.5px] font-semibold text-white/60 mt-1 tracking-wide uppercase">
                  {theme.tag}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {isServerSpotifyConnected && (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.88 }}
                  onClick={() => handleSyncSpotifyMonthly({ silent: false })}
                  disabled={syncingSpotify}
                  aria-label="Sync monthly data from Spotify"
                  title="Refresh 4-week Top Tracks, Top Artists & last 50 plays from Spotify"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[#ccff00] flex items-center justify-center shrink-0 transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingSpotify ? 'animate-spin' : ''}`} />
                </motion.button>
              )}
              <motion.button
                type="button"
                whileTap={{ scale: 0.88 }}
                onClick={onClose}
                aria-label="Close Monthly Wrapped"
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white/80 hover:text-white flex items-center justify-center shrink-0 transition-colors"
              >
                <X className="w-4 h-4" />
              </motion.button>
            </div>
          </div>

          {/* Month Selector Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {months.map((mk) => {
              const active = mk === selectedMonth;
              const short =
                mk === currentMonth ? `This Month · ${mk.slice(5)}/${mk.slice(2, 4)}` : mk;
              return (
                <button
                  key={mk}
                  type="button"
                  onClick={() => {
                    setSelectedMonth(mk);
                    setSlideIdx(0);
                  }}
                  className={`px-3 py-1 rounded-full text-[10.5px] font-extrabold whitespace-nowrap transition-all border shrink-0 ${
                    active
                      ? 'bg-[#ccff00] border-[#ccff00] text-[#0b0816] shadow-[0_0_16px_rgba(204,255,0,0.35)]'
                      : 'bg-white/6 border-white/15 text-white/75 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  {short}
                </button>
              );
            })}
          </div>
        </div>

        {/* Slide Stage */}
        <div className="relative z-10 flex-1 overflow-y-auto px-5 py-5 no-scrollbar min-h-[370px] flex flex-col">
          <AnimatePresence mode="wait">
            {/* SLIDE 0: OVERVIEW / SOUND IN NUMBERS */}
            {slideIdx === 0 && (
              <motion.div
                key={`s0-${selectedMonth}`}
                initial={{ opacity: 0, x: 24, scale: 0.98 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -24, scale: 0.98 }}
                transition={{ duration: 0.24 }}
                className="flex-1 flex flex-col justify-between space-y-4 relative"
              >
                {!summary.hasData ? (
                  <div className="my-auto text-center py-8 px-3 space-y-4">
                    <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
                      <motion.div
                        animate={{ scale: [1, 1.25, 1], opacity: [0.35, 0.08, 0.35] }}
                        transition={{ duration: 2.8, repeat: Infinity }}
                        className="absolute inset-0 rounded-full border-2 border-[#ccff00]"
                      />
                      <motion.div
                        animate={{ scale: [1, 1.12, 1], opacity: [0.6, 0.2, 0.6] }}
                        transition={{ duration: 2.8, repeat: Infinity, delay: 0.4 }}
                        className="absolute inset-2.5 rounded-full border border-[#22d3ee]"
                      />
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#8b5cf6] via-[#ff3b8d] to-[#ccff00] p-[2px] shadow-[0_0_32px_rgba(139,92,246,0.5)]">
                        <div className="w-full h-full rounded-full bg-[#0b0816] flex items-center justify-center">
                          <Music className="w-7 h-7 text-[#ccff00]" />
                        </div>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <h4 className="font-condensed font-black text-3xl text-white uppercase tracking-wider">
                        Press Play to Begin
                      </h4>
                      <p className="text-xs text-white/65 leading-relaxed max-w-[270px] mx-auto">
                        No tracks logged for <strong className="text-[#ccff00]">{summary.monthLabel}</strong> yet. Play music on Spotify while TRIBE is open and your neon monthly recap builds automatically!
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Big Editorial Poster Hero */}
                    <div className="relative rounded-[28px] p-5 border border-white/15 bg-white/[0.06] backdrop-blur-md overflow-hidden text-center space-y-2">
                      <WaveformBackdrop color="#ccff00" opacity={0.22} />
                      <div className="relative z-10 flex items-center justify-center gap-1.5">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-[0.12em] text-[#22d3ee]">
                          <Sparkles className="w-3 h-3 text-[#ccff00]" /> {summary.monthLabel}
                        </span>
                      </div>

                      <div className="relative z-10 pt-1">
                        <motion.div
                          initial={{ scale: 0.85, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          transition={FLUTTER_BOUNCE}
                          className="font-condensed font-black text-[58px] sm:text-[64px] tracking-tight leading-none text-[#ccff00] drop-shadow-[0_0_26px_rgba(204,255,0,0.38)]"
                        >
                          {summary.durationLabel}
                        </motion.div>
                        <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-white/75 mt-1.5">
                          Of real listening time
                        </p>
                      </div>

                      <div className="relative z-10 pt-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ff3b8d]/22 border border-[#ff3b8d]/40 text-[10.5px] font-bold text-[#ffd1e5]">
                          <Zap className="w-3 h-3 text-[#ccff00]" />
                          {workoutEq >= 1
                            ? `≈ ${workoutEq} full ${workoutEq === 1 ? 'workout' : 'workouts'} soundtracked`
                            : 'Building your monthly soundtrack'}
                        </span>
                      </div>
                    </div>

                    {/* Neon Glass 3-Stat Row */}
                    <div className="grid grid-cols-3 gap-2">
                      <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...FLUTTER_SPRING, delay: 0.08 }}
                        className="p-3 rounded-2xl bg-white/[0.06] border border-[#22d3ee]/30 text-center space-y-1 backdrop-blur-sm"
                      >
                        <Music className="w-4 h-4 mx-auto text-[#22d3ee]" />
                        <div className="font-condensed font-black text-2xl text-white leading-none">
                          <AnimatedCounter value={summary.totalPlays} />
                        </div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-white/55">
                          {summary.totalPlays === 1 ? 'Play' : 'Plays'}
                        </div>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...FLUTTER_SPRING, delay: 0.14 }}
                        className="p-3 rounded-2xl bg-white/[0.06] border border-[#ccff00]/30 text-center space-y-1 backdrop-blur-sm"
                      >
                        <Disc3 className="w-4 h-4 mx-auto text-[#ccff00]" />
                        <div className="font-condensed font-black text-2xl text-white leading-none">
                          <AnimatedCounter value={summary.uniqueSongs} />
                        </div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-white/55">
                          Tracks
                        </div>
                      </motion.div>

                      <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...FLUTTER_SPRING, delay: 0.2 }}
                        className="p-3 rounded-2xl bg-white/[0.06] border border-[#ff3b8d]/30 text-center space-y-1 backdrop-blur-sm"
                      >
                        <Users className="w-4 h-4 mx-auto text-[#ff3b8d]" />
                        <div className="font-condensed font-black text-2xl text-white leading-none">
                          <AnimatedCounter value={summary.uniqueArtists} />
                        </div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-white/55">
                          Artists
                        </div>
                      </motion.div>
                    </div>

                    {/* Monthly Vibe Pill Strip */}
                    <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#8b5cf6]/25 via-[#ff3b8d]/18 to-[#22d3ee]/18 border border-white/15 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[9.5px] uppercase font-black tracking-[0.16em] text-[#ccff00]">
                          Your Sound Vibe
                        </div>
                        <div className="text-base font-condensed font-black uppercase tracking-wider text-white truncate">
                          {summary.personality.title}
                        </div>
                        <div className="text-[10px] text-white/60 truncate mt-0.5">
                          {syncNote || sourceCaption}
                        </div>
                      </div>
                      <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4 text-[#ccff00]" />
                      </div>
                    </div>
                  </>
                )}
              </motion.div>
            )}

            {/* SLIDE 1: TOP SONGS */}
            {slideIdx === 1 && (
              <motion.div
                key={`s1-${selectedMonth}-${rankSource}`}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.24 }}
                className="space-y-3"
              >
                <div className="flex items-end justify-between gap-2 pb-1">
                  <div>
                    <h4 className="font-condensed font-black text-3xl text-white uppercase tracking-wide leading-none">
                      Top Tracks
                    </h4>
                    <p className="text-[11px] text-white/60 mt-1">
                      {useSpotifyRanking
                        ? 'Ranked by Spotify (last ~4 weeks)'
                        : `Most replayed in ${summary.monthLabel}`}
                    </p>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#ff3b8d]">
                    Top {Math.max(1, displayedTopSongs.length)}
                  </span>
                </div>

                {hasSpotifyMonthly && (
                  <div className="inline-flex p-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-extrabold">
                    <button
                      type="button"
                      onClick={() => setRankSource('spotify')}
                      className={`px-2.5 py-1 rounded-full transition-all ${
                        rankSource === 'spotify'
                          ? 'bg-[#ccff00] text-[#0b0816]'
                          : 'text-white/70 hover:text-white'
                      }`}
                    >
                      Spotify 4-Week
                    </button>
                    <button
                      type="button"
                      onClick={() => setRankSource('tracked')}
                      className={`px-2.5 py-1 rounded-full transition-all ${
                        rankSource === 'tracked'
                          ? 'bg-[#ff3b8d] text-white'
                          : 'text-white/70 hover:text-white'
                      }`}
                    >
                      Play Counts
                    </button>
                  </div>
                )}

                {displayedTopSongs.length === 0 ? (
                  <div className="p-8 rounded-3xl bg-white/[0.06] border border-white/15 text-center text-xs text-white/65">
                    Connect Spotify or play a song to unlock your Top 5 soundtrack!
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {/* #1 Hero Song Card with Spinning Neon Vinyl */}
                    {displayedTopSongs[0] && (
                      <motion.div
                        initial={{ opacity: 0, y: 14, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={FLUTTER_SPRING}
                        className="relative p-4 rounded-3xl border border-[#ff3b8d]/45 bg-gradient-to-br from-[#ff3b8d]/28 via-[#1e0b24]/90 to-[#0d0a1a] overflow-hidden flex items-center gap-3.5 shadow-[0_14px_38px_rgba(255,59,141,0.22)]"
                      >
                        <NeonVinylDisc
                          art={displayedTopSongs[0].albumArt}
                          title={displayedTopSongs[0].title}
                          size="lg"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ccff00] text-[#0b0816] text-[9px] font-black uppercase tracking-wider">
                            <Crown className="w-2.5 h-2.5" /> #1 Anthem
                          </span>
                          <div className="font-condensed font-black text-xl text-white leading-tight truncate">
                            {displayedTopSongs[0].title}
                          </div>
                          <div className="text-xs text-white/70 truncate">
                            {displayedTopSongs[0].artist}
                          </div>
                          <div className="flex items-center gap-2 pt-0.5 text-[10.5px] font-bold">
                            {displayedTopSongs[0].fromSpotify ? (
                              <span className="text-[#ccff00]">Spotify #1 this month</span>
                            ) : (
                              <>
                                <span className="text-[#ccff00]">{displayedTopSongs[0].plays}× plays</span>
                                <span className="text-white/35">·</span>
                                <span className="text-white/70">
                                  {displayedTopSongs[0].minutes > 0 ? `${displayedTopSongs[0].minutes} min` : '<1 min'}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* #2 - #5 Ranked Rows */}
                    <div className="space-y-2">
                      {displayedTopSongs.slice(1).map((s, idx) => {
                        const pct = s.fromSpotify
                          ? Math.max(24, 92 - idx * 18)
                          : Math.max(18, Math.round((s.plays / topSongPlays) * 100));
                        return (
                          <motion.div
                            key={s.key}
                            initial={{ opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ ...FLUTTER_SPRING, delay: (idx + 1) * 0.06 }}
                            className="relative overflow-hidden p-2.5 rounded-2xl bg-white/[0.06] border border-white/12 flex items-center gap-3"
                          >
                            <div
                              className="absolute inset-y-0 left-0 opacity-15 pointer-events-none"
                              style={{
                                width: `${pct}%`,
                                background: 'linear-gradient(90deg, #ff3b8d, transparent)'
                              }}
                            />
                            <span className="relative z-10 w-6 text-center font-condensed font-black text-sm text-[#ff3b8d] shrink-0">
                              0{idx + 2}
                            </span>
                            {s.albumArt ? (
                              <img
                                src={s.albumArt}
                                alt={s.title}
                                className="relative z-10 w-9 h-9 rounded-xl object-cover shrink-0 border border-white/15"
                              />
                            ) : (
                              <div className="relative z-10 w-9 h-9 rounded-xl bg-white/10 text-[#ccff00] flex items-center justify-center shrink-0">
                                <Music className="w-4 h-4" />
                              </div>
                            )}
                            <div className="relative z-10 min-w-0 flex-1">
                              <div className="text-xs font-extrabold text-white truncate">{s.title}</div>
                              <div className="text-[10.5px] text-white/60 truncate">{s.artist}</div>
                            </div>
                            <div className="relative z-10 text-right shrink-0">
                              {s.fromSpotify ? (
                                <span className="text-[10px] font-black uppercase text-[#ccff00]">
                                  Top #{idx + 2}
                                </span>
                              ) : (
                                <>
                                  <div className="text-xs font-black text-[#ccff00]">{s.plays}×</div>
                                  <div className="text-[10px] text-white/50">
                                    {s.minutes > 0 ? `${s.minutes}m` : '<1m'}
                                  </div>
                                </>
                              )}
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* SLIDE 2: TOP ARTISTS */}
            {slideIdx === 2 && (
              <motion.div
                key={`s2-${selectedMonth}-${rankSource}`}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.24 }}
                className="space-y-4"
              >
                <div className="text-center space-y-1">
                  <h4 className="font-condensed font-black text-3xl text-white uppercase tracking-wide leading-none">
                    Top Artists
                  </h4>
                  <p className="text-[11px] text-white/60">
                    {useSpotifyRanking
                      ? 'Your Spotify Top Artists (last ~4 weeks)'
                      : 'Who fueled every set & rest timer'}
                  </p>
                  {hasSpotifyMonthly && (
                    <div className="inline-flex p-0.5 mt-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-extrabold">
                      <button
                        type="button"
                        onClick={() => setRankSource('spotify')}
                        className={`px-2.5 py-1 rounded-full transition-all ${
                          rankSource === 'spotify'
                            ? 'bg-[#ccff00] text-[#0b0816]'
                            : 'text-white/70 hover:text-white'
                        }`}
                      >
                        Spotify 4-Week
                      </button>
                      <button
                        type="button"
                        onClick={() => setRankSource('tracked')}
                        className={`px-2.5 py-1 rounded-full transition-all ${
                          rankSource === 'tracked'
                            ? 'bg-[#22d3ee] text-[#07141d]'
                            : 'text-white/70 hover:text-white'
                        }`}
                      >
                        Play Counts
                      </button>
                    </div>
                  )}
                </div>

                {displayedTopArtists.length === 0 ? (
                  <div className="p-8 rounded-3xl bg-white/[0.06] border border-white/15 text-center text-xs text-white/65">
                    Your top artists light up here once Spotify syncs or songs play.
                  </div>
                ) : (
                  <>
                    {/* #1 Artist Spotlight Halo */}
                    <motion.div
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={FLUTTER_SPRING}
                      className="flex items-center gap-4 p-4 rounded-3xl bg-white/[0.07] border border-[#22d3ee]/40 backdrop-blur-md"
                    >
                      <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                        <motion.div
                          animate={{ scale: [1, 1.12, 1], opacity: [0.55, 0.2, 0.55] }}
                          transition={{ duration: 3, repeat: Infinity }}
                          className="absolute inset-0 rounded-full border-2 border-[#22d3ee]"
                        />
                        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#8b5cf6] via-[#22d3ee] to-[#ccff00] p-[2px] overflow-hidden">
                          {displayedTopArtists[0].image ? (
                            <img
                              src={displayedTopArtists[0].image}
                              alt={displayedTopArtists[0].name}
                              className="w-full h-full rounded-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full rounded-full bg-[#12092b] flex items-center justify-center font-condensed font-black text-2xl text-[#ccff00]">
                              {(displayedTopArtists[0].name || 'A').slice(0, 1).toUpperCase()}
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="inline-flex items-center gap-1 text-[9.5px] font-black uppercase tracking-[0.14em] text-[#22d3ee]">
                          <Crown className="w-3 h-3 text-[#ccff00]" /> #1 Artist
                        </span>
                        <div className="font-condensed font-black text-2xl text-white uppercase tracking-wide truncate leading-tight">
                          {displayedTopArtists[0].name}
                        </div>
                        <div className="text-[11px] font-bold text-white/70 mt-0.5 truncate">
                          {displayedTopArtists[0].fromSpotify
                            ? (displayedTopArtists[0].genres?.length > 0
                                ? displayedTopArtists[0].genres.join(' · ')
                                : 'Spotify #1 this month')
                            : `${displayedTopArtists[0].plays} ${displayedTopArtists[0].plays === 1 ? 'play' : 'plays'}${displayedTopArtists[0].minutes > 0 ? ` · ${displayedTopArtists[0].minutes} min` : ''}`}
                        </div>
                      </div>
                    </motion.div>

                    {/* Neon Spectrum Bars */}
                    <div className="space-y-3 pt-1">
                      {displayedTopArtists.map((a, idx) => (
                        <motion.div
                          key={a.key}
                          initial={{ opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ ...FLUTTER_SPRING, delay: idx * 0.06 }}
                          className="space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-extrabold text-white truncate">
                              <span className="text-[#22d3ee] font-mono mr-1.5">0{idx + 1}</span>
                              {a.name}
                            </span>
                            <span className="text-[10.5px] font-bold text-white/60 shrink-0">
                              {a.fromSpotify
                                ? (a.genres?.[0] || `Rank #${idx + 1}`)
                                : `${a.plays} ${a.plays === 1 ? 'play' : 'plays'}${a.minutes > 0 ? ` · ${a.minutes}m` : ''}`}
                            </span>
                          </div>
                          <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${a.sharePct}%` }}
                              transition={{ ...FLUTTER_SPRING, delay: idx * 0.07 }}
                              className="h-full rounded-full"
                              style={{
                                background: ARTIST_BAR_GRADIENTS[idx % ARTIST_BAR_GRADIENTS.length]
                              }}
                            />
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </>
                )}
              </motion.div>
            )}

            {/* SLIDE 3: YOUR VIBE & RHYTHM */}
            {slideIdx === 3 && (
              <motion.div
                key={`s3-${selectedMonth}`}
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.24 }}
                className="space-y-3.5"
              >
                {/* Bold Listening Personality Poster */}
                <div className="relative p-5 rounded-[28px] border border-[#ccff00]/35 bg-gradient-to-br from-[#8b5cf6]/30 via-[#0e2433]/90 to-[#062e2a]/90 text-center space-y-2 overflow-hidden shadow-[0_14px_38px_rgba(34,211,238,0.16)]">
                  <WaveformBackdrop color="#22d3ee" opacity={0.22} />
                  <span className="relative z-10 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#ccff00] text-[#0b0816] text-[9.5px] font-black uppercase tracking-[0.14em]">
                    <Sparkles className="w-3 h-3" /> Listening Personality
                  </span>
                  <h4 className="relative z-10 font-condensed font-black text-4xl text-white uppercase tracking-wide leading-none pt-1">
                    {summary.personality.title}
                  </h4>
                  <p className="relative z-10 text-xs text-white/75 leading-snug max-w-[270px] mx-auto">
                    {summary.personality.tagline}
                  </p>
                </div>

                {/* Peak Time & Biggest Day */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3.5 rounded-2xl bg-white/[0.07] border border-[#22d3ee]/30 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#22d3ee]">
                      <Clock className="w-3.5 h-3.5" /> Peak Window
                    </div>
                    <div className="font-condensed font-black text-xl text-white leading-tight uppercase">
                      {summary.peakTime.label}
                    </div>
                    <div className="text-[10.5px] text-white/60">{summary.peakTime.range}</div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white/[0.07] border border-[#ff3b8d]/30 space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#ff3b8d]">
                      <Calendar className="w-3.5 h-3.5" /> Biggest Day
                    </div>
                    <div className="font-condensed font-black text-xl text-white leading-tight uppercase">
                      {summary.peakDay ? summary.peakDay.label : '—'}
                    </div>
                    <div className="text-[10.5px] text-white/60">
                      {summary.peakDay
                        ? `${summary.peakDay.plays} ${summary.peakDay.plays === 1 ? 'song' : 'songs'} · ${summary.peakDay.minutes}m`
                        : 'No days yet'}
                    </div>
                  </div>
                </div>

                {/* Equalizer-Style Daily Rhythm */}
                {summary.dailyBars.length > 0 && (
                  <div className="p-4 rounded-2xl bg-white/[0.06] border border-white/12 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span className="flex items-center gap-1.5 text-white">
                        <Flame className="w-3.5 h-3.5 text-[#ccff00]" /> Daily Rhythm
                      </span>
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#22d3ee]">
                        {summary.activeDays} active {summary.activeDays === 1 ? 'day' : 'days'}
                      </span>
                    </div>
                    <div className="flex items-end gap-1.5 h-24 pt-2">
                      {summary.dailyBars.map((bar) => {
                        const isPeak = summary.peakDay && bar.date === summary.peakDay.date;
                        return (
                          <div
                            key={bar.date}
                            className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
                            title={`${bar.label}: ${bar.plays} songs (${bar.minutes}m)`}
                          >
                            {isPeak && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#ccff00] shadow-[0_0_8px_#ccff00]" />
                            )}
                            <motion.div
                              initial={{ height: 0 }}
                              animate={{ height: `${bar.heightPct}%` }}
                              transition={FLUTTER_SPRING}
                              className="w-full rounded-t-lg"
                              style={{
                                background: isPeak
                                  ? 'linear-gradient(180deg, #ccff00 0%, #22d3ee 100%)'
                                  : 'linear-gradient(180deg, #ff3b8d 0%, #8b5cf6 60%, #22d3ee 100%)'
                              }}
                            />
                          </div>
                        );
                      })}
                    </div>
                    {summary.dailyBars.length >= 2 && (
                      <div className="flex items-center justify-between text-[9.5px] font-mono text-white/45 pt-0.5">
                        <span>{summary.dailyBars[0].label}</span>
                        <span>{summary.dailyBars[summary.dailyBars.length - 1].label}</span>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {/* SLIDE 4: COLLECTIBLE SHARE POSTER */}
            {slideIdx === 4 && (
              <motion.div
                key={`s4-${selectedMonth}`}
                initial={{ opacity: 0, x: 24, scale: 0.96 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -24, scale: 0.96 }}
                transition={{ duration: 0.24 }}
                className="space-y-4 my-auto"
              >
                {/* Iridescent Foil Frame Poster */}
                <div
                  className="p-[2px] rounded-[30px] shadow-[0_20px_60px_rgba(139,92,246,0.38)]"
                  style={{
                    background:
                      'conic-gradient(from 135deg, #ccff00, #22d3ee, #8b5cf6, #ff3b8d, #ccff00)'
                  }}
                >
                  <div
                    className="relative p-5 rounded-[28px] overflow-hidden space-y-4"
                    style={{
                      background:
                        'radial-gradient(120% 80% at 88% 8%, rgba(255,59,141,0.36), transparent 55%), radial-gradient(100% 70% at 12% 94%, rgba(34,211,238,0.28), transparent 58%), linear-gradient(160deg, #0b0816 0%, #190f32 55%, #0c1722 100%)'
                    }}
                  >
                    <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-[0.16em]">
                      <span className="text-[#ccff00]">TRIBE · WRAPPED</span>
                      <span className="px-2 py-0.5 rounded-full bg-white/10 text-white/80">
                        {summary.shortLabel}
                      </span>
                    </div>

                    <div className="flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/55">
                          {cleanAthlete && cleanAthlete.toLowerCase() !== 'athlete'
                            ? `${cleanAthlete}\u2019s Month in Sound`
                            : 'Your Month in Sound'}
                        </div>
                        <div className="font-condensed font-black text-5xl text-[#ccff00] leading-none mt-1 drop-shadow-[0_0_20px_rgba(204,255,0,0.3)]">
                          {summary.durationLabel}
                        </div>
                        <div className="text-xs font-semibold text-white/75 mt-1">
                          {summary.totalPlays} {summary.totalPlays === 1 ? 'song' : 'songs'} ·{' '}
                          {summary.uniqueArtists} {summary.uniqueArtists === 1 ? 'artist' : 'artists'}
                        </div>
                      </div>
                      <NeonVinylDisc
                        art={posterTopSong?.albumArt}
                        title={posterTopSong?.title || cleanAthlete}
                        size="sm"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-white/12">
                      <div className="min-w-0">
                        <div className="text-[9px] font-black uppercase tracking-widest text-[#ff3b8d]">
                          #1 Song
                        </div>
                        <div className="text-xs font-black text-white truncate mt-0.5">
                          {posterTopSong?.title || '—'}
                        </div>
                        <div className="text-[10px] text-white/60 truncate">
                          {posterTopSong?.artist || 'Play to unlock'}
                        </div>
                      </div>
                      <div className="min-w-0">
                        <div className="text-[9px] font-black uppercase tracking-widest text-[#22d3ee]">
                          #1 Artist
                        </div>
                        <div className="text-xs font-black text-white truncate mt-0.5">
                          {posterTopArtist?.name || '—'}
                        </div>
                        <div className="text-[10px] text-white/60 truncate">
                          {summary.peakTime.label}
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-black uppercase tracking-wider text-[#ccff00] whitespace-nowrap shrink-0">
                        <Sparkles className="w-3 h-3 shrink-0" /> {summary.personality.title}
                      </span>
                      <span className="text-[9.5px] font-mono text-white/45 tracking-wider truncate">
                        github.io/tribe
                      </span>
                    </div>
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={FLUTTER_BOUNCE}
                  onClick={handleShare}
                  className="w-full py-3.5 rounded-2xl bg-[#ccff00] hover:bg-[#d8ff3b] text-[#0b0816] font-condensed font-black text-base uppercase tracking-[0.08em] flex items-center justify-center gap-2 shadow-[0_12px_30px_rgba(204,255,0,0.3)] transition-colors"
                >
                  {copied ? <Check className="w-4 h-4 stroke-[3]" /> : <Share2 className="w-4 h-4 stroke-[2.5]" />}
                  <span>{copied ? 'Copied to Share!' : 'Share My Wrapped'}</span>
                </motion.button>

                <label className="w-full py-2.5 px-3 rounded-2xl bg-white/8 hover:bg-white/14 border border-white/15 text-[11px] font-bold text-white/85 flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5 text-[#22d3ee]" />
                  <span>Import Full Spotify History (.json)</span>
                  <input
                    key={importInputKey}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportSpotifyFile}
                    className="sr-only"
                  />
                </label>

                <p className="text-[9.5px] text-white/45 text-center leading-snug px-2">
                  Spotify shares your 4-week Top Songs/Artists &amp; last 50 plays automatically. Import your Spotify privacy export JSON for every minute of the month.
                </p>

                {summary.hasData && (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="w-full py-1.5 text-[11px] font-bold text-white/45 hover:text-[#ff3b8d] flex items-center justify-center gap-1 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" /> Reset {summary.shortLabel} stats
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Prev / Next Navigation */}
        <div className="relative z-10 px-4 py-3 bg-[#080612]/70 backdrop-blur-md border-t border-white/10 flex items-center justify-between gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.93 }}
            disabled={slideIdx === 0}
            onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-xs font-bold text-white disabled:opacity-35 flex items-center gap-1 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </motion.button>

          <div className="flex items-center gap-1.5">
            {SLIDE_LABELS.map((l, i) => (
              <button
                key={l}
                type="button"
                aria-label={`Go to ${l}`}
                onClick={() => setSlideIdx(i)}
                className={`h-1.5 rounded-full transition-all ${
                  i === slideIdx ? 'w-5 bg-[#ccff00]' : 'w-1.5 bg-white/25 hover:bg-white/45'
                }`}
              />
            ))}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.93 }}
            onClick={() =>
              slideIdx < SLIDE_COUNT - 1 ? setSlideIdx((i) => i + 1) : onClose?.()
            }
            className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1 shadow-md transition-colors"
            style={{ background: theme.accent, color: theme.accentText }}
          >
            {slideIdx < SLIDE_COUNT - 1 ? (
              <>
                Next <ChevronRight className="w-4 h-4" />
              </>
            ) : (
              'Done'
            )}
          </motion.button>
        </div>

        <ConfirmDialog
          isOpen={confirmClear}
          title={`Reset ${summary.shortLabel} Wrapped?`}
          message="This clears only this month's tracked listening stats. Past months stay safe."
          confirmText="Reset Month"
          variant="danger"
          onCancel={() => setConfirmClear(false)}
          onConfirm={handleConfirmClearMonth}
        />
      </motion.div>
    </motion.div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
