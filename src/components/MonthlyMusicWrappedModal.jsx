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
  Trash2
} from 'lucide-react';
import {
  clearMonthStats,
  formatMonthlyWrappedShareText,
  getMonthKey,
  getMonthWrappedSummary,
  listAvailableMonths,
  loadMusicStats,
  saveMusicStats,
  MUSIC_STATS_EVENT
} from '../utils/musicStats';
import { showSunriseToast } from '../utils/celebrate';
import { FLUTTER_SPRING, FLUTTER_BOUNCE, AnimatedCounter } from './MotionPrimitives';
import ConfirmDialog from './ConfirmDialog';

const SLIDE_COUNT = 5;
const SLIDE_LABELS = ['Overview', 'Top Songs', 'Top Artists', 'Your Vibe', 'Share'];

export default function MonthlyMusicWrappedModal({
  isOpen,
  onClose,
  initialMonthKey = null,
  athleteName = 'Athlete'
}) {
  const [stats, setStats] = useState(() => loadMusicStats());
  const currentMonth = getMonthKey();
  const [selectedMonth, setSelectedMonth] = useState(initialMonthKey || currentMonth);
  const [slideIdx, setSlideIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const latest = loadMusicStats();
    setStats(latest);
    setSelectedMonth(initialMonthKey || currentMonth);
    setSlideIdx(0);
    setCopied(false);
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

  const barColors = [
    'bg-[#ff5a1f]',
    'bg-[#1DB954]',
    'bg-[#0e9f8f]',
    'bg-[#f59e0b]',
    'bg-rose-500'
  ];

  const modal = (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={onClose}
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-[#16151a]/75 backdrop-blur-md"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={FLUTTER_SPRING}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white border border-[#efe8dc] shadow-2xl overflow-hidden flex flex-col max-h-[88dvh]"
      >
        {/* Top Story Progress Bars + Header */}
        <div className="p-4 pb-3 space-y-3 border-b border-[#efe8dc] bg-gradient-to-br from-[#ff5a1f]/12 via-transparent to-[#1DB954]/10">
          <div className="grid grid-cols-5 gap-1.5" role="tablist" aria-label="Wrapped slides">
            {SLIDE_LABELS.map((label, idx) => (
              <button
                key={label}
                type="button"
                role="tab"
                aria-selected={slideIdx === idx}
                aria-label={label}
                onClick={() => setSlideIdx(idx)}
                className="h-1.5 rounded-full bg-[#e8e0d2] overflow-hidden focus:outline-none"
              >
                <motion.div
                  initial={false}
                  animate={{ width: idx <= slideIdx ? '100%' : '0%' }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-[#ff5a1f] to-[#1DB954]"
                />
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <motion.div
                animate={{ rotate: [0, 8, -8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="w-9 h-9 rounded-2xl bg-[#1DB954] text-white flex items-center justify-center shrink-0 shadow-md shadow-[#1DB954]/25"
              >
                <Disc3 className="w-5 h-5" />
              </motion.div>
              <div className="min-w-0">
                <h3 className="font-condensed font-black text-lg text-[#16151a] uppercase tracking-wider leading-none">
                  Monthly Wrapped
                </h3>
                <p className="text-[11px] font-bold text-[#8a8578] mt-0.5 truncate">
                  {summary.monthLabel} · {SLIDE_LABELS[slideIdx]}
                </p>
              </div>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              aria-label="Close Monthly Wrapped"
              className="w-8 h-8 rounded-full bg-[#faf5ee] hover:bg-[#efe8dc] text-[#4a463d] hover:text-[#16151a] flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </motion.button>
          </div>

          {/* Month Selector Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {months.map((mk) => {
              const active = mk === selectedMonth;
              const short = mk === currentMonth ? `This Month (${mk.slice(5)}/${mk.slice(2, 4)})` : mk;
              return (
                <button
                  key={mk}
                  type="button"
                  onClick={() => {
                    setSelectedMonth(mk);
                    setSlideIdx(0);
                  }}
                  className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold whitespace-nowrap transition-colors border shrink-0 ${
                    active
                      ? 'bg-[#ff5a1f] border-[#ff5a1f] text-white'
                      : 'bg-white border-[#efe8dc] text-[#4a463d] hover:border-[#ff5a1f]/50'
                  }`}
                >
                  {short}
                </button>
              );
            })}
          </div>
        </div>

        {/* Slide Stage */}
        <div className="flex-1 overflow-y-auto p-5 no-scrollbar min-h-[300px]">
          <AnimatePresence mode="wait">
            {/* SLIDE 0: OVERVIEW */}
            {slideIdx === 0 && (
              <motion.div
                key={`s0-${selectedMonth}`}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22 }}
                className="space-y-4"
              >
                {!summary.hasData ? (
                  <div className="text-center py-8 px-3 space-y-3">
                    <motion.div
                      animate={{ scale: [1, 1.08, 1] }}
                      transition={{ duration: 2.8, repeat: Infinity }}
                      className="w-16 h-16 mx-auto rounded-3xl bg-[#1DB954]/15 text-[#1DB954] flex items-center justify-center"
                    >
                      <Music className="w-8 h-8" />
                    </motion.div>
                    <h4 className="font-condensed font-black text-2xl text-[#16151a] uppercase tracking-wider">
                      Press Play to Begin
                    </h4>
                    <p className="text-xs text-[#8a8578] leading-relaxed max-w-[270px] mx-auto">
                      No songs tracked in <strong className="text-[#16151a]">{summary.monthLabel}</strong> yet. Play music on Spotify while TRIBE is open and your real listening stats build automatically every month!
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="p-5 rounded-3xl bg-gradient-to-br from-[#ff5a1f] via-[#ff7038] to-[#f59e0b] text-white shadow-lg shadow-[#ff5a1f]/25 space-y-1 text-center">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-wider">
                        <Sparkles className="w-3 h-3" /> {summary.monthLabel}
                      </span>
                      <div className="font-condensed font-black text-5xl tracking-tight leading-none pt-1">
                        {summary.durationLabel}
                      </div>
                      <p className="text-xs text-white/90 font-semibold">
                        real listening time tracked
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="p-3 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] text-center space-y-1">
                        <Music className="w-4 h-4 mx-auto text-[#1DB954]" />
                        <div className="font-condensed font-black text-2xl text-[#16151a] leading-none">
                          <AnimatedCounter value={summary.totalPlays} />
                        </div>
                        <div className="text-[10px] font-bold text-[#8a8578]">
                          {summary.totalPlays === 1 ? 'Song' : 'Songs'}
                        </div>
                      </div>

                      <div className="p-3 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] text-center space-y-1">
                        <Disc3 className="w-4 h-4 mx-auto text-[#ff5a1f]" />
                        <div className="font-condensed font-black text-2xl text-[#16151a] leading-none">
                          <AnimatedCounter value={summary.uniqueSongs} />
                        </div>
                        <div className="text-[10px] font-bold text-[#8a8578]">Unique</div>
                      </div>

                      <div className="p-3 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] text-center space-y-1">
                        <Users className="w-4 h-4 mx-auto text-[#0e9f8f]" />
                        <div className="font-condensed font-black text-2xl text-[#16151a] leading-none">
                          <AnimatedCounter value={summary.uniqueArtists} />
                        </div>
                        <div className="text-[10px] font-bold text-[#8a8578]">Artists</div>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-[10px] uppercase font-bold text-[#0e9f8f]">Your Monthly Vibe</div>
                        <div className="text-sm font-black text-[#16151a]">{summary.personality.title}</div>
                      </div>
                      <Sparkles className="w-5 h-5 text-[#ff5a1f] shrink-0" />
                    </div>
                  </>
                )}
              </motion.div>
            )}

            {/* SLIDE 1: TOP SONGS */}
            {slideIdx === 1 && (
              <motion.div
                key={`s1-${selectedMonth}`}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22 }}
                className="space-y-3"
              >
                <div className="text-center pb-1">
                  <h4 className="font-condensed font-black text-2xl text-[#16151a] uppercase tracking-wider">
                    Your Top Songs
                  </h4>
                  <p className="text-xs text-[#8a8578]">Most played tracks in {summary.monthLabel}</p>
                </div>

                {summary.topSongs.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] text-center text-xs text-[#8a8578]">
                    Listen to a song on Spotify to unlock your Top 5 leaderboard!
                  </div>
                ) : (
                  <div className="space-y-2">
                    {summary.topSongs.map((s, idx) => (
                      <motion.div
                        key={s.key}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ ...FLUTTER_SPRING, delay: idx * 0.05 }}
                        className="p-2.5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] flex items-center gap-3"
                      >
                        <span
                          className={`w-6 h-6 rounded-full text-xs font-black flex items-center justify-center shrink-0 ${
                            idx === 0 ? 'bg-[#ff5a1f] text-white' : 'bg-white border border-[#efe8dc] text-[#4a463d]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        {s.albumArt ? (
                          <img
                            src={s.albumArt}
                            alt={s.title}
                            className="w-10 h-10 rounded-xl object-cover shrink-0 border border-[#efe8dc]"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-[#1DB954]/15 text-[#1DB954] flex items-center justify-center shrink-0">
                            <Music className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-extrabold text-[#16151a] truncate">{s.title}</div>
                          <div className="text-[11px] text-[#8a8578] truncate">{s.artist}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-black text-[#ff5a1f]">
                            {s.plays}×
                          </div>
                          <div className="text-[10px] text-[#8a8578]">
                            {s.minutes > 0 ? `${s.minutes}m` : '<1m'}
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* SLIDE 2: TOP ARTISTS */}
            {slideIdx === 2 && (
              <motion.div
                key={`s2-${selectedMonth}`}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22 }}
                className="space-y-3"
              >
                <div className="text-center pb-1">
                  <h4 className="font-condensed font-black text-2xl text-[#16151a] uppercase tracking-wider">
                    Top Artists
                  </h4>
                  <p className="text-xs text-[#8a8578]">Who carried your workouts this month</p>
                </div>

                {summary.topArtists.length === 0 ? (
                  <div className="p-6 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] text-center text-xs text-[#8a8578]">
                    Your top artists appear here once songs start playing.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {summary.topArtists.map((a, idx) => (
                      <motion.div
                        key={a.key}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ ...FLUTTER_SPRING, delay: idx * 0.06 }}
                        className="space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-extrabold text-[#16151a] truncate">
                            #{idx + 1} {a.name}
                          </span>
                          <span className="text-[11px] text-[#8a8578] shrink-0">
                            {a.plays} {a.plays === 1 ? 'play' : 'plays'}{a.minutes > 0 ? ` · ${a.minutes}m` : ''}
                          </span>
                        </div>
                        <div className="w-full h-2.5 rounded-full bg-[#faf5ee] border border-[#efe8dc] overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${a.sharePct}%` }}
                            transition={{ ...FLUTTER_SPRING, delay: idx * 0.06 }}
                            className={`h-full rounded-full ${barColors[idx % barColors.length]}`}
                          />
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}

            {/* SLIDE 3: YOUR VIBE & PEAK DAY */}
            {slideIdx === 3 && (
              <motion.div
                key={`s3-${selectedMonth}`}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22 }}
                className="space-y-3.5"
              >
                <div className="p-4 rounded-3xl bg-gradient-to-br from-[#0e9f8f] to-[#1DB954] text-white text-center space-y-1.5 shadow-md">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-white/85">
                    Listening Personality
                  </span>
                  <h4 className="font-condensed font-black text-3xl uppercase tracking-wider leading-none">
                    {summary.personality.title}
                  </h4>
                  <p className="text-xs text-white/90 leading-snug max-w-[270px] mx-auto">
                    {summary.personality.tagline}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-3 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#ff5a1f]">
                      <Clock className="w-3.5 h-3.5" /> Peak Time
                    </div>
                    <div className="text-sm font-black text-[#16151a] leading-tight">
                      {summary.peakTime.label}
                    </div>
                    <div className="text-[10px] text-[#8a8578]">{summary.peakTime.range}</div>
                  </div>

                  <div className="p-3 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] space-y-1">
                    <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase text-[#0e9f8f]">
                      <Calendar className="w-3.5 h-3.5" /> Biggest Day
                    </div>
                    <div className="text-sm font-black text-[#16151a] leading-tight">
                      {summary.peakDay ? summary.peakDay.label : '—'}
                    </div>
                    <div className="text-[10px] text-[#8a8578]">
                      {summary.peakDay
                        ? `${summary.peakDay.plays} ${summary.peakDay.plays === 1 ? 'song' : 'songs'} · ${summary.peakDay.minutes}m`
                        : 'No days yet'}
                    </div>
                  </div>
                </div>

                {summary.dailyBars.length > 0 && (
                  <div className="p-3.5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#16151a]">
                      <span className="flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-[#ff5a1f]" /> Daily Rhythm
                      </span>
                      <span className="text-[10px] text-[#8a8578]">
                        {summary.activeDays} active {summary.activeDays === 1 ? 'day' : 'days'}
                      </span>
                    </div>
                    <div className="flex items-end gap-1.5 h-20 pt-2">
                      {summary.dailyBars.map((bar) => (
                        <div key={bar.date} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                          <div
                            title={`${bar.label}: ${bar.plays} songs (${bar.minutes}m)`}
                            className="w-full rounded-t-md bg-gradient-to-t from-[#ff5a1f] to-[#ffd23f] transition-all duration-500"
                            style={{ height: `${bar.heightPct}%` }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* SLIDE 4: SHAREABLE SUMMARY */}
            {slideIdx === 4 && (
              <motion.div
                key={`s4-${selectedMonth}`}
                initial={{ opacity: 0, x: 18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -18 }}
                transition={{ duration: 0.22 }}
                className="space-y-4"
              >
                <div className="p-5 rounded-3xl bg-gradient-to-br from-[#16151a] via-[#262129] to-[#ff5a1f] text-white space-y-3 shadow-xl">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-widest text-white/75">
                    <span>TRIBE Wrapped</span>
                    <span>{summary.shortLabel}</span>
                  </div>

                  <div>
                    <div className="font-condensed font-black text-4xl leading-none">
                      {summary.durationLabel}
                    </div>
                    <div className="text-xs text-white/85 mt-0.5">
                      {summary.totalPlays} {summary.totalPlays === 1 ? 'song' : 'songs'} · {summary.uniqueArtists} {summary.uniqueArtists === 1 ? 'artist' : 'artists'}
                    </div>
                  </div>

                  {summary.topSongs.length > 0 && (
                    <div className="pt-2 border-t border-white/15 space-y-1">
                      <div className="text-[10px] uppercase font-bold text-[#ffd23f]">#1 Song</div>
                      <div className="text-sm font-black truncate">{summary.topSongs[0].title}</div>
                      <div className="text-xs text-white/80 truncate">{summary.topSongs[0].artist}</div>
                    </div>
                  )}

                  <div className="pt-1 flex items-center justify-between text-[11px] font-bold">
                    <span className="text-[#34d399]">{summary.personality.title}</span>
                    <span className="text-white/70">{summary.peakTime.label}</span>
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  transition={FLUTTER_BOUNCE}
                  onClick={handleShare}
                  className="sunrise-btn tribe-interactive-shimmer w-full py-3 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Share2 className="w-4 h-4" />}
                  <span>{copied ? 'Copied to Share!' : 'Share My Wrapped'}</span>
                </motion.button>

                {summary.hasData && (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="w-full py-2 text-[11px] font-bold text-[#8a8578] hover:text-rose-500 flex items-center justify-center gap-1 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" /> Reset {summary.shortLabel} stats
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Bottom Prev / Next Controls */}
        <div className="px-4 py-3 bg-[#faf5ee] border-t border-[#efe8dc] flex items-center justify-between gap-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            disabled={slideIdx === 0}
            onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
            className="px-3 py-2 rounded-xl bg-white border border-[#efe8dc] text-xs font-bold text-[#16151a] disabled:opacity-40 flex items-center gap-1"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </motion.button>

          <span className="text-[11px] font-bold text-[#8a8578]">
            {slideIdx + 1} / {SLIDE_COUNT}
          </span>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            onClick={() =>
              slideIdx < SLIDE_COUNT - 1 ? setSlideIdx((i) => i + 1) : onClose?.()
            }
            className="px-3.5 py-2 rounded-xl bg-[#ff5a1f] text-white text-xs font-bold flex items-center gap-1 shadow-sm"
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
