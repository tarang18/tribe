import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Music,
  ChevronLeft,
  ChevronRight,
  Share2,
  Check,
  Clock,
  Calendar,
  Trash2,
  RefreshCw,
  Upload,
  Download,
  Play,
  Pause,
  AlertCircle
} from 'lucide-react';
import {
  buildWrappedDisplayData,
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
import { renderMonthlyWrappedPosterBlob } from '../utils/wrappedPoster';
import { apiFetchSpotifyMonthly } from '../utils/apiClient';
import { showSunriseToast } from '../utils/celebrate';
import { FLUTTER_SPRING, AnimatedCounter } from './MotionPrimitives';
import ConfirmDialog from './ConfirmDialog';

const SLIDE_COUNT = 5;
const SLIDE_DURATION_MS = 6500;
const SLIDE_LABELS = ['Summary', 'Top Songs', 'Top Artists', 'Your Vibe', 'Share Card'];

// Authentic flat, high-contrast Wrapped color-block themes (zero muddy glow slop)
const SLIDE_THEMES = [
  {
    bg: '#121212',
    ink: '#FFFFFF',
    muted: 'rgba(255,255,255,0.68)',
    accent: '#1ED760',
    accentInk: '#000000',
    secondary: '#2E22D8',
    surface: '#1C1C1C',
    border: 'rgba(255,255,255,0.14)',
    trackBg: 'rgba(255,255,255,0.22)',
    barFill: '#1ED760',
    pillActiveBg: '#1ED760',
    pillActiveInk: '#000000',
    pillIdleBg: 'rgba(255,255,255,0.10)',
    pillIdleInk: '#FFFFFF',
    ribbonA: '#1ED760',
    ribbonB: '#169C46',
    ribbonC: '#2E22D8',
    tag: 'WRAPPED'
  },
  {
    bg: '#1ED760',
    ink: '#000000',
    muted: 'rgba(0,0,0,0.68)',
    accent: '#000000',
    accentInk: '#1ED760',
    secondary: '#FFFFFF',
    surface: 'rgba(0,0,0,0.08)',
    border: 'rgba(0,0,0,0.16)',
    trackBg: 'rgba(0,0,0,0.2)',
    barFill: '#000000',
    pillActiveBg: '#000000',
    pillActiveInk: '#1ED760',
    pillIdleBg: 'rgba(0,0,0,0.10)',
    pillIdleInk: '#000000',
    ribbonA: '#000000',
    ribbonB: '#14A64A',
    ribbonC: '#FFD22E',
    tag: 'TOP SONGS'
  },
  {
    bg: '#2E22D8',
    ink: '#FFFFFF',
    muted: 'rgba(255,255,255,0.76)',
    accent: '#FFD22E',
    accentInk: '#000000',
    secondary: '#1ED760',
    surface: 'rgba(0,0,0,0.22)',
    border: 'rgba(255,255,255,0.2)',
    trackBg: 'rgba(255,255,255,0.24)',
    barFill: '#FFD22E',
    pillActiveBg: '#FFD22E',
    pillActiveInk: '#000000',
    pillIdleBg: 'rgba(255,255,255,0.14)',
    pillIdleInk: '#FFFFFF',
    ribbonA: '#FFD22E',
    ribbonB: '#1ED760',
    ribbonC: '#FF4A22',
    tag: 'TOP ARTISTS'
  },
  {
    bg: '#FF4A22',
    ink: '#121212',
    muted: 'rgba(18,18,18,0.74)',
    accent: '#121212',
    accentInk: '#FFE45E',
    secondary: '#FFE45E',
    surface: 'rgba(18,18,18,0.10)',
    border: 'rgba(18,18,18,0.18)',
    trackBg: 'rgba(18,18,18,0.22)',
    barFill: '#121212',
    pillActiveBg: '#121212',
    pillActiveInk: '#FFE45E',
    pillIdleBg: 'rgba(18,18,18,0.12)',
    pillIdleInk: '#121212',
    ribbonA: '#121212',
    ribbonB: '#FFE45E',
    ribbonC: '#FFFFFF',
    tag: 'LISTENING VIBE'
  },
  {
    bg: '#121212',
    ink: '#FFFFFF',
    muted: 'rgba(255,255,255,0.68)',
    accent: '#1ED760',
    accentInk: '#000000',
    secondary: '#FF4A22',
    surface: '#1C1C1C',
    border: 'rgba(255,255,255,0.14)',
    trackBg: 'rgba(255,255,255,0.22)',
    barFill: '#1ED760',
    pillActiveBg: '#1ED760',
    pillActiveInk: '#000000',
    pillIdleBg: 'rgba(255,255,255,0.10)',
    pillIdleInk: '#FFFFFF',
    ribbonA: '#1ED760',
    ribbonB: '#2E22D8',
    ribbonC: '#FF4A22',
    tag: 'SHARE CARD'
  }
];

const ARTIST_BAR_COLORS = ['#FFD22E', '#1ED760', '#FFFFFF', '#FF6B9D', '#7DD3FC'];

function WrappedRibbons({ slideIdx, theme }) {
  if (slideIdx === 1) {
    return (
      <svg
        viewBox="0 0 420 680"
        className="pointer-events-none absolute inset-0 w-full h-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path d="M270 -20 C340 80, 440 60, 450 180 L450 -20 Z" fill={theme.ribbonA} opacity="0.16" />
        <circle cx="-18" cy="600" r="130" fill={theme.ribbonA} opacity="0.12" />
        <path
          d="M-30 510 Q 90 430, 190 520 T 450 470"
          fill="none"
          stroke={theme.ribbonA}
          strokeWidth="26"
          opacity="0.08"
        />
      </svg>
    );
  }
  if (slideIdx === 2) {
    return (
      <svg
        viewBox="0 0 420 680"
        className="pointer-events-none absolute inset-0 w-full h-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path d="M-20 0 L240 0 C180 120, 60 90, -20 210 Z" fill={theme.ribbonA} opacity="0.22" />
        <circle cx="408" cy="540" r="126" fill={theme.ribbonB} opacity="0.24" />
        <path
          d="M280 0 C310 140, 410 160, 440 280"
          fill="none"
          stroke={theme.ribbonC}
          strokeWidth="24"
          opacity="0.34"
        />
      </svg>
    );
  }
  if (slideIdx === 3) {
    return (
      <svg
        viewBox="0 0 420 680"
        className="pointer-events-none absolute inset-0 w-full h-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <path d="M290 0 L440 0 L440 220 C350 180, 320 90, 290 0 Z" fill={theme.ribbonB} opacity="0.42" />
        <circle cx="24" cy="635" r="118" fill={theme.ribbonA} opacity="0.16" />
        <path
          d="M-20 180 Q 110 120, 210 190 T 440 155"
          fill="none"
          stroke={theme.ribbonA}
          strokeWidth="18"
          opacity="0.1"
        />
      </svg>
    );
  }
  // Slides 0 & 4: Iconic black + Spotify Green geometric ribbons
  return (
    <svg
      viewBox="0 0 420 680"
      className="pointer-events-none absolute inset-0 w-full h-full"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <path d="M-20 -10 L300 -10 C250 110, 120 70, 50 190 C10 250, -10 265, -20 280 Z" fill={theme.ribbonA} opacity="0.22" />
      <path d="M235 -10 L440 -10 L440 165 C365 120, 310 55, 235 -10 Z" fill={theme.ribbonC} opacity="0.52" />
      <circle cx="408" cy="112" r="30" fill={slideIdx === 4 ? '#FF4A22' : '#FFD22E'} opacity="0.92" />
      <path
        d="M-10 615 Q 110 560, 230 625 T 440 590 L440 700 L-10 700 Z"
        fill={theme.ribbonA}
        opacity="0.18"
      />
    </svg>
  );
}

function WrappedMiniMark({ color = '#1ED760', bg = '#000000' }) {
  return (
    <span
      className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
      style={{ backgroundColor: bg }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none">
        <path d="M4.5 9.2c4.8-1.4 10.7-1 15 1.3" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M6 13.3c4-1 8.6-.7 12.1 1.2" stroke={color} strokeWidth="2.1" strokeLinecap="round" />
        <path d="M7.6 17c2.9-.7 6.3-.5 8.9.9" stroke={color} strokeWidth="1.9" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function CoverSquare({ art, title = '♪', size = 'lg', accent = '#FFD22E', bg = '#121212', ink = '#FFFFFF' }) {
  const dim = size === 'lg' ? 'w-20 h-20 rounded-xl' : size === 'md' ? 'w-14 h-14 rounded-lg' : 'w-11 h-11 rounded-lg';
  const [broken, setBroken] = useState(false);
  useEffect(() => {
    setBroken(false);
  }, [art]);

  const monogram = String(title || '♪').trim().slice(0, 1).toUpperCase() || '♪';
  return (
    <div
      className={`relative ${dim} shrink-0 overflow-hidden flex items-center justify-center font-black`}
      style={{
        backgroundColor: bg,
        color: ink,
        boxShadow: size === 'lg' ? `6px 6px 0 ${accent}` : 'none'
      }}
    >
      {art && !broken ? (
        <img
          src={art}
          alt={title}
          onError={() => setBroken(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className={size === 'lg' ? 'text-3xl' : size === 'md' ? 'text-xl' : 'text-base'}>
          {monogram}
        </span>
      )}
    </div>
  );
}

export default function MonthlyMusicWrappedModal({
  isOpen,
  onClose,
  initialMonthKey = null,
  athleteName = 'Athlete',
  spotifyState = null,
  onSpotifyMonthlySync = null,
  onReconnectSpotify = null,
  onClientPkceSync = null
}) {
  const [stats, setStats] = useState(() => loadMusicStats());
  const currentMonth = getMonthKey();
  const [selectedMonth, setSelectedMonth] = useState(initialMonthKey || currentMonth);
  const [slideIdx, setSlideIdx] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [copied, setCopied] = useState(false);
  const [savingPoster, setSavingPoster] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [syncingSpotify, setSyncingSpotify] = useState(false);
  const [syncNote, setSyncNote] = useState('');
  const [needsScopeReconnect, setNeedsScopeReconnect] = useState(false);
  const [rankSource, setRankSource] = useState('spotify'); // 'spotify' | 'tracked'
  const [importInputKey, setImportInputKey] = useState(0);
  const syncedOnOpenRef = useRef(false);

  const isServerSpotifyConnected = Boolean(
    spotifyState?.mode === 'server-oauth' && spotifyState?.connected
  );
  const isClientPkceConnected = Boolean(
    spotifyState?.mode === 'oauth' && spotifyState?.connected && typeof onClientPkceSync === 'function'
  );
  const canRefreshSpotify = isServerSpotifyConnected || isClientPkceConnected;

  const handleSyncSpotifyMonthly = useCallback(async ({ silent = false } = {}) => {
    if (!canRefreshSpotify || syncingSpotify) return;
    setSyncingSpotify(true);
    setNeedsScopeReconnect(false);
    if (!silent) setSyncNote('');
    try {
      if (isServerSpotifyConnected) {
        const res = await apiFetchSpotifyMonthly();
        if (res?.ok && res.data) {
          if (res.data.musicStats?.months) {
            const merged = mergeMusicStats(loadMusicStats(), res.data.musicStats);
            saveMusicStats(merged);
            setStats(merged);
          }
          onSpotifyMonthlySync?.(res.data);
          if (res.data.scopeReconnectRequired) {
            setNeedsScopeReconnect(true);
            setSyncNote(res.data.warnings?.[0] || 'Reconnect Spotify once to unlock Top Songs & Top Artists.');
            if (!silent) showSunriseToast('Reconnect Spotify to unlock Top Songs');
            return;
          }
          const tracksN = res.data.topTracks?.length || 0;
          const artistsN = res.data.topArtists?.length || 0;
          const addedN = res.data.addedRecentPlays || 0;
          if (tracksN === 0 && artistsN === 0 && addedN === 0) {
            setSyncNote('Connected — play a few songs on Spotify to build this month’s chart.');
          } else {
            const msg =
              addedN > 0
                ? `Updated: ${tracksN} top songs, ${artistsN} artists & +${addedN} plays`
                : `Updated: ${tracksN} top songs & ${artistsN} artists`;
            setSyncNote(msg);
          }
          if (!silent) showSunriseToast('Monthly Wrapped refreshed!');
        } else {
          if (res?.status === 401 || res?.data?.reconnectRequired) {
            setNeedsScopeReconnect(true);
          }
          if (!silent) setSyncNote(res?.error || 'Could not refresh Spotify stats right now.');
        }
      } else if (isClientPkceConnected) {
        const res = await onClientPkceSync();
        if (res?.ok) {
          setSyncNote('Updated from Spotify!');
          if (!silent) showSunriseToast('Monthly Wrapped refreshed!');
        } else {
          if (res?.scopeReconnectRequired) setNeedsScopeReconnect(true);
          if (!silent) setSyncNote(res?.error || 'Could not refresh Spotify stats right now.');
        }
      }
    } catch {
      if (!silent) setSyncNote('Spotify is temporarily unreachable.');
    } finally {
      setSyncingSpotify(false);
    }
  }, [canRefreshSpotify, isClientPkceConnected, isServerSpotifyConnected, onClientPkceSync, onSpotifyMonthlySync, syncingSpotify]);

  const handleImportSpotifyFile = async (e) => {
    const file = e.target.files?.[0];
    setImportInputKey((k) => k + 1);
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const records = Array.isArray(parsed) ? parsed : [];
      if (records.length === 0) {
        showSunriseToast('That file does not look like Spotify listening history.', 'error');
        return;
      }
      const res = importSpotifyExtendedHistoryJson(loadMusicStats(), records);
      if (!res.changed) {
        showSunriseToast('No new songs (30s+) found in that file');
        return;
      }
      saveMusicStats(res.stats);
      setStats(res.stats);
      const msg = `Added ${res.importedPlays.toLocaleString()} plays across ${res.monthsTouched.length} month${res.monthsTouched.length === 1 ? '' : 's'}!`;
      setSyncNote(msg);
      showSunriseToast(msg);
      if (res.monthsTouched.length > 0 && !res.monthsTouched.includes(selectedMonth)) {
        setSelectedMonth(res.monthsTouched[res.monthsTouched.length - 1]);
      }
    } catch {
      showSunriseToast('Could not open that file — pick your Spotify history export.', 'error');
    }
  };

  useEffect(() => {
    if (!isOpen) {
      syncedOnOpenRef.current = false;
      return;
    }
    setStats(loadMusicStats());
    setSelectedMonth(initialMonthKey || currentMonth);
    setSlideIdx(0);
    setIsAutoPlaying(true);
    setCopied(false);
    setSyncNote('');
    setNeedsScopeReconnect(false);
  }, [isOpen, initialMonthKey, currentMonth]);

  useEffect(() => {
    if (!isOpen || !canRefreshSpotify || syncedOnOpenRef.current) return;
    syncedOnOpenRef.current = true;
    handleSyncSpotifyMonthly({ silent: true });
  }, [isOpen, canRefreshSpotify, handleSyncSpotifyMonthly]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onStatsUpdate = (e) => {
      if (e?.detail) setStats(e.detail);
      else setStats(loadMusicStats());
    };
    window.addEventListener(MUSIC_STATS_EVENT, onStatsUpdate);
    return () => window.removeEventListener(MUSIC_STATS_EVENT, onStatsUpdate);
  }, [isOpen]);

  // Auto-advance stories smoothly like Spotify Wrapped (stops on last slide or when paused)
  useEffect(() => {
    if (!isOpen || !isAutoPlaying || confirmClear || slideIdx >= SLIDE_COUNT - 1) return undefined;
    const timer = setTimeout(() => {
      setSlideIdx((i) => Math.min(SLIDE_COUNT - 1, i + 1));
    }, SLIDE_DURATION_MS);
    return () => clearTimeout(timer);
  }, [isOpen, isAutoPlaying, confirmClear, slideIdx, selectedMonth]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
      else if (e.key === 'ArrowRight') {
        setIsAutoPlaying(false);
        setSlideIdx((i) => Math.min(SLIDE_COUNT - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setIsAutoPlaying(false);
        setSlideIdx((i) => Math.max(0, i - 1));
      } else if (e.key === ' ' && document.activeElement?.tagName !== 'BUTTON') {
        e.preventDefault();
        setIsAutoPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const months = useMemo(() => listAvailableMonths(stats, currentMonth), [stats, currentMonth]);
  const summary = useMemo(() => getMonthWrappedSummary(stats, selectedMonth), [stats, selectedMonth]);
  const display = useMemo(
    () =>
      buildWrappedDisplayData(summary, spotifyState, {
        isCurrentMonth: selectedMonth === currentMonth,
        rankSource
      }),
    [summary, spotifyState, selectedMonth, currentMonth, rankSource]
  );

  if (!isOpen) return null;

  const theme = SLIDE_THEMES[slideIdx] || SLIDE_THEMES[0];
  const monthBucket = stats?.months?.[selectedMonth] || null;
  const hasFullImport = Boolean(monthBucket?.hasFullImport);
  const cleanAthlete = (athleteName || 'Athlete').trim().split(/\s+/)[0] || 'Athlete';
  const workoutEq = Math.floor(summary.totalMinutes / 45);
  const monthNameOnly = summary.monthLabel.split(' ')[0] || summary.monthLabel;
  const topSongPlays = Math.max(1, summary.topSongs[0]?.plays || 1);

  const sourceCaption = hasFullImport
    ? 'Full Spotify history'
    : display.hasSpotifyMonthly
      ? 'Spotify recent top list'
      : 'Tracked live in TRIBE';

  const goPrev = () => {
    setIsAutoPlaying(false);
    setSlideIdx((i) => Math.max(0, i - 1));
  };

  const goNext = () => {
    setIsAutoPlaying(false);
    if (slideIdx < SLIDE_COUNT - 1) setSlideIdx((i) => i + 1);
    else onClose?.();
  };

  const handleShare = async () => {
    setIsAutoPlaying(false);
    const text = formatMonthlyWrappedShareText(summary, athleteName, display);
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `${summary.monthLabel} Wrapped`,
          text
        });
        showSunriseToast('Shared your Wrapped!');
        return;
      }
    } catch {
      // Fallback to clipboard copy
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

  const handleSavePosterPng = async () => {
    if (savingPoster) return;
    setIsAutoPlaying(false);
    setSavingPoster(true);
    try {
      const blob = await renderMonthlyWrappedPosterBlob({
        athleteName,
        monthLabel: summary.monthLabel,
        shortLabel: summary.shortLabel,
        durationLabel: summary.durationLabel,
        totalPlays: summary.totalPlays,
        hasTrackedData: summary.hasData,
        topSongs: display.displayedTopSongs,
        topArtists: display.displayedTopArtists,
        topGenre: display.topGenre,
        personalityTitle: summary.personality.title,
        coverUrl: display.posterTopSong?.albumArt || display.posterTopArtist?.image || ''
      });
      const fileName = `tribe-wrapped-${selectedMonth}.png`;
      if (typeof navigator !== 'undefined' && navigator.canShare && typeof File !== 'undefined') {
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: `${summary.monthLabel} Wrapped`
            });
            showSunriseToast('Wrapped card ready to share!');
            return;
          } catch {
            // Fall through to direct download
          }
        }
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showSunriseToast('Saved Wrapped story card!');
    } catch {
      showSunriseToast('Could not create story card right now.', 'error');
    } finally {
      setSavingPoster(false);
    }
  };

  const handleConfirmClearMonth = () => {
    const updated = clearMonthStats(stats, selectedMonth);
    saveMusicStats(updated);
    setStats(updated);
    setConfirmClear(false);
    setSlideIdx(0);
    setIsAutoPlaying(false);
    showSunriseToast(`Cleared ${summary.shortLabel} music stats`);
  };

  const rankToggle = display.hasSpotifyMonthly && display.hasTrackedData && (
    <div
      className="inline-flex p-0.5 rounded-full text-[10px] font-black tracking-wide"
      style={{ backgroundColor: theme.surface, border: `1px solid ${theme.border}` }}
    >
      <button
        type="button"
        onClick={() => {
          setIsAutoPlaying(false);
          setRankSource('spotify');
        }}
        className="px-2.5 py-1 rounded-full transition-colors"
        style={
          display.useSpotifyRanking
            ? { backgroundColor: theme.pillActiveBg, color: theme.pillActiveInk }
            : { color: theme.ink }
        }
      >
        Spotify Top
      </button>
      <button
        type="button"
        onClick={() => {
          setIsAutoPlaying(false);
          setRankSource('tracked');
        }}
        className="px-2.5 py-1 rounded-full transition-colors"
        style={
          !display.useSpotifyRanking
            ? { backgroundColor: theme.pillActiveBg, color: theme.pillActiveInk }
            : { color: theme.ink }
        }
      >
        Play Counts
      </button>
    </div>
  );

  const modal = (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center p-2.5 sm:p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.84)', backdropFilter: 'blur(14px)' }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={FLUTTER_SPRING}
        onClick={(e) => e.stopPropagation()}
        style={{ backgroundColor: theme.bg, color: theme.ink }}
        className="relative w-full max-w-[420px] rounded-[28px] overflow-hidden flex flex-col max-h-[92dvh] min-h-[600px] shadow-[0_32px_90px_rgba(0,0,0,0.72)] transition-colors duration-300"
      >
        {/* Flat Iconic Wrapped Geometric Ribbons */}
        <WrappedRibbons slideIdx={slideIdx} theme={theme} />

        {/* Story Progress Bars + Header */}
        <div className="relative z-20 px-4 pt-3.5 pb-2.5 space-y-2.5">
          <div className="grid grid-cols-5 gap-1.5" role="tablist" aria-label="Wrapped slides">
            {SLIDE_LABELS.map((label, idx) => {
              const isPast = idx < slideIdx;
              const isActive = idx === slideIdx;
              return (
                <button
                  key={label}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={label}
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setSlideIdx(idx);
                  }}
                  className="h-1 rounded-full overflow-hidden focus:outline-none"
                  style={{ backgroundColor: theme.trackBg }}
                >
                  {isPast ? (
                    <div className="h-full w-full rounded-full" style={{ backgroundColor: theme.barFill }} />
                  ) : isActive ? (
                    <motion.div
                      key={`bar-${slideIdx}-${selectedMonth}-${isAutoPlaying ? 'play' : 'pause'}`}
                      initial={{ width: isAutoPlaying && slideIdx < SLIDE_COUNT - 1 ? '0%' : '100%' }}
                      animate={{ width: '100%' }}
                      transition={
                        isAutoPlaying && slideIdx < SLIDE_COUNT - 1
                          ? { duration: SLIDE_DURATION_MS / 1000, ease: 'linear' }
                          : { duration: 0.25 }
                      }
                      className="h-full rounded-full"
                      style={{ backgroundColor: theme.barFill }}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <WrappedMiniMark
                color={slideIdx === 1 ? '#1ED760' : slideIdx === 3 ? '#FF4A22' : '#1ED760'}
                bg={slideIdx === 1 || slideIdx === 3 ? '#121212' : '#000000'}
              />
              <div className="min-w-0">
                <h3 className="font-black text-[14px] uppercase tracking-[-0.01em] leading-none whitespace-nowrap">
                  Monthly Wrapped
                </h3>
                <p
                  className="text-[10px] font-bold uppercase tracking-[0.1em] mt-1 whitespace-nowrap truncate"
                  style={{ color: theme.muted }}
                >
                  {theme.tag} · {summary.shortLabel}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {slideIdx < SLIDE_COUNT - 1 && (
                <button
                  type="button"
                  onClick={() => setIsAutoPlaying((p) => !p)}
                  aria-label={isAutoPlaying ? 'Pause story auto-advance' : 'Play story auto-advance'}
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-opacity hover:opacity-80"
                  style={{ backgroundColor: theme.surface, color: theme.ink }}
                >
                  {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                </button>
              )}
              {canRefreshSpotify && (
                <button
                  type="button"
                  onClick={() => handleSyncSpotifyMonthly({ silent: false })}
                  disabled={syncingSpotify}
                  aria-label="Sync monthly data from Spotify"
                  title="Refresh monthly stats from Spotify"
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-opacity hover:opacity-80 disabled:opacity-45"
                  style={{ backgroundColor: theme.surface, color: theme.ink }}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingSpotify ? 'animate-spin' : ''}`} />
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Monthly Wrapped"
                className="w-8 h-8 rounded-full flex items-center justify-center transition-opacity hover:opacity-80"
                style={{ backgroundColor: theme.surface, color: theme.ink }}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Month Selector Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {months.map((mk) => {
              const active = mk === selectedMonth;
              const short = mk === currentMonth ? `This Month` : mk;
              return (
                <button
                  key={mk}
                  type="button"
                  onClick={() => {
                    setIsAutoPlaying(false);
                    setSelectedMonth(mk);
                    setSlideIdx(0);
                  }}
                  className="px-3 py-1 rounded-full text-[10.5px] font-black whitespace-nowrap shrink-0 transition-colors"
                  style={
                    active
                      ? { backgroundColor: theme.pillActiveBg, color: theme.pillActiveInk }
                      : { backgroundColor: theme.pillIdleBg, color: theme.pillIdleInk }
                  }
                >
                  {short}
                </button>
              );
            })}
          </div>

          {needsScopeReconnect && onReconnectSpotify && (
            <div
              className="p-2.5 rounded-xl flex items-center justify-between gap-2 text-[10.5px] font-bold"
              style={{
                backgroundColor: slideIdx === 1 || slideIdx === 3 ? '#121212' : '#FFFFFF',
                color: slideIdx === 1 || slideIdx === 3 ? '#FFFFFF' : '#121212'
              }}
            >
              <span className="flex items-center gap-1.5 min-w-0 leading-snug">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 text-[#FF4A22]" />
                <span className="truncate">Reconnect Spotify to load Top Songs</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  onReconnectSpotify();
                }}
                className="px-2.5 py-1 rounded-full bg-[#1ED760] text-[#000000] font-black shrink-0"
              >
                Reconnect
              </button>
            </div>
          )}
        </div>

        {/* Slide Stage with Story Edge Tap Navigation */}
        <div className="relative z-10 flex-1 overflow-y-auto px-5 py-3 no-scrollbar flex flex-col">
          {/* Subtle invisible left/right tap zones on non-interactive edges */}
          <button
            type="button"
            aria-label="Previous slide"
            onClick={goPrev}
            disabled={slideIdx === 0}
            className="absolute left-0 top-0 bottom-0 w-7 z-0 bg-transparent disabled:pointer-events-none"
          />
          <button
            type="button"
            aria-label="Next slide"
            onClick={() => slideIdx < SLIDE_COUNT - 1 && goNext()}
            disabled={slideIdx >= SLIDE_COUNT - 1}
            className="absolute right-0 top-0 bottom-0 w-7 z-0 bg-transparent disabled:pointer-events-none"
          />

          <AnimatePresence mode="wait">
            {/* SLIDE 0: OPENING WRAPPED POSTER */}
            {slideIdx === 0 && (
              <motion.div
                key={`s0-${selectedMonth}`}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -14 }}
                transition={{ duration: 0.24 }}
                className="relative z-10 flex-1 flex flex-col justify-between py-2 space-y-5"
              >
                {!display.hasAnyContent ? (
                  <div className="my-auto text-center px-3 space-y-5">
                    <div
                      className="w-20 h-20 rounded-2xl mx-auto flex items-center justify-center"
                      style={{ backgroundColor: '#1ED760', color: '#000000', boxShadow: '6px 6px 0 #2E22D8' }}
                    >
                      <Music className="w-10 h-10 stroke-[2.5]" />
                    </div>
                    <div className="space-y-2">
                      <h4 className="font-black text-[38px] leading-[0.95] tracking-[-0.04em] uppercase">
                        Your {monthNameOnly}
                        <br />
                        Wrapped
                      </h4>
                      <p className="text-[13px] font-semibold leading-relaxed max-w-[270px] mx-auto" style={{ color: theme.muted }}>
                        Play music on Spotify while TRIBE is open to unlock your minutes, top songs, top artists, and shareable story card.
                      </p>
                    </div>
                    {canRefreshSpotify && (
                      <button
                        type="button"
                        onClick={() => handleSyncSpotifyMonthly({ silent: false })}
                        disabled={syncingSpotify}
                        className="px-5 py-2.5 rounded-full font-black text-xs uppercase tracking-wider bg-[#1ED760] text-[#000000]"
                      >
                        {syncingSpotify ? 'Syncing…' : 'Sync From Spotify'}
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="pt-2 space-y-2">
                      <div
                        className="inline-block px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.14em]"
                        style={{ backgroundColor: '#1ED760', color: '#000000' }}
                      >
                        {cleanAthlete.toLowerCase() !== 'athlete' ? `${cleanAthlete}’s ` : ''}
                        {summary.monthLabel}
                      </div>
                      <h4 className="font-black text-[44px] leading-[0.92] tracking-[-0.04em] uppercase text-white">
                        {summary.hasData ? (
                          <>
                            Your month
                            <br />
                            in <span style={{ color: '#1ED760' }}>sound.</span>
                          </>
                        ) : (
                          <>
                            Your top
                            <br />
                            <span style={{ color: '#1ED760' }}>soundtrack.</span>
                          </>
                        )}
                      </h4>
                    </div>

                    {/* Hero Listening Metric OR Spotify Monthly Lead */}
                    {summary.hasData ? (
                      <div className="space-y-1.5 py-2">
                        <div className="font-black text-[64px] sm:text-[70px] leading-[0.88] tracking-[-0.05em]" style={{ color: '#1ED760' }}>
                          {summary.durationLabel}
                        </div>
                        <div className="text-[13px] font-extrabold uppercase tracking-[0.06em] text-white/85">
                          {workoutEq >= 1
                            ? `That’s about ${workoutEq} full ${workoutEq === 1 ? 'workout' : 'workouts'}`
                            : 'Counted while listening this month'}
                        </div>
                      </div>
                    ) : (
                      <div
                        className="p-4 rounded-2xl flex items-center gap-3.5"
                        style={{ backgroundColor: '#1C1C1C', border: '1px solid rgba(255,255,255,0.12)' }}
                      >
                        <CoverSquare
                          art={display.posterTopSong?.albumArt || display.posterTopArtist?.image}
                          title={display.posterTopSong?.title || display.posterTopArtist?.name}
                          size="lg"
                          accent="#1ED760"
                          bg="#2E22D8"
                        />
                        <div className="min-w-0">
                          <div className="text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: '#1ED760' }}>
                            #1 On Repeat
                          </div>
                          <div className="font-black text-xl leading-tight truncate text-white">
                            {display.posterTopSong?.title || display.posterTopArtist?.name}
                          </div>
                          <div className="text-xs font-semibold truncate mt-0.5 text-white/70">
                            {display.posterTopSong?.artist || display.topGenre || 'Spotify Top Pick'}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* High-Contrast 3-Tile Stat Row */}
                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-3 rounded-2xl" style={{ backgroundColor: '#1ED760', color: '#000000' }}>
                        <div className="font-black text-[28px] leading-none tracking-[-0.03em]">
                          {summary.hasData ? (
                            <AnimatedCounter value={summary.totalPlays} />
                          ) : (
                            display.displayedTopSongs.length
                          )}
                        </div>
                        <div className="text-[9.5px] font-black uppercase tracking-[0.1em] mt-1.5 opacity-80">
                          {summary.hasData ? 'Plays' : 'Top Songs'}
                        </div>
                      </div>
                      <div className="p-3 rounded-2xl" style={{ backgroundColor: '#2E22D8', color: '#FFFFFF' }}>
                        <div className="font-black text-[28px] leading-none tracking-[-0.03em]">
                          {summary.hasData ? (
                            <AnimatedCounter value={summary.uniqueSongs} />
                          ) : (
                            display.displayedTopArtists.length
                          )}
                        </div>
                        <div className="text-[9.5px] font-black uppercase tracking-[0.1em] mt-1.5 opacity-85">
                          {summary.hasData ? 'Songs' : 'Top Artists'}
                        </div>
                      </div>
                      <div className="p-3 rounded-2xl" style={{ backgroundColor: '#FF4A22', color: '#121212' }}>
                        <div className="font-black text-[28px] leading-none tracking-[-0.03em]">
                          {summary.hasData ? (
                            <AnimatedCounter value={summary.uniqueArtists} />
                          ) : (
                            summary.activeDays || '4w'
                          )}
                        </div>
                        <div className="text-[9.5px] font-black uppercase tracking-[0.1em] mt-1.5 opacity-85">
                          {summary.hasData ? 'Artists' : 'Window'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-bold pt-1" style={{ color: theme.muted }}>
                      <span className="truncate">{syncNote || sourceCaption}</span>
                      <span className="shrink-0 ml-2 font-black uppercase" style={{ color: '#FFD22E' }}>
                        {summary.hasData ? summary.personality.title : (display.topGenre || 'Swipe →')}
                      </span>
                    </div>
                  </>
                )}
              </motion.div>
            )}

            {/* SLIDE 1: TOP SONGS (FULL-BLEED SPOTIFY GREEN + STARK BLACK) */}
            {slideIdx === 1 && (
              <motion.div
                key={`s1-${selectedMonth}-${display.useSpotifyRanking}`}
                initial={{ opacity: 0, x: 22 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -22 }}
                transition={{ duration: 0.22 }}
                className="relative z-10 flex-1 flex flex-col space-y-3.5"
              >
                <div className="space-y-1">
                  <h4 className="font-black text-[42px] leading-[0.9] tracking-[-0.04em] uppercase text-black">
                    Top Songs
                  </h4>
                  <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                    <p className="text-[12px] font-bold text-black/75">
                      {display.useSpotifyRanking
                        ? 'Your heaviest rotation on Spotify'
                        : `Most played in ${summary.monthLabel}`}
                    </p>
                    {rankToggle}
                  </div>
                </div>

                {display.displayedTopSongs.length === 0 ? (
                  <div
                    className="my-auto p-6 rounded-2xl text-center text-xs font-bold"
                    style={{ backgroundColor: 'rgba(0,0,0,0.1)', color: '#000000' }}
                  >
                    Connect Spotify or play a song to fill your Top 5 chart!
                  </div>
                ) : (
                  <div className="space-y-2.5 flex-1">
                    {/* #1 Hero Song Card */}
                    {display.displayedTopSongs[0] && (
                      <div
                        className="p-3.5 rounded-2xl flex items-center gap-3.5"
                        style={{ backgroundColor: '#000000', color: '#FFFFFF' }}
                      >
                        <CoverSquare
                          art={display.displayedTopSongs[0].albumArt}
                          title={display.displayedTopSongs[0].title}
                          size="lg"
                          accent="#FFD22E"
                          bg="#2E22D8"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <span className="inline-block px-2 py-0.5 rounded bg-[#1ED760] text-[#000000] text-[9.5px] font-black uppercase tracking-[0.12em]">
                            #1 Song
                          </span>
                          <div className="font-black text-[22px] leading-[1.05] tracking-[-0.02em] truncate text-white">
                            {display.displayedTopSongs[0].title}
                          </div>
                          <div className="text-xs font-semibold truncate text-white/75">
                            {display.displayedTopSongs[0].artist}
                          </div>
                          <div className="text-[11px] font-black" style={{ color: '#FFD22E' }}>
                            {display.displayedTopSongs[0].fromSpotify
                              ? 'Your #1 on Spotify'
                              : `${display.displayedTopSongs[0].plays} ${display.displayedTopSongs[0].plays === 1 ? 'play' : 'plays'}${display.displayedTopSongs[0].minutes > 0 ? ` · ${display.displayedTopSongs[0].minutes} min` : ''}`}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* #2 - #5 Oversized Editorial List */}
                    <div>
                      {display.displayedTopSongs.slice(1).map((s, idx) => {
                        const pct = s.fromSpotify
                          ? Math.max(25, 92 - idx * 18)
                          : Math.max(18, Math.round(((s.plays || 0) / topSongPlays) * 100));
                        return (
                          <div
                            key={s.key}
                            className="py-2.5 flex items-center gap-3"
                            style={{ borderTop: idx > 0 ? '1px solid rgba(0,0,0,0.16)' : 'none' }}
                          >
                            <span className="w-7 font-black text-[28px] leading-none tracking-[-0.04em] text-black shrink-0 tabular-nums">
                              {idx + 2}
                            </span>
                            <CoverSquare
                              art={s.albumArt}
                              title={s.title}
                              size="sm"
                              bg="#000000"
                              ink="#1ED760"
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="font-black text-[13.5px] leading-tight text-black truncate">
                                {s.title}
                              </div>
                              <div className="text-[11px] font-bold text-black/68 truncate">
                                {s.artist}
                              </div>
                              <div className="h-1.5 rounded-full bg-black/15 overflow-hidden">
                                <div className="h-full rounded-full bg-black" style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                            <div className="text-right shrink-0 pl-1">
                              {s.fromSpotify ? (
                                <span className="text-[10px] font-black uppercase text-black/75">#{idx + 2}</span>
                              ) : (
                                <span className="font-black text-sm text-black tabular-nums">{s.plays}×</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* SLIDE 2: TOP ARTISTS (ROYAL ELECTRIC INDIGO + SOLAR YELLOW) */}
            {slideIdx === 2 && (
              <motion.div
                key={`s2-${selectedMonth}-${display.useSpotifyRanking}`}
                initial={{ opacity: 0, x: 22 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -22 }}
                transition={{ duration: 0.22 }}
                className="relative z-10 flex-1 flex flex-col space-y-4"
              >
                <div className="space-y-1">
                  <h4 className="font-black text-[42px] leading-[0.9] tracking-[-0.04em] uppercase text-white">
                    Top Artists
                  </h4>
                  <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                    <p className="text-[12px] font-bold text-white/80">
                      {display.useSpotifyRanking
                        ? 'Who ran your Spotify speakers'
                        : 'Who powered your sessions'}
                    </p>
                    {rankToggle}
                  </div>
                </div>

                {display.displayedTopArtists.length === 0 ? (
                  <div
                    className="my-auto p-6 rounded-2xl text-center text-xs font-bold"
                    style={{ backgroundColor: 'rgba(0,0,0,0.22)', color: '#FFFFFF' }}
                  >
                    Your top artists appear here once Spotify syncs or music plays.
                  </div>
                ) : (
                  <>
                    {/* #1 Artist Big Portrait Spotlight */}
                    <div
                      className="p-4 rounded-2xl flex items-center gap-4"
                      style={{ backgroundColor: '#FFD22E', color: '#000000' }}
                    >
                      <div
                        className="w-[74px] h-[74px] rounded-full overflow-hidden shrink-0 flex items-center justify-center font-black text-3xl"
                        style={{ backgroundColor: '#121212', color: '#1ED760', boxShadow: '0 0 0 4px #121212' }}
                      >
                        {display.displayedTopArtists[0].image ? (
                          <img
                            src={display.displayedTopArtists[0].image}
                            alt={display.displayedTopArtists[0].name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (display.displayedTopArtists[0].name || 'A').slice(0, 1).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-black uppercase tracking-[0.14em] opacity-75">
                          #1 Artist
                        </div>
                        <div className="font-black text-[26px] leading-[1.0] tracking-[-0.03em] truncate mt-0.5">
                          {display.displayedTopArtists[0].name}
                        </div>
                        <div className="text-[11.5px] font-extrabold opacity-80 truncate mt-1">
                          {display.displayedTopArtists[0].fromSpotify
                            ? (display.displayedTopArtists[0].genres?.length > 0
                                ? display.displayedTopArtists[0].genres.join(' · ')
                                : 'Top Artist this month')
                            : `${display.displayedTopArtists[0].plays} ${display.displayedTopArtists[0].plays === 1 ? 'play' : 'plays'}${display.displayedTopArtists[0].minutes > 0 ? ` · ${display.displayedTopArtists[0].minutes}m` : ''}`}
                        </div>
                      </div>
                    </div>

                    {/* Flat Color-Block Ranked Bars */}
                    <div className="space-y-3 pt-1">
                      {display.displayedTopArtists.map((a, idx) => (
                        <div key={a.key} className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[13px]">
                            <span className="font-black text-white truncate">
                              <span
                                className="inline-block w-5 tabular-nums font-black"
                                style={{ color: ARTIST_BAR_COLORS[idx % ARTIST_BAR_COLORS.length] }}
                              >
                                {idx + 1}
                              </span>
                              {a.name}
                            </span>
                            <span className="text-[10.5px] font-bold text-white/80 shrink-0 capitalize">
                              {a.fromSpotify
                                ? (a.genres?.[0] || `#${idx + 1}`)
                                : `${a.plays}×${a.minutes > 0 ? ` · ${a.minutes}m` : ''}`}
                            </span>
                          </div>
                          <div className="w-full h-3 rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(0,0,0,0.28)' }}>
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${a.sharePct}%` }}
                              transition={{ ...FLUTTER_SPRING, delay: idx * 0.06 }}
                              className="h-full rounded-full"
                              style={{ backgroundColor: ARTIST_BAR_COLORS[idx % ARTIST_BAR_COLORS.length] }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </motion.div>
            )}

            {/* SLIDE 3: LISTENING PERSONALITY & RHYTHM (HOT CORAL + JET BLACK) */}
            {slideIdx === 3 && (
              <motion.div
                key={`s3-${selectedMonth}`}
                initial={{ opacity: 0, x: 22 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -22 }}
                transition={{ duration: 0.22 }}
                className="relative z-10 flex-1 flex flex-col space-y-3.5"
              >
                <div className="pt-1 space-y-1.5">
                  <span
                    className="inline-block px-2.5 py-1 rounded-full text-[9.5px] font-black uppercase tracking-[0.14em]"
                    style={{ backgroundColor: '#121212', color: '#FFE45E' }}
                  >
                    Your Sound Personality
                  </span>
                  <h4 className="font-black text-[42px] leading-[0.9] tracking-[-0.04em] uppercase text-[#121212]">
                    {summary.hasData
                      ? summary.personality.title
                      : (display.topGenre || 'Steady Listener')}
                  </h4>
                  <p className="text-[12.5px] font-bold leading-snug text-[#121212]/80 max-w-[320px]">
                    {summary.hasData
                      ? summary.personality.tagline
                      : 'Keep Spotify running while TRIBE is open to map your peak hours and biggest listening days.'}
                  </p>
                </div>

                {/* Peak Time & Biggest Day */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3.5 rounded-2xl space-y-1" style={{ backgroundColor: '#121212', color: '#FFFFFF' }}>
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.1em]" style={{ color: '#FFE45E' }}>
                      <Clock className="w-3.5 h-3.5" /> Peak Hours
                    </div>
                    <div className="font-black text-[19px] leading-tight uppercase">
                      {summary.peakTime.label}
                    </div>
                    <div className="text-[10.5px] font-bold text-white/65">{summary.peakTime.range}</div>
                  </div>

                  <div className="p-3.5 rounded-2xl space-y-1" style={{ backgroundColor: '#FFE45E', color: '#121212' }}>
                    <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-[0.1em] opacity-80">
                      <Calendar className="w-3.5 h-3.5" /> Biggest Day
                    </div>
                    <div className="font-black text-[19px] leading-tight uppercase">
                      {summary.peakDay ? summary.peakDay.label : '—'}
                    </div>
                    <div className="text-[10.5px] font-bold opacity-75">
                      {summary.peakDay
                        ? `${summary.peakDay.plays} ${summary.peakDay.plays === 1 ? 'song' : 'songs'} · ${summary.peakDay.minutes}m`
                        : 'Play to unlock'}
                    </div>
                  </div>
                </div>

                {/* Crisp Flat Equalizer Chart */}
                <div className="p-4 rounded-2xl space-y-2.5 flex-1 flex flex-col justify-between" style={{ backgroundColor: 'rgba(18,18,18,0.14)' }}>
                  <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-[0.06em] text-[#121212]">
                    <span>Daily Rhythm</span>
                    <span>
                      {summary.activeDays} active {summary.activeDays === 1 ? 'day' : 'days'}
                    </span>
                  </div>
                  {summary.dailyBars.length > 0 ? (
                    <>
                      <div className="flex items-end gap-1.5 h-28 pt-2">
                        {summary.dailyBars.map((bar) => {
                          const isPeak = summary.peakDay && bar.date === summary.peakDay.date;
                          return (
                            <div
                              key={bar.date}
                              className="flex-1 flex flex-col items-center gap-1 h-full justify-end"
                              title={`${bar.label}: ${bar.plays} songs (${bar.minutes}m)`}
                            >
                              <motion.div
                                initial={{ height: 0 }}
                                animate={{ height: `${bar.heightPct}%` }}
                                transition={FLUTTER_SPRING}
                                className="w-full rounded-t-md"
                                style={{ backgroundColor: isPeak ? '#FFE45E' : '#121212' }}
                              />
                            </div>
                          );
                        })}
                      </div>
                      {summary.dailyBars.length >= 2 && (
                        <div className="flex items-center justify-between text-[10px] font-black text-[#121212]/70">
                          <span>{summary.dailyBars[0].label}</span>
                          <span>{summary.dailyBars[summary.dailyBars.length - 1].label}</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="my-auto text-center text-xs font-bold text-[#121212]/75 py-6">
                      Daily listening bars build automatically each day you play Spotify.
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* SLIDE 4: CLASSIC TWO-COLUMN WRAPPED SHARE CARD */}
            {slideIdx === 4 && (
              <motion.div
                key={`s4-${selectedMonth}`}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.22 }}
                className="relative z-10 flex-1 flex flex-col justify-between space-y-3 my-auto"
              >
                {/* Classic Two-Column Spotify Wrapped Card */}
                <div
                  className="rounded-3xl p-4 space-y-3.5 relative overflow-hidden"
                  style={{
                    backgroundColor: '#181818',
                    border: '2px solid #1ED760',
                    boxShadow: '0 16px 40px rgba(0,0,0,0.45)'
                  }}
                >
                  {/* Top Bar Accent Stripes */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-black uppercase tracking-[0.14em]" style={{ color: '#1ED760' }}>
                        TRIBE · {summary.shortLabel}
                      </div>
                      <div className="font-black text-2xl leading-[1.0] tracking-[-0.03em] text-white truncate mt-1">
                        {cleanAthlete.toLowerCase() !== 'athlete' ? `${cleanAthlete}’s Wrapped` : 'Monthly Wrapped'}
                      </div>
                    </div>
                    <CoverSquare
                      art={display.posterTopSong?.albumArt || display.posterTopArtist?.image}
                      title={display.posterTopSong?.title || display.posterTopArtist?.name}
                      size="md"
                      accent="#FFD22E"
                      bg="#2E22D8"
                    />
                  </div>

                  {/* Two-Column Top Artists | Top Songs */}
                  <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-white/12">
                    <div className="space-y-1.5 min-w-0">
                      <div className="text-[10px] font-black uppercase tracking-[0.1em] text-white/65">
                        Top Artists
                      </div>
                      {[0, 1, 2, 3, 4].map((i) => {
                        const a = display.displayedTopArtists[i];
                        return (
                          <div key={`pa-${i}`} className="flex items-baseline gap-1.5 text-[11.5px] min-w-0">
                            <span className="font-black tabular-nums shrink-0" style={{ color: '#1ED760' }}>
                              {i + 1}
                            </span>
                            <span className={`font-bold truncate ${a ? 'text-white' : 'text-white/25'}`}>
                              {a?.name || '—'}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-1.5 min-w-0">
                      <div className="text-[10px] font-black uppercase tracking-[0.1em] text-white/65">
                        Top Songs
                      </div>
                      {[0, 1, 2, 3, 4].map((i) => {
                        const s = display.displayedTopSongs[i];
                        return (
                          <div key={`ps-${i}`} className="flex items-baseline gap-1.5 text-[11.5px] min-w-0">
                            <span className="font-black tabular-nums shrink-0" style={{ color: '#FF4A22' }}>
                              {i + 1}
                            </span>
                            <span className={`font-bold truncate ${s ? 'text-white' : 'text-white/25'}`}>
                              {s?.title || '—'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Bottom Stats Strip */}
                  <div className="grid grid-cols-2 gap-3 pt-2.5 border-t border-white/12">
                    <div>
                      <div className="text-[9.5px] font-black uppercase tracking-[0.12em] text-white/55">
                        {summary.hasData ? 'Listening Time' : 'Top Sound'}
                      </div>
                      <div className="font-black text-2xl leading-tight tracking-[-0.03em] truncate" style={{ color: '#1ED760' }}>
                        {summary.hasData
                          ? summary.durationLabel
                          : (display.topGenre || `${display.displayedTopSongs.length} top`)}
                      </div>
                    </div>
                    <div className="text-right min-w-0">
                      <div className="text-[9.5px] font-black uppercase tracking-[0.12em] text-white/55">
                        Top Vibe
                      </div>
                      <div className="font-black text-[13px] leading-[1.15] uppercase mt-1 break-words" style={{ color: '#FFD22E' }}>
                        {summary.personality.title}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={savingPoster}
                    onClick={handleSavePosterPng}
                    className="py-3 px-3 rounded-full font-black text-[12px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-transform active:scale-95 disabled:opacity-60"
                    style={{ backgroundColor: '#1ED760', color: '#000000' }}
                  >
                    <Download className="w-4 h-4 stroke-[2.5]" />
                    <span>{savingPoster ? 'Saving…' : 'Save Card'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleShare}
                    className="py-3 px-3 rounded-full font-black text-[12px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-transform active:scale-95"
                    style={{ backgroundColor: '#FFFFFF', color: '#000000' }}
                  >
                    {copied ? <Check className="w-4 h-4 stroke-[3]" /> : <Share2 className="w-4 h-4 stroke-[2.5]" />}
                    <span>{copied ? 'Copied!' : 'Share'}</span>
                  </button>
                </div>

                <label
                  className="w-full py-2.5 px-3 rounded-full text-[11px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-opacity hover:opacity-90"
                  style={{ backgroundColor: 'rgba(255,255,255,0.1)', color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.16)' }}
                >
                  <Upload className="w-3.5 h-3.5" style={{ color: '#1ED760' }} />
                  <span>Add Full Spotify History</span>
                  <input
                    key={importInputKey}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportSpotifyFile}
                    className="sr-only"
                  />
                </label>

                <p className="text-[10px] text-white/50 text-center leading-snug px-2">
                  {syncNote || 'Spotify shares your recent top chart & last 50 plays automatically. Add your downloaded Spotify history file anytime for a full-month total.'}
                </p>

                {summary.hasData && (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="w-full py-1 text-[10.5px] font-bold text-white/45 hover:text-[#FF4A22] flex items-center justify-center gap-1 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" /> Reset {summary.shortLabel} stats
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Prev / Next Controls */}
        <div
          className="relative z-20 px-4 py-3 flex items-center justify-between gap-2"
          style={{ borderTop: `1px solid ${theme.border}` }}
        >
          <button
            type="button"
            disabled={slideIdx === 0}
            onClick={goPrev}
            className="px-3 py-2 rounded-full text-xs font-black disabled:opacity-30 flex items-center gap-1 transition-opacity"
            style={{ backgroundColor: theme.surface, color: theme.ink }}
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>

          <div className="flex items-center gap-1.5">
            {SLIDE_LABELS.map((l, i) => (
              <button
                key={l}
                type="button"
                aria-label={`Go to ${l}`}
                onClick={() => {
                  setIsAutoPlaying(false);
                  setSlideIdx(i);
                }}
                className="h-1.5 rounded-full transition-all"
                style={{
                  width: i === slideIdx ? '20px' : '6px',
                  backgroundColor: i === slideIdx ? theme.barFill : theme.trackBg
                }}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={goNext}
            className="px-4 py-2 rounded-full text-xs font-black uppercase tracking-wider flex items-center gap-1 transition-transform active:scale-95"
            style={{ backgroundColor: theme.accent, color: theme.accentInk }}
          >
            {slideIdx < SLIDE_COUNT - 1 ? (
              <>
                Next <ChevronRight className="w-4 h-4" />
              </>
            ) : (
              'Done'
            )}
          </button>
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
