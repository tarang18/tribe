import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Flame,
  Award,
  Calendar,
  Trophy,
  Footprints,
  Utensils,
  Copy,
  Check,
  Download,
  TrendingUp,
  TrendingDown,
  X,
  HeartPulse,
  Moon,
  Watch,
  Share2
} from 'lucide-react';
import { EXERCISE_LIBRARY } from '../data/initialData';
import { kgToLbs } from '../utils/helpers';
import { getLocalDateString } from '../utils/dateUtils';
import {
  buildWeeklySummaryText,
  buildWorkoutsCsv,
  computeAdherenceStats,
  computeMilestones,
  computeTopPRs,
  computeTrainingStreaks,
  computeWeeklyVolume
} from '../utils/analyticsMetrics';
import { computeWatchReadiness } from '../utils/watchReadiness';
import { computeMuscleRecovery } from '../utils/muscleRecovery';
import {
  computeExerciseStrengthHistory,
  getLoggedExercisesSummary
} from '../utils/progressiveOverload';
import { renderTribeFlexPosterBlob } from '../utils/sharePoster';
import { showSunriseToast } from '../utils/celebrate';
import { useAppLanguage } from '../utils/i18n';

const MUSCLE_BY_ID = new Map(EXERCISE_LIBRARY.map((ex) => [ex.id, ex.muscle]));

export default function AnalyticsView({
  workoutLogs = [],
  weightLogs = [],
  personalRecords = {},
  stepLogs = [],
  todaySteps = null,
  nutritionLogs = [],
  nutritionToday = null,
  dailyStepGoal = 10000,
  dailyCalorieGoal = 2400,
  dailyProteinGoal = 120,
  athleteName = 'Athlete',
  appleWatchData = null,
  unitSystem = 'metric'
}) {
  const isMetric = unitSystem === 'metric';
  const { t } = useAppLanguage();
  const unitLabel = isMetric ? 'kg' : 'lbs';
  const convert = (kg) => (isMetric ? Math.round(kg) : Math.round(kgToLbs(kg)));

  const [selectedDayIso, setSelectedDayIso] = useState(null);
  const [selectedWeekIdx, setSelectedWeekIdx] = useState(7);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [selectedMuscleZone, setSelectedMuscleZone] = useState(null);
  const [selectedLiftKey, setSelectedLiftKey] = useState('');
  const [selectedLiftIdx, setSelectedLiftIdx] = useState(null);
  const [isGeneratingPoster, setIsGeneratingPoster] = useState(false);

  const recovery = useMemo(() => computeMuscleRecovery(workoutLogs), [workoutLogs]);
  const loggedExercises = useMemo(() => getLoggedExercisesSummary(workoutLogs), [workoutLogs]);
  const activeLiftKey = selectedLiftKey || loggedExercises[0]?.key || '';
  const liftHistory = useMemo(
    () => computeExerciseStrengthHistory(workoutLogs, activeLiftKey),
    [workoutLogs, activeLiftKey]
  );

  // Total volume all-time
  const totalVolumeAllTime = useMemo(
    () => workoutLogs.reduce((sum, wo) => sum + Number(wo.totalVolumeKg || 0), 0),
    [workoutLogs]
  );

  // Streaks & consistency
  const streaks = useMemo(
    () => computeTrainingStreaks(workoutLogs, weightLogs),
    [workoutLogs, weightLogs]
  );

  // 8-week rolling volume progression
  const weeklyVolume = useMemo(() => computeWeeklyVolume(workoutLogs, 8), [workoutLogs]);
  const maxWeeklyVol = Math.max(1, ...weeklyVolume.map((w) => w.volumeKg));
  const thisWeek = weeklyVolume[weeklyVolume.length - 1] || { volumeKg: 0, sessions: 0, durationMin: 0 };
  const prevWeek = weeklyVolume[weeklyVolume.length - 2] || { volumeKg: 0, sessions: 0, durationMin: 0 };
  const weekDeltaPct =
    prevWeek.volumeKg > 0
      ? Math.round(((thisWeek.volumeKg - prevWeek.volumeKg) / prevWeek.volumeKg) * 100)
      : null;

  // Top PRs
  const topPRs = useMemo(() => computeTopPRs(personalRecords, 6), [personalRecords]);

  // Step & Nutrition adherence
  const adherence = useMemo(
    () =>
      computeAdherenceStats({
        stepLogs,
        todaySteps,
        nutritionLogs,
        nutritionToday,
        dailyStepGoal,
        dailyCalorieGoal
      }),
    [stepLogs, todaySteps, nutritionLogs, nutritionToday, dailyStepGoal, dailyCalorieGoal]
  );

  // Real earned milestones & badges
  const milestones = useMemo(
    () =>
      computeMilestones({
        workoutLogs,
        weightLogs,
        personalRecords,
        stepLogs,
        todaySteps,
        nutritionLogs,
        nutritionToday,
        dailyProteinGoal
      }),
    [workoutLogs, weightLogs, personalRecords, stepLogs, todaySteps, nutritionLogs, nutritionToday, dailyProteinGoal]
  );
  const unlockedMilestonesCount = milestones.filter((m) => m.unlocked).length;

  // Muscle group frequency with EXERCISE_LIBRARY lookup fallback
  const muscleDistribution = useMemo(() => {
    const counts = { Chest: 0, Back: 0, Legs: 0, Shoulders: 0, Arms: 0, Core: 0, Cardio: 0 };
    workoutLogs.forEach((wo) => {
      (wo.exercises || []).forEach((ex) => {
        const muscle = ex.muscle || MUSCLE_BY_ID.get(ex.exerciseId) || 'Back';
        const doneSets = Array.isArray(ex.sets) ? ex.sets.filter((s) => s.completed).length : 0;
        const inc = Math.max(doneSets, 1);
        if (counts[muscle] !== undefined) {
          counts[muscle] += inc;
        } else {
          counts.Back += inc;
        }
      });
    });
    const maxVal = Math.max(1, ...Object.values(counts));
    return Object.entries(counts)
      .map(([name, count]) => ({
        name,
        count,
        pct: Math.round((count / maxVal) * 100)
      }))
      .sort((a, b) => b.count - a.count);
  }, [workoutLogs]);

  // Day lookup maps for heatmap + tap-to-inspect
  const dayLookup = useMemo(() => {
    const workoutsByDate = new Map();
    for (const w of workoutLogs) {
      if (!w?.date) continue;
      if (!workoutsByDate.has(w.date)) workoutsByDate.set(w.date, []);
      workoutsByDate.get(w.date).push(w);
    }
    const weightsByDate = new Map();
    for (const wl of weightLogs) {
      if (wl?.date) weightsByDate.set(wl.date, wl);
    }
    const stepsByDate = new Map();
    for (const s of stepLogs) {
      if (s?.date) stepsByDate.set(s.date, s.steps);
    }
    if (todaySteps?.date) {
      stepsByDate.set(todaySteps.date, Math.max(todaySteps.steps || 0, stepsByDate.get(todaySteps.date) || 0));
    }
    return { workoutsByDate, weightsByDate, stepsByDate };
  }, [workoutLogs, weightLogs, stepLogs, todaySteps]);

  const watchReadiness = useMemo(
    () => computeWatchReadiness(appleWatchData, todaySteps, dailyStepGoal),
    [appleWatchData, todaySteps, dailyStepGoal]
  );

  const last7DaysSteps = useMemo(() => {
    const out = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const iso = getLocalDateString(d);
      const steps = Number(dayLookup.stepsByDate.get(iso) || 0);
      out.push({
        iso,
        label: i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' }),
        steps
      });
    }
    return out;
  }, [dayLookup]);
  const maxStep7d = Math.max(dailyStepGoal || 10000, ...last7DaysSteps.map((s) => s.steps));

  // Generate 52 weeks (364 days) heatmap squares using local date strings (IST-safe!)
  const heatmapData = useMemo(() => {
    const squares = [];
    const today = new Date();
    const totalDays = 52 * 7;

    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = getLocalDateString(d);

      const hasWorkout = dayLookup.workoutsByDate.has(dateStr);
      const hasWeight = dayLookup.weightsByDate.has(dateStr);

      let intensity = 0;
      if (hasWorkout && hasWeight) intensity = 3;
      else if (hasWorkout) intensity = 2;
      else if (hasWeight) intensity = 1;

      squares.push({
        date: dateStr,
        intensity,
        hasWorkout,
        hasWeight
      });
    }
    return squares;
  }, [dayLookup]);

  const activeDayDetails = useMemo(() => {
    if (!selectedDayIso) return null;
    return {
      date: selectedDayIso,
      workouts: dayLookup.workoutsByDate.get(selectedDayIso) || [],
      weight: dayLookup.weightsByDate.get(selectedDayIso) || null,
      steps: dayLookup.stepsByDate.get(selectedDayIso) || 0
    };
  }, [selectedDayIso, dayLookup]);

  const activeWeek = weeklyVolume[selectedWeekIdx] || thisWeek;

  const handleCopySummary = async () => {
    const text = buildWeeklySummaryText({
      athleteName,
      streaks,
      thisWeek,
      adherence,
      topPR: topPRs[0] || null,
      unitLabel,
      formatWeight: convert
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      showSunriseToast('Weekly summary copied!');
      setTimeout(() => setCopiedSummary(false), 2000);
    } catch {
      showSunriseToast('Summary ready — clipboard unavailable');
    }
  };

  const handleShareFlexPoster = async () => {
    setIsGeneratingPoster(true);
    try {
      const top = topPRs[0];
      const isDarkNow =
        typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
      const readyShort =
        recovery.readyNow.length > 0
          ? recovery.readyNow
              .slice(0, 2)
              .map((z) => z.label.split(' ')[0])
              .join(' · ')
          : 'Rest day';
      const blob = await renderTribeFlexPosterBlob({
        athleteName,
        streakDays: streaks.currentStreak,
        bestStreak: streaks.bestStreak,
        totalWorkouts: workoutLogs.length,
        weeklyVolumeText: `${convert(thisWeek.volumeKg).toLocaleString()} ${unitLabel}`,
        topLiftText: top ? `${top.exerciseName.split(' ').slice(-2).join(' ')} ${convert(top.estimated1RM)}${unitLabel}` : 'Log lifts to unlock',
        readyMusclesText: readyShort,
        dateLabel: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        dark: isDarkNow
      });
      const file = new File([blob], `tribe_progress_${getLocalDateString()}.png`, { type: 'image/png' });
      if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: 'My TRIBE Progress', files: [file] });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        showSunriseToast('Progress card saved!');
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        showSunriseToast('Could not create share card right now.', 'error');
      }
    } finally {
      setIsGeneratingPoster(false);
    }
  };

  const handleExportCsv = () => {
    const csv = buildWorkoutsCsv(workoutLogs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tribe_workouts_${getLocalDateString()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showSunriseToast(`Saved ${workoutLogs.length} workouts to file!`);
  };

  return (
    <div className="space-y-5 pb-12">
      {/* Header + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl font-condensed font-black text-[#16151a] tracking-wider uppercase flex items-center gap-2.5">
            <BarChart3 className="w-8 h-8 text-[#ff5a1f]" />
            {t('progress_title')}
          </h1>
          <p className="text-xs text-[#8a8578] mt-0.5 font-sans">
            {t('progress_sub')}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleShareFlexPoster}
            disabled={isGeneratingPoster}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#ff5a1f] hover:bg-[#e84b12] disabled:opacity-60 text-white text-xs font-bold shadow-sm transition-colors"
          >
            <Share2 className="w-3.5 h-3.5" />
            {isGeneratingPoster ? 'Creating...' : 'Share Card'}
          </button>
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#efe8dc] hover:border-[#ff5a1f]/50 text-[#16151a] text-xs font-bold shadow-sm transition-colors"
          >
            {copiedSummary ? <Check className="w-3.5 h-3.5 text-[#0e9f8f]" /> : <Copy className="w-3.5 h-3.5 text-[#ff5a1f]" />}
            {copiedSummary ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={workoutLogs.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#16151a] hover:bg-[#2a2832] disabled:opacity-40 text-white text-xs font-bold shadow-sm transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#ffd23f]" />
            Export
          </button>
        </div>
      </div>

      {/* Stats Summary Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-[#efe8dc] shadow-md">
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8a8578] mb-1">Active Streak</div>
          <div className="text-3xl font-condensed font-black text-[#ff5a1f] flex items-baseline gap-1">
            {streaks.currentStreak}
            <span className="text-xs font-mono text-[#8a8578]">
              {streaks.currentStreak === 1 ? 'day' : 'days'}
            </span>
          </div>
          <div className="text-[11px] text-[#8a8578] font-mono mt-1 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-[#ff5a1f]" /> Best {streaks.bestStreak}d · {streaks.activeDays30d}/30d
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#efe8dc] shadow-md">
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8a8578] mb-1">All-Time Volume</div>
          <div className="text-3xl font-condensed font-black text-[#16151a] tabular-nums flex items-baseline gap-1">
            {convert(totalVolumeAllTime).toLocaleString()}
            <span className="text-xs font-mono text-[#8a8578]">{unitLabel}</span>
          </div>
          <div className="text-[11px] text-[#0e9f8f] font-mono font-bold mt-1 flex items-center gap-1">
            {weekDeltaPct !== null ? (
              <>
                {weekDeltaPct >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5 text-rose-500" />}
                <span className={weekDeltaPct >= 0 ? 'text-[#0e9f8f]' : 'text-rose-500'}>
                  {weekDeltaPct >= 0 ? '+' : ''}{weekDeltaPct}% vs last wk
                </span>
              </>
            ) : (
              <span>{unitLabel} moved</span>
            )}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#efe8dc] shadow-md">
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8a8578] mb-1">Total Workouts</div>
          <div className="text-3xl font-condensed font-black text-[#16151a] tabular-nums">{workoutLogs.length}</div>
          <div className="text-[11px] text-[#ff5a1f] font-mono font-bold mt-1 flex items-center gap-1">
            <Award className="w-3.5 h-3.5" /> Avg {workoutLogs.length > 0 ? Math.round(workoutLogs.reduce((s, w) => s + (w.durationMinutes || 0), 0) / workoutLogs.length) : 0} min
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#efe8dc] shadow-md">
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8a8578] mb-1">Weigh-Ins</div>
          <div className="text-3xl font-condensed font-black text-[#16151a] tabular-nums">{weightLogs.length}</div>
          <div className="text-[11px] text-[#8a8578] font-mono mt-1">
            {topPRs.length} tracked PR{topPRs.length === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      {/* Interactive Muscle Recovery Map */}
      {(() => {
        const z = recovery.zones;
        const inspected = selectedMuscleZone ? z[selectedMuscleZone] : null;
        const toggleZone = (id) => setSelectedMuscleZone((prev) => (prev === id ? null : id));
        const zoneStyle = (id) => ({
          fill: z[id]?.fill || 'rgba(14, 159, 143, 0.38)',
          stroke: z[id]?.stroke || '#0e9f8f',
          strokeWidth: selectedMuscleZone === id ? 3.2 : 1.3
        });

        return (
          <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-md space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#efe8dc]">
              <div>
                <h3 className="font-condensed font-black uppercase text-[#16151a] tracking-wider text-base">
                  Muscle Recovery Map
                </h3>
                <p className="text-[11px] text-[#8a8578]">
                  Tap any muscle group to see how fresh it feels from your last 7 days of training.
                </p>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-bold">
                <span className="inline-flex items-center gap-1 text-[#0e9f8f]">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: '#0e9f8f' }} /> Ready
                </span>
                <span className="inline-flex items-center gap-1 text-[#d97706]">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: '#d97706' }} /> Resting
                </span>
                <span className="inline-flex items-center gap-1 text-[#ff5a1f]">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: '#ff5a1f' }} /> Recovering
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-5 flex flex-col items-center">
                <div className="w-40 h-64 relative flex items-center justify-center">
                  <svg viewBox="0 0 200 350" className="w-full h-full select-none">
                    {/* Head */}
                    <circle cx="100" cy="30" r="20" style={{ fill: 'rgba(148,140,126,0.16)', stroke: 'rgba(148,140,126,0.38)', strokeWidth: 1.2 }} />
                    {/* Shoulders */}
                    <path
                      d="M50 74 Q100 60 150 74 L160 96 L40 96 Z"
                      style={zoneStyle('shoulders')}
                      className="cursor-pointer transition-opacity hover:opacity-85"
                      onClick={() => toggleZone('shoulders')}
                    />
                    {/* Chest */}
                    <rect
                      x="60" y="95" width="80" height="38" rx="10"
                      style={zoneStyle('chest')}
                      className="cursor-pointer transition-opacity hover:opacity-85"
                      onClick={() => toggleZone('chest')}
                    />
                    {/* Arms */}
                    <rect
                      x="32" y="98" width="22" height="58" rx="10"
                      style={zoneStyle('arms')}
                      className="cursor-pointer transition-opacity hover:opacity-85"
                      onClick={() => toggleZone('arms')}
                    />
                    <rect
                      x="146" y="98" width="22" height="58" rx="10"
                      style={zoneStyle('arms')}
                      className="cursor-pointer transition-opacity hover:opacity-85"
                      onClick={() => toggleZone('arms')}
                    />
                    {/* Core */}
                    <rect
                      x="68" y="138" width="64" height="30" rx="8"
                      style={zoneStyle('core')}
                      className="cursor-pointer transition-opacity hover:opacity-85"
                      onClick={() => toggleZone('core')}
                    />
                    {/* Hips / Glutes */}
                    <path
                      d="M64 173 Q100 178 136 173 L142 204 Q100 214 58 204 Z"
                      style={zoneStyle('hips')}
                      className="cursor-pointer transition-opacity hover:opacity-85"
                      onClick={() => toggleZone('hips')}
                    />
                    {/* Thighs / Legs */}
                    <rect
                      x="63" y="210" width="33" height="72" rx="11"
                      style={zoneStyle('thighs')}
                      className="cursor-pointer transition-opacity hover:opacity-85"
                      onClick={() => toggleZone('thighs')}
                    />
                    <rect
                      x="104" y="210" width="33" height="72" rx="11"
                      style={zoneStyle('thighs')}
                      className="cursor-pointer transition-opacity hover:opacity-85"
                      onClick={() => toggleZone('thighs')}
                    />
                    {/* Calves */}
                    <rect
                      x="67" y="287" width="27" height="52" rx="9"
                      style={zoneStyle('calves')}
                      className="cursor-pointer transition-opacity hover:opacity-85"
                      onClick={() => toggleZone('calves')}
                    />
                    <rect
                      x="106" y="287" width="27" height="52" rx="9"
                      style={zoneStyle('calves')}
                      className="cursor-pointer transition-opacity hover:opacity-85"
                      onClick={() => toggleZone('calves')}
                    />
                  </svg>
                </div>
                <button
                  type="button"
                  onClick={() => toggleZone('back')}
                  className="mt-1 px-3 py-1 rounded-full text-[11px] font-bold border transition-colors"
                  style={{
                    backgroundColor: z.back?.status === 'recovering' ? 'rgba(255,90,31,0.16)' : z.back?.status === 'resting' ? 'rgba(217,119,6,0.16)' : 'rgba(14,159,143,0.14)',
                    borderColor: z.back?.stroke || '#0e9f8f',
                    borderWidth: selectedMuscleZone === 'back' ? 2 : 1,
                    color: z.back?.color || '#0e9f8f'
                  }}
                >
                  Back · {z.back?.freshnessPct ?? 100}% ready
                </button>
              </div>

              <div className="md:col-span-7 space-y-3">
                {inspected ? (
                  <div className="p-3.5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-black text-[#16151a]">{inspected.label}</span>
                      <span
                        className="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white"
                        style={{ backgroundColor: inspected.color }}
                      >
                        {inspected.statusLabel} · {inspected.freshnessPct}%
                      </span>
                    </div>
                    <p className="text-xs text-[#4a463d]">
                      {inspected.hoursSince === null
                        ? 'Not trained in the past 7 days — fully rested and ready to go.'
                        : `Last trained ${
                            inspected.hoursSince < 24
                              ? `${inspected.hoursSince}h ago`
                              : `${Math.round(inspected.hoursSince / 24)}d ago`
                          }${inspected.lastExerciseName ? ` (${inspected.lastExerciseName})` : ''} · ${inspected.setsLast7d} sets this week.`}
                    </p>
                  </div>
                ) : null}

                <div>
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#0e9f8f] mb-1.5">
                    Ready Today ({recovery.readyNow.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {recovery.readyNow.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleZone(item.id)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold border transition-transform active:scale-95"
                        style={{
                          backgroundColor: 'rgba(14, 159, 143, 0.12)',
                          borderColor: selectedMuscleZone === item.id ? '#0e9f8f' : 'rgba(14, 159, 143, 0.3)',
                          color: '#0e9f8f'
                        }}
                      >
                        {item.label} · {item.freshnessPct}%
                      </button>
                    ))}
                  </div>
                </div>

                {recovery.recoveringNow.length > 0 && (
                  <div>
                    <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ff5a1f] mb-1.5">
                      Still Recovering ({recovery.recoveringNow.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {recovery.recoveringNow.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleZone(item.id)}
                          className="px-2.5 py-1 rounded-full text-[11px] font-bold border transition-transform active:scale-95"
                          style={{
                            backgroundColor: item.status === 'recovering' ? 'rgba(255,90,31,0.16)' : 'rgba(217,119,6,0.16)',
                            borderColor: item.stroke,
                            borderWidth: selectedMuscleZone === item.id ? 2 : 1,
                            color: item.color
                          }}
                        >
                          {item.label} · {item.freshnessPct}%
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {recovery.totalRecentSessions === 0 && (
                  <p className="text-[11px] text-[#8a8578]">
                    Finish or import a workout and TRIBE will automatically track which muscles are recovering vs fresh.
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* 8-Week Volume Progression Chart */}
      <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-[#efe8dc]">
          <div>
            <h3 className="font-condensed font-black uppercase text-[#16151a] tracking-wider text-base">
              8-Week Volume Progression
            </h3>
            <p className="text-xs text-[#8a8578]">Tap any week to inspect sessions and total load</p>
          </div>
          <div className="text-right">
            <div className="font-mono text-xs font-bold text-[#ff5a1f]">
              {activeWeek.label}: {convert(activeWeek.volumeKg).toLocaleString()} {unitLabel}
            </div>
            <div className="text-[10px] font-mono text-[#8a8578]">
              {activeWeek.sessions} session{activeWeek.sessions === 1 ? '' : 's'} · {activeWeek.durationMin} min
            </div>
          </div>
        </div>

        <div className="grid grid-cols-8 gap-2 items-end h-36 pt-3">
          {weeklyVolume.map((w, idx) => {
            const pct = w.volumeKg > 0 ? Math.max(10, Math.round((w.volumeKg / maxWeeklyVol) * 100)) : 4;
            const isSelected = idx === selectedWeekIdx;
            return (
              <button
                key={w.startIso}
                type="button"
                onClick={() => setSelectedWeekIdx(idx)}
                className="flex flex-col items-center justify-end h-full gap-1.5 group focus:outline-none"
                aria-label={`${w.label}: ${convert(w.volumeKg)} ${unitLabel}`}
              >
                <div className="w-full flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-300 ${
                      w.volumeKg === 0
                        ? ''
                        : isSelected
                        ? 'bg-[#ff5a1f] shadow-md shadow-[#ff5a1f]/30'
                        : 'bg-[#ff5a1f]/40 group-hover:bg-[#ff5a1f]/75'
                    }`}
                    style={{
                      height: `${pct}%`,
                      ...(w.volumeKg === 0 ? { backgroundColor: 'rgba(148,140,126,0.22)' } : {})
                    }}
                  />
                </div>
                <span className={`text-[9px] font-mono font-bold truncate max-w-full ${isSelected ? 'text-[#ff5a1f]' : 'text-[#8a8578]'}`}>
                  {w.label.replace(' ', '')}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step & Nutrition Consistency Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-[#efe8dc] shadow-md flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#0e9f8f]/10 flex items-center justify-center shrink-0">
            <Footprints className="w-5 h-5 text-[#0e9f8f]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8a8578]">Steps Adherence</div>
            <div className="text-xl font-condensed font-black text-[#16151a] tabular-nums">
              {adherence.avgSteps.toLocaleString()} <span className="text-xs font-mono text-[#8a8578]">avg/day</span>
            </div>
            <div className="text-[11px] font-mono text-[#0e9f8f]">
              {adherence.loggedStepDays > 0
                ? `${adherence.stepGoalHitDays}/${adherence.loggedStepDays} logged ${adherence.loggedStepDays === 1 ? 'day' : 'days'} hit goal`
                : 'No step history yet'}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-[#efe8dc] shadow-md flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#ff5a1f]/10 flex items-center justify-center shrink-0">
            <Utensils className="w-5 h-5 text-[#ff5a1f]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8a8578]">Nutrition Avg</div>
            <div className="text-xl font-condensed font-black text-[#16151a] tabular-nums">
              {adherence.avgCalories.toLocaleString()} <span className="text-xs font-mono text-[#8a8578]">kcal · {adherence.avgProtein}g P</span>
            </div>
            <div className="text-[11px] font-mono text-[#ff5a1f]">
              {adherence.loggedNutDays > 0
                ? `${adherence.calGoalHitDays}/${adherence.loggedNutDays} ${adherence.loggedNutDays === 1 ? 'day' : 'days'} within 15% of target`
                : 'Log meals to see macro averages'}
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day Steps & Watch Recovery Readiness */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-md">
          <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[#efe8dc]">
            <div>
              <h3 className="font-condensed font-black uppercase text-[#16151a] tracking-wider text-base flex items-center gap-2">
                <Footprints className="w-4 h-4 text-[#0e9f8f]" />
                7-Day Step Trend
              </h3>
              <p className="text-xs text-[#8a8578]">Goal {(dailyStepGoal || 10000).toLocaleString()} steps/day</p>
            </div>
            <span className="text-[11px] font-mono font-bold text-[#0e9f8f]">
              {adherence.avgSteps.toLocaleString()} avg
            </span>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
            {last7DaysSteps.map((d) => {
              const pct = d.steps > 0 ? Math.max(10, Math.round((d.steps / maxStep7d) * 100)) : 5;
              const hit = d.steps >= (dailyStepGoal || 10000);
              return (
                <div
                  key={d.iso}
                  title={`${d.iso}: ${d.steps.toLocaleString()} steps`}
                  className="flex flex-col items-center justify-end h-full gap-1.5"
                >
                  <div className="w-full flex-1 flex items-end">
                    <div
                      className="w-full rounded-t-lg transition-all duration-300"
                      style={{
                        height: `${pct}%`,
                        backgroundColor:
                          d.steps === 0
                            ? 'rgba(148,140,126,0.22)'
                            : hit
                              ? '#0e9f8f'
                              : 'rgba(255,90,31,0.68)'
                      }}
                    />
                  </div>
                  <span className="text-[9px] font-mono font-bold text-[#8a8578]">{d.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-md flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#efe8dc]">
            <div>
              <h3 className="font-condensed font-black uppercase text-[#16151a] tracking-wider text-base flex items-center gap-2">
                <Watch className="w-4 h-4 text-[#0e9f8f]" />
                Watch Recovery &amp; Readiness
              </h3>
              <p className="text-xs text-[#8a8578]">
                {appleWatchData?.connected ? appleWatchData.deviceName || 'Watch connected' : 'Connect your watch on Home'}
              </p>
            </div>
            {watchReadiness ? (
              <div className="px-3 py-1 rounded-2xl bg-[#0e9f8f]/15 border border-[#0e9f8f]/35 text-right shrink-0">
                <div className="text-lg font-condensed font-black text-[#0e9f8f] leading-none">
                  {watchReadiness.score}/100
                </div>
                <div className="text-[9px] font-mono font-bold uppercase text-[#0e9f8f]">
                  {watchReadiness.tier}
                </div>
              </div>
            ) : null}
          </div>

          {watchReadiness ? (
            <div className="space-y-2.5">
              <p className="text-xs text-[#4a463d] leading-relaxed">{watchReadiness.guidance}</p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-xl bg-[#faf5ee] border border-[#efe8dc]">
                  <HeartPulse className="w-3.5 h-3.5 text-rose-500 mx-auto mb-0.5" />
                  <div className="text-sm font-condensed font-black text-[#16151a]">
                    {appleWatchData?.restingHeartRate ?? appleWatchData?.avgHeartRate ?? '--'}
                  </div>
                  <div className="text-[9px] font-mono text-[#8a8578] uppercase">
                    {appleWatchData?.restingHeartRate != null ? 'Rest BPM' : 'Avg BPM'}
                  </div>
                </div>
                <div className="p-2 rounded-xl bg-[#faf5ee] border border-[#efe8dc]">
                  <Moon className="w-3.5 h-3.5 text-[#0e9f8f] mx-auto mb-0.5" />
                  <div className="text-sm font-condensed font-black text-[#16151a]">
                    {appleWatchData?.sleepHours != null ? `${appleWatchData.sleepHours}h` : '--'}
                  </div>
                  <div className="text-[9px] font-mono text-[#8a8578] uppercase">Sleep</div>
                </div>
                <div className="p-2 rounded-xl bg-[#faf5ee] border border-[#efe8dc]">
                  <Flame className="w-3.5 h-3.5 text-[#ff5a1f] mx-auto mb-0.5" />
                  <div className="text-sm font-condensed font-black text-[#16151a]">
                    {appleWatchData?.activeCalories != null ? appleWatchData.activeCalories : '--'}
                  </div>
                  <div className="text-[9px] font-mono text-[#8a8578] uppercase">Active Cal</div>
                </div>
              </div>
              {Array.isArray(appleWatchData?.recentSleep7d) && appleWatchData.recentSleep7d.length > 0 && (
                <div className="text-[10px] font-mono text-[#8a8578] flex flex-wrap items-center gap-1.5">
                  <span>7d Sleep:</span>
                  {appleWatchData.recentSleep7d.slice(-5).map((s) => (
                    <span key={s.date} className="px-1.5 py-0.5 rounded bg-[#faf5ee] border border-[#efe8dc]">
                      {s.date.slice(5)}: {s.hours}h
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] text-center text-xs text-[#8a8578]">
              Connect your smartwatch to see daily Readiness scores, sleep stages, and heart rate trends.
            </div>
          )}
        </div>
      </div>

      {/* Per-Exercise Strength Curve (Pro-grade lift chart, free in TRIBE) */}
      {loggedExercises.length > 0 && (() => {
        const values = liftHistory.map((p) => convert(p.est1RMKg));
        const minVal = values.length ? Math.floor(Math.min(...values) * 0.92) : 0;
        const maxVal = values.length ? Math.ceil(Math.max(...values) * 1.05) : 100;
        const span = Math.max(1, maxVal - minVal);
        const w = 320;
        const h = 112;
        const padX = 16;
        const padY = 14;
        const pts = liftHistory.map((p, idx) => {
          const val = convert(p.est1RMKg);
          const x = liftHistory.length === 1 ? w / 2 : padX + (idx / (liftHistory.length - 1)) * (w - padX * 2);
          const y = h - padY - ((val - minVal) / span) * (h - padY * 2);
          return { ...p, val, x, y };
        });
        const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
        const areaPath = pts.length >= 2
          ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${h - padY} L ${pts[0].x.toFixed(1)} ${h - padY} Z`
          : '';
        const gainVal = pts.length >= 2 ? pts[pts.length - 1].val - pts[0].val : 0;
        const gainPct = pts.length >= 2 && pts[0].val > 0 ? Math.round((gainVal / pts[0].val) * 100) : 0;
        const activePt = selectedLiftIdx !== null && pts[selectedLiftIdx] ? pts[selectedLiftIdx] : pts[pts.length - 1];

        return (
          <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-md space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#efe8dc]">
              <div>
                <h3 className="font-condensed font-black uppercase text-[#16151a] tracking-wider text-base">
                  Lift Strength Curve
                </h3>
                <p className="text-[11px] text-[#8a8578]">
                  Tap any lift to track your estimated single-rep best across sessions.
                </p>
              </div>
              {pts.length >= 2 && (
                <span
                  className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold"
                  style={{
                    backgroundColor: gainVal >= 0 ? 'rgba(14,159,143,0.14)' : 'rgba(255,90,31,0.14)',
                    color: gainVal >= 0 ? '#0e9f8f' : '#ff5a1f'
                  }}
                >
                  {gainVal >= 0 ? '+' : ''}{gainVal} {unitLabel} ({gainPct >= 0 ? '+' : ''}{gainPct}%)
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {loggedExercises.slice(0, 10).map((ex) => {
                const active = ex.key === activeLiftKey;
                return (
                  <button
                    key={ex.key}
                    type="button"
                    onClick={() => {
                      setSelectedLiftKey(ex.key);
                      setSelectedLiftIdx(null);
                    }}
                    className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-bold border transition-colors ${
                      active
                        ? 'bg-[#ff5a1f] border-[#ff5a1f] text-white'
                        : 'bg-[#faf5ee] border-[#efe8dc] text-[#4a463d] hover:text-[#16151a]'
                    }`}
                  >
                    {ex.exerciseName}
                  </button>
                );
              })}
            </div>

            {pts.length > 0 ? (
              <div className="space-y-2">
                <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-32 overflow-visible">
                  {areaPath && (
                    <path d={areaPath} fill="rgba(255, 90, 31, 0.14)" />
                  )}
                  {pts.length >= 2 && (
                    <path d={linePath} fill="none" stroke="#ff5a1f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                  )}
                  {pts.map((p, idx) => (
                    <circle
                      key={`${p.date}_${idx}`}
                      cx={p.x}
                      cy={p.y}
                      r={activePt === p ? 6 : 4}
                      style={{
                        fill: activePt === p ? '#0e9f8f' : '#ff5a1f',
                        stroke: '#ffffff',
                        strokeWidth: 2
                      }}
                      className="cursor-pointer"
                      onClick={() => setSelectedLiftIdx(idx)}
                    />
                  ))}
                </svg>
                {activePt && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#faf5ee] border border-[#efe8dc] text-xs font-mono">
                    <span className="text-[#8a8578]">{activePt.date}</span>
                    <span className="text-[#16151a] font-bold">
                      Best {convert(activePt.bestWeightKg)} {unitLabel} × {activePt.bestReps}
                    </span>
                    <span className="text-[#0e9f8f] font-bold">
                      Est. max {activePt.val} {unitLabel}
                    </span>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        );
      })()}

      {/* 365-Day Activity Heatmap (Tap-to-inspect!) */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white border border-[#efe8dc] shadow-md overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#efe8dc] gap-2 mb-4">
          <div>
            <h3 className="font-condensed font-black uppercase text-[#16151a] tracking-wider text-base flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#ff5a1f]" />
              Annual Consistency Heatmap
            </h3>
            <p className="text-xs text-[#8a8578]">Past 52 weeks (tap any square for day details)</p>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#8a8578]">
            <span>Less</span>
            <span className="w-3 h-3 rounded-sm bg-[#faf5ee] border border-[#efe8dc]" />
            <span className="w-3 h-3 rounded-sm bg-[#ff5a1f]/25" />
            <span className="w-3 h-3 rounded-sm bg-[#ff5a1f]/60" />
            <span className="w-3 h-3 rounded-sm bg-[#ff5a1f]" />
            <span>More</span>
          </div>
        </div>

        <div className="overflow-x-auto no-scrollbar pb-2">
          <div className="inline-grid grid-rows-7 grid-flow-col gap-1 min-w-[660px]">
            {heatmapData.map((item) => {
              let bg = 'bg-[#faf5ee] border border-[#efe8dc]/70';
              if (item.intensity === 1) bg = 'bg-[#ff5a1f]/25 border border-[#ff5a1f]/30';
              else if (item.intensity === 2) bg = 'bg-[#ff5a1f]/60 border border-[#ff5a1f]/50';
              else if (item.intensity === 3) bg = 'bg-[#ff5a1f] shadow-sm shadow-[#ff5a1f]/40';
              const isSelected = selectedDayIso === item.date;

              return (
                <button
                  key={item.date}
                  type="button"
                  onClick={() => setSelectedDayIso(isSelected ? null : item.date)}
                  title={`${item.date}: ${item.hasWorkout ? 'Workout' : ''} ${item.hasWeight ? 'Weight' : ''}`.trim()}
                  aria-label={`${item.date} activity`}
                  className={`w-3.5 h-3.5 rounded-sm ${bg} transition-all ${
                    isSelected ? 'ring-2 ring-[#16151a] scale-110' : 'hover:ring-2 hover:ring-[#ff5a1f]/50'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {activeDayDetails && (
          <div className="mt-3 p-3.5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] flex items-start justify-between gap-3">
            <div className="space-y-1 text-xs min-w-0">
              <div className="font-mono font-bold text-[#16151a]">{activeDayDetails.date}</div>
              <div className="text-[#8a8578]">
                {activeDayDetails.workouts.length > 0
                  ? `${activeDayDetails.workouts.map((w) => `${w.routineName || 'Workout'} (${convert(w.totalVolumeKg || 0).toLocaleString()} ${unitLabel})`).join(' · ')}`
                  : 'No workout logged'}
                {activeDayDetails.weight ? ` • Weight: ${convert(activeDayDetails.weight.weightKg)} ${unitLabel}` : ''}
                {activeDayDetails.steps > 0 ? ` • Steps: ${activeDayDetails.steps.toLocaleString()}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDayIso(null)}
              aria-label="Close day details"
              className="p-1 text-[#8a8578] hover:text-[#16151a] shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* PR Trophy Board & Muscle Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-md">
          <h3 className="font-condensed font-black uppercase text-[#16151a] tracking-wider text-base mb-1 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#ffd23f]" />
            Personal Records
          </h3>
          <p className="text-xs text-[#8a8578] mb-4">Your strongest lifts &amp; best single-rep estimates</p>

          {topPRs.length === 0 ? (
            <div className="p-5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] text-center text-xs text-[#8a8578]">
              Complete strength sets to automatically unlock PR cards.
            </div>
          ) : (
            <div className="space-y-2.5">
              {topPRs.map((pr, idx) => (
                <div
                  key={pr.id}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={`w-6 h-6 rounded-full text-[11px] font-mono font-bold flex items-center justify-center shrink-0 ${
                      idx === 0 ? 'bg-[#ffd23f] text-[#16151a]' : 'bg-white border border-[#efe8dc] text-[#8a8578]'
                    }`}>
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#16151a] truncate">{pr.exerciseName}</div>
                      <div className="text-[10px] font-mono text-[#8a8578]">
                        {convert(pr.weightKg)} {unitLabel} × {pr.reps} {pr.date ? `· ${pr.date}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-xs font-bold text-[#ff5a1f]">
                      {convert(pr.estimated1RM)} {unitLabel}
                    </div>
                    <div className="text-[9px] font-mono uppercase text-[#8a8578]">best lift</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-md">
          <h3 className="font-condensed font-black uppercase text-[#16151a] tracking-wider text-base mb-1">
            Muscle Group Volume
          </h3>
          <p className="text-xs text-[#8a8578] mb-4">Completed sets logged per target muscle</p>

          <div className="space-y-3.5">
            {muscleDistribution.map((m) => (
              <div key={m.name}>
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span className="text-[#16151a]">{m.name}</span>
                  <span className="font-mono text-[#ff5a1f] font-bold">
                    {m.count} {m.count === 1 ? 'set' : 'sets'}
                  </span>
                </div>
                <div className="w-full bg-[#faf5ee] border border-[#efe8dc]/70 h-2.5 rounded-full overflow-hidden">
                  <div
                    className="bg-[#ff5a1f] h-full rounded-full transition-all duration-500"
                    style={{ width: `${m.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Earned Milestones & Achievement Badges */}
      <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-md space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#efe8dc]">
          <div>
            <h3 className="font-condensed font-black uppercase text-[#16151a] tracking-wider text-base flex items-center gap-2">
              <Award className="w-4 h-4 text-[#ff5a1f]" />
              Milestones &amp; Badges
            </h3>
            <p className="text-xs text-[#8a8578]">Real goals unlocked from your training, steps &amp; meals</p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#ff5a1f]/12 text-[#ff5a1f] text-[11px] font-bold whitespace-nowrap shrink-0">
            {unlockedMilestonesCount} / {milestones.length}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {milestones.map((m) => (
            <div
              key={m.id}
              className={`p-3 rounded-2xl border transition-all flex flex-col gap-1.5 ${
                m.unlocked
                  ? 'bg-[#ff5a1f]/10 border-[#ff5a1f]/40 shadow-sm'
                  : 'bg-[#faf5ee] border-[#efe8dc] opacity-85'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                    m.unlocked ? 'bg-[#ff5a1f] text-white shadow-sm' : 'bg-white border border-[#efe8dc] text-[#8a8578]'
                  }`}
                >
                  {m.unlocked ? <Trophy className="w-3.5 h-3.5" /> : <Award className="w-3.5 h-3.5" />}
                </span>
                {m.unlocked && (
                  <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-[#0e9f8f]/15 text-[#0e9f8f]">
                    Done
                  </span>
                )}
              </div>
              <div className="text-xs font-extrabold text-[#16151a] leading-tight">
                {m.title}
              </div>
              <div className="text-[10px] text-[#8a8578] leading-snug">
                {m.desc}
              </div>
              <div className="mt-auto pt-1 space-y-1">
                <div className="w-full h-1.5 rounded-full bg-[#efe8dc] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      m.unlocked ? 'bg-[#0e9f8f]' : 'bg-[#ff5a1f]'
                    }`}
                    style={{ width: `${m.progressPct}%` }}
                  />
                </div>
                <div className="text-[9.5px] font-mono font-bold text-[#4a463d]">
                  {m.progressLabel}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
