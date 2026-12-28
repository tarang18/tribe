import { computeMuscleRecovery } from './muscleRecovery.js';
import { computeAdaptiveCalories } from './adaptiveCalories.js';
import { getLocalDateString } from './dateUtils.js';

/**
 * Generates a single concise, plain-English daily coach recommendation for Home
 * combining muscle recovery, nutrition/protein, calorie trend, and today's activity.
 */
export function buildDailyCoachInsight({
  workoutLogs = [],
  weightLogs = [],
  nutritionToday = null,
  userProfile = {},
  todaySteps = null,
  now = new Date()
} = {}) {
  const todayIso = getLocalDateString(now);
  const trainedToday = (workoutLogs || []).some((w) => w?.date === todayIso);
  const recovery = computeMuscleRecovery(workoutLogs, now);
  const adaptive = computeAdaptiveCalories({
    weightLogs,
    currentWeightKg: userProfile?.currentWeightKg || 70,
    targetWeightKg: userProfile?.targetWeightKg || userProfile?.currentWeightKg || 70,
    dailyCalorieGoal: userProfile?.dailyCalorieGoal || 2400,
    dailyProteinGoal: userProfile?.dailyProteinGoal || 140,
    goal: userProfile?.goal,
    lastAdjustDate: userProfile?.lastCalorieAdjustDate || '',
    today: now
  });

  const meals = Array.isArray(nutritionToday?.meals) ? nutritionToday.meals : [];
  const eatenProtein = Math.round(meals.reduce((s, m) => s + Number(m?.protein || 0), 0));
  const proteinGoal = Math.max(40, Number(userProfile?.dailyProteinGoal || 140));
  const proteinLeft = Math.max(0, proteinGoal - eatenProtein);
  const stepsToday = Number(todaySteps?.steps || 0);
  const stepGoal = Math.max(1000, Number(userProfile?.dailyStepGoal || 10000));
  const hour = now.getHours();

  const readyLabels = recovery.readyNow.slice(0, 3).map((z) => z.label.split(' ')[0]);
  const recoveringLabels = recovery.recoveringNow
    .sort((a, b) => a.freshnessPct - b.freshnessPct)
    .slice(0, 2)
    .map((z) => z.label.split(' ')[0]);

  if (trainedToday && proteinLeft >= 30) {
    return {
      badge: 'Recovery Fuel',
      title: `Nice session! ${proteinLeft}g protein left`,
      message: `Feed those recovering muscles${recoveringLabels.length ? ` (${recoveringLabels.join(' & ')})` : ''} with a high-protein meal or shake today.`,
      tone: 'teal',
      actionLabel: 'Log Meal',
      actionTab: 'nutrition',
      readyMuscles: readyLabels
    };
  }

  if (adaptive.ready && adaptive.deltaCalories !== 0) {
    const sign = adaptive.deltaCalories > 0 ? '+' : '';
    return {
      badge: 'Smart Calorie Tip',
      title: `Suggested target: ${adaptive.suggestedCalories.toLocaleString()} kcal (${sign}${adaptive.deltaCalories})`,
      message: adaptive.explanation,
      tone: adaptive.deltaCalories > 0 ? 'teal' : 'coral',
      actionLabel: 'Review Target',
      actionTab: 'nutrition',
      readyMuscles: readyLabels
    };
  }

  if (!trainedToday && recovery.totalRecentSessions > 0 && recoveringLabels.length > 0 && readyLabels.length >= 2) {
    return {
      badge: 'Ready to Train',
      title: `${readyLabels.join(', ')} are fresh today`,
      message: `${recoveringLabels.join(' & ')} are still recovering from recent work — ideal day to hit ${readyLabels[0].toLowerCase()}.`,
      tone: 'coral',
      actionLabel: 'Start Session',
      actionTab: 'workouts',
      readyMuscles: readyLabels
    };
  }

  if (hour >= 17 && stepsToday > 0 && stepsToday < stepGoal * 0.65) {
    const left = Math.max(0, stepGoal - stepsToday);
    return {
      badge: 'Evening Walk',
      title: `${left.toLocaleString()} steps to hit your goal`,
      message: 'A relaxed 20-minute walk tonight boosts recovery, sleep quality, and keeps your streak rolling.',
      tone: 'amber',
      actionLabel: 'Check Proof',
      actionTab: 'progress',
      readyMuscles: readyLabels
    };
  }

  if (trainedToday) {
    return {
      badge: 'Day Locked In',
      title: 'Workout done — stay hydrated & recover',
      message: proteinLeft === 0
        ? 'You even hit your daily protein goal. Solid consistency today!'
        : `Just ${proteinLeft}g protein left to wrap up a strong day.`,
      tone: 'teal',
      actionLabel: 'See Progress',
      actionTab: 'progress',
      readyMuscles: readyLabels
    };
  }

  return {
    badge: 'Daily Coach',
    title: recovery.totalRecentSessions === 0 ? 'Everything is 100% rested' : 'All major muscles look ready',
    message: 'Start your planned session or log your first meal — TRIBE adjusts your targets as your week unfolds.',
    tone: 'coral',
    actionLabel: 'Open Train',
    actionTab: 'workouts',
    readyMuscles: readyLabels
  };
}
