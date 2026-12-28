import React, { useState, useEffect, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { 
  Apple, 
  Droplets, 
  Plus, 
  Trash2, 
  PieChart, 
  Sparkles, 
  Check, 
  Mic, 
  MicOff, 
  Send, 
  Calculator, 
  Flame, 
  ArrowRight,
  Info,
  ChevronDown,
  CheckCircle2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  History,
  Clock,
  X,
  RotateCcw,
  Edit2,
  Star,
  Copy,
  Scale,
  TrendingUp,
  TrendingDown,
  ScanBarcode
} from 'lucide-react';
import { computeAdaptiveCalories } from '../utils/adaptiveCalories';
import { useAppLanguage } from '../utils/i18n';
const BarcodeScannerModal = lazy(() => import('./BarcodeScannerModal'));
import { 
  parseFoodSentenceWithAI, 
  calculateAthleteMetabolicTargets,
  USDA_FOOD_DATABASE 
} from '../utils/nutritionAiEngine';
import { 
  getLocalDateString, 
  getFormattedDate, 
  getFormattedTime 
} from '../utils/dateUtils';
import { apiDeleteMeal, apiLogMeal, apiUpdateWater } from '../utils/apiClient';
import { launchSunriseConfetti, showSunriseToast } from '../utils/celebrate';
import { safeGetItem, safeSetItem } from '../utils/helpers';

const QUICK_MEAL_STAPLES = [
  { id: 'q_eggs', name: '2 Boiled Eggs', category: 'Breakfast', calories: 155, protein: 13, carbs: 1, fat: 11 },
  { id: 'q_whey', name: 'Whey Shake', category: 'Snack', calories: 130, protein: 25, carbs: 3, fat: 2 },
  { id: 'q_banana', name: 'Banana', category: 'Snack', calories: 105, protein: 1, carbs: 27, fat: 0 },
  { id: 'q_oats', name: 'Oats & Milk', category: 'Breakfast', calories: 310, protein: 12, carbs: 49, fat: 7 },
  { id: 'q_chicken_rice', name: 'Chicken Rice', category: 'Lunch', calories: 520, protein: 40, carbs: 58, fat: 11 },
  { id: 'q_yogurt', name: 'Greek Yogurt', category: 'Snack', calories: 140, protein: 15, carbs: 8, fat: 5 },
  { id: 'q_paneer', name: 'Paneer Bowl', category: 'Dinner', calories: 380, protein: 24, carbs: 14, fat: 25 },
  { id: 'q_dal_rice', name: 'Dal & Rice', category: 'Lunch', calories: 420, protein: 14, carbs: 74, fat: 7 },
  { id: 'q_roti_sabzi', name: '2 Roti + Sabzi', category: 'Dinner', calories: 340, protein: 10, carbs: 56, fat: 9 },
  { id: 'q_poha', name: 'Poha Bowl', category: 'Breakfast', calories: 250, protein: 5, carbs: 44, fat: 6 },
  { id: 'q_curd_rice', name: 'Curd Rice', category: 'Lunch', calories: 320, protein: 9, carbs: 54, fat: 7 }
];

export default function NutritionTrackerView({
  nutritionToday,
  setNutritionToday,
  nutritionLogs,
  setNutritionLogs,
  weightLogs = [],
  userProfile,
  setUserProfile,
  onRecordActivity,
  favoriteMeals: propFavoriteMeals,
  setFavoriteMeals: propSetFavoriteMeals
}) {
  const todayDateStr = getLocalDateString();
  const { t } = useAppLanguage();
  const [selectedDate, setSelectedDate] = useState(todayDateStr);
  const [mealFilter, setMealFilter] = useState('All');
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [showBarcodeModal, setShowBarcodeModal] = useState(false);
  const [localFavoriteMeals, setLocalFavoriteMeals] = useState(() => {
    try {
      const raw = safeGetItem('tribe_favorite_meals', '');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const isFavoritesControlled = typeof propSetFavoriteMeals === 'function';
  const favoriteMeals = Array.isArray(propFavoriteMeals) ? propFavoriteMeals : localFavoriteMeals;
  const setFavoriteMeals = isFavoritesControlled ? propSetFavoriteMeals : setLocalFavoriteMeals;

  useEffect(() => {
    if (!isFavoritesControlled) {
      safeSetItem('tribe_favorite_meals', JSON.stringify(localFavoriteMeals.slice(0, 12)));
    }
  }, [isFavoritesControlled, localFavoriteMeals]);

  // Active day log resolution (lookup from nutritionLogs or fallback to nutritionToday/empty)
  const activeDayLog = (nutritionLogs && nutritionLogs.find(l => l.date === selectedDate)) || 
    (selectedDate === todayDateStr 
      ? (nutritionToday || { date: todayDateStr, waterGlasses: 0, meals: [] }) 
      : { date: selectedDate, waterGlasses: 0, meals: [] });

  // AI Input state
  const [naturalInput, setNaturalInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState('');
  const [parsedPreviewItems, setParsedPreviewItems] = useState(null);
  const [targetCategory, setTargetCategory] = useState(() => {
    const hour = new Date().getHours();
    if (hour < 11) return 'Breakfast';
    if (hour < 16) return 'Lunch';
    if (hour < 19) return 'Snacks';
    return 'Dinner';
  });
  const [addedSuccessAlert, setAddedSuccessAlert] = useState(false);

  // Manual Add / Edit Modal state
  const [showAddMealModal, setShowAddMealModal] = useState(false);
  const [editingMealId, setEditingMealId] = useState(null);
  const [mealName, setMealName] = useState('');
  const [mealCategory, setMealCategory] = useState('Breakfast');
  const [mealCals, setMealCals] = useState('');
  const [mealProtein, setMealProtein] = useState('');
  const [mealCarbs, setMealCarbs] = useState('');
  const [mealFat, setMealFat] = useState('');

  const openAddMealModal = () => {
    setEditingMealId(null);
    setMealName('');
    setMealCategory(targetCategory || 'Breakfast');
    setMealCals('');
    setMealProtein('');
    setMealCarbs('');
    setMealFat('');
    setShowAddMealModal(true);
  };

  const openEditMealModal = (meal) => {
    setEditingMealId(meal.id);
    setMealName(meal.name || '');
    setMealCategory(meal.category || 'Breakfast');
    setMealCals(String(meal.calories ?? ''));
    setMealProtein(String(meal.protein ?? ''));
    setMealCarbs(String(meal.carbs ?? ''));
    setMealFat(String(meal.fat ?? ''));
    setShowAddMealModal(true);
  };

  // Athlete Metabolic Target Advisor Modal
  const [showAdvisor, setShowAdvisor] = useState(false);
  const [advisorGoal, setAdvisorGoal] = useState('cut'); // 'cut', 'bulk', 'maintain'

  useEffect(() => {
    if (!showAdvisor && !showAddMealModal && !showHistoryModal) return;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setShowAdvisor(false);
        setShowAddMealModal(false);
        setShowHistoryModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showAdvisor, showAddMealModal, showHistoryModal]);

  // Macro Totals for the active day
  const mealsList = activeDayLog.meals || [];
  const totalCals = mealsList.reduce((sum, m) => sum + (m.calories || 0), 0);
  const totalProtein = Math.round(mealsList.reduce((sum, m) => sum + (m.protein || 0), 0));
  const totalCarbs = Math.round(mealsList.reduce((sum, m) => sum + (m.carbs || 0), 0));
  const totalFat = Math.round(mealsList.reduce((sum, m) => sum + (m.fat || 0), 0));

  const calGoal = userProfile.dailyCalorieGoal || 2800;
  const proteinGoal = userProfile.dailyProteinGoal || 160;
  const carbsGoal = userProfile.dailyCarbsGoal || 320;
  const fatGoal = userProfile.dailyFatGoal || 90;

  const calPct = Math.min(100, Math.round((totalCals / calGoal) * 100));
  const proteinPct = Math.min(100, Math.round((totalProtein / proteinGoal) * 100));
  const carbsPct = Math.min(100, Math.round((totalCarbs / carbsGoal) * 100));
  const fatPct = Math.min(100, Math.round((totalFat / fatGoal) * 100));

  // Water tracking for active day
  const waterGlasses = activeDayLog.waterGlasses || 0;
  const glassVolumeMl = 250;
  const totalWaterMl = waterGlasses * glassVolumeMl;
  const waterGoalMl = userProfile.dailyWaterGoalMl || 3500;
  const totalGlassesGoal = Math.ceil(waterGoalMl / glassVolumeMl);

  // Master updater for the active day's log (persists to nutritionLogs and syncs to backend)
  const updateNutritionState = (newMeals, newWater = waterGlasses) => {
    const updatedDay = {
      date: selectedDate,
      waterGlasses: newWater,
      meals: newMeals
    };

    const currentLogs = (nutritionLogs || []).filter(Boolean);
    const exists = currentLogs.some(l => l.date === selectedDate);
    const updatedLogs = exists
      ? currentLogs.map(l => l.date === selectedDate ? updatedDay : l)
      : [...currentLogs, updatedDay];
    updatedLogs.sort((a, b) => String(b?.date || '').localeCompare(String(a?.date || '')));

    if (setNutritionLogs) setNutritionLogs(updatedLogs);
    if (selectedDate === todayDateStr && setNutritionToday) {
      setNutritionToday(updatedDay);
    }
  };

  // Date Navigation Helpers
  const handlePrevDay = () => {
    const d = new Date(selectedDate + 'T00:00:00');
    d.setDate(d.getDate() - 1);
    setSelectedDate(getLocalDateString(d));
  };

  const handleNextDay = () => {
    const d = new Date(selectedDate + 'T00:00:00');
    d.setDate(d.getDate() + 1);
    const nextStr = getLocalDateString(d);
    if (nextStr <= todayDateStr) {
      setSelectedDate(nextStr);
    }
  };

  const formatDateLabel = (dStr) => {
    if (dStr === todayDateStr) return 'Today';
    const yDate = new Date();
    yDate.setDate(yDate.getDate() - 1);
    const yDay = getLocalDateString(yDate);
    if (dStr === yDay) return 'Yesterday';
    const d = new Date(dStr + 'T00:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short' });
  };

  const yesterdayDateObj = new Date(selectedDate + 'T00:00:00');
  yesterdayDateObj.setDate(yesterdayDateObj.getDate() - 1);
  const prevDateStr = getLocalDateString(yesterdayDateObj);
  const prevDayMeals = (nutritionLogs && nutritionLogs.find((l) => l.date === prevDateStr)?.meals) || [];

  const handleCopyPreviousDay = () => {
    if (prevDayMeals.length === 0) return;
    const nowTime = getFormattedTime(new Date());
    const cloned = prevDayMeals.map((m, idx) => ({
      ...m,
      id: `meal_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      time: nowTime,
      timestamp: new Date().toISOString()
    }));
    updateNutritionState([...mealsList, ...cloned]);
    cloned.forEach((m) => {
      apiLogMeal({ ...m, date: selectedDate }).catch(() => {});
    });
    const sumKcal = Math.round(cloned.reduce((s, m) => s + (Number(m.calories) || 0), 0));
    showSunriseToast(`Copied ${cloned.length} meal${cloned.length === 1 ? '' : 's'} (+${sumKcal} kcal)`);
  };

  const isMealFavorited = (meal) =>
    favoriteMeals.some((f) => f.name.toLowerCase() === String(meal.name || '').toLowerCase());

  const handleToggleFavoriteMeal = (meal) => {
    const key = String(meal.name || '').toLowerCase();
    if (!key) return;
    setFavoriteMeals((prev) => {
      const exists = prev.some((f) => f.name.toLowerCase() === key);
      if (exists) {
        showSunriseToast('Removed from favorites');
        return prev.filter((f) => f.name.toLowerCase() !== key);
      }
      showSunriseToast(`Saved "${meal.name}" to favorites ★`);
      return [
        {
          id: `fav_${Date.now()}`,
          name: meal.name,
          category: meal.category || 'Snacks',
          calories: Number(meal.calories) || 0,
          protein: Number(meal.protein) || 0,
          carbs: Number(meal.carbs) || 0,
          fat: Number(meal.fat) || 0
        },
        ...prev
      ].slice(0, 12);
    });
  };

  const handleQuickAddFavorite = (fav) => {
    const newMeal = {
      id: `meal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: fav.name,
      category: fav.category || targetCategory || 'Snacks',
      calories: fav.calories,
      protein: fav.protein,
      carbs: fav.carbs,
      fat: fav.fat,
      time: getFormattedTime(new Date()),
      timestamp: new Date().toISOString()
    };
    updateNutritionState([...mealsList, newMeal]);
    apiLogMeal({ ...newMeal, date: selectedDate }).catch(() => {});
    showSunriseToast(`+${fav.calories} kcal · ${fav.name}`);
  };

  // Example prompts for quick clicks
  const examplePrompts = [
    "3 boiled eggs and 2 slices whole wheat bread with 1 tbsp peanut butter",
    "200g grilled chicken breast, 1 cup white rice and 100g steamed broccoli",
    "1 scoop whey protein with 300ml whole milk and 1 medium banana",
    "2 whole wheat roti with 1 bowl paneer and 1 bowl curd",
    "100g rolled oats with 200ml milk, 1 scoop whey and 20g almonds"
  ];

  // Speech Recognition (Web Speech API)
  const toggleSpeechRecognition = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechError('Speech recognition is not supported in this browser. Please type your meal.');
      setTimeout(() => setSpeechError(''), 4000);
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
        setSpeechError('');
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setNaturalInput(transcript);
        handleAnalyzeSentence(transcript);
        setIsListening(false);
      };

      recognition.onerror = (event) => {
        setSpeechError('Could not capture audio. Please type instead.');
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (e) {
      setIsListening(false);
      setSpeechError('Voice dictation unavailable.');
    }
  };

  // Analyze natural language input
  const handleAnalyzeSentence = (textToAnalyze = naturalInput) => {
    if (!textToAnalyze || !textToAnalyze.trim()) return;

    const items = parseFoodSentenceWithAI(textToAnalyze);
    if (items.length === 0) {
      setSpeechError('Could not identify specific food items. Try: "2 eggs and 1 slice toast"');
      setTimeout(() => setSpeechError(''), 4000);
      return;
    }

    setParsedPreviewItems(items);
  };

  // Confirm and Add AI parsed items to today's nutrition
  const handleConfirmAddAIItems = () => {
    if (!parsedPreviewItems || parsedPreviewItems.length === 0) return;
    const totalAddedKcal = parsedPreviewItems.reduce((sum, i) => sum + (Number(i.calories) || 0), 0);
    showSunriseToast(`+${totalAddedKcal} kcal logged ⚡`);
    if (totalAddedKcal >= 400) launchSunriseConfetti(18);

    const newMeals = parsedPreviewItems.map(item => ({
      id: `meal_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      name: `${item.name} (${item.amount})`,
      category: targetCategory,
      calories: item.calories,
      protein: item.protein,
      carbs: item.carbs,
      fat: item.fat,
      time: getFormattedTime(new Date()),
      timestamp: new Date().toISOString()
    }));

    updateNutritionState([...mealsList, ...newMeals]);

    newMeals.forEach(m => {
      apiLogMeal({ ...m, date: selectedDate }).catch(() => {});
    });

    if (onRecordActivity) {
      const sumCals = Math.round(newMeals.reduce((s, m) => s + (m.calories || 0), 0));
      const sumProtein = Math.round(newMeals.reduce((s, m) => s + (m.protein || 0), 0));
      onRecordActivity({
        type: 'nutrition',
        date: selectedDate,
        title: `AI Logged ${newMeals.length} ${newMeals.length > 1 ? 'Items' : 'Item'} (${targetCategory})`,
        description: `${sumCals} kcal • ${sumProtein}g Protein`,
        icon: 'Utensils',
        badgeColor: 'lime'
      });
    }

    // Reset AI panel
    setParsedPreviewItems(null);
    setNaturalInput('');
    setAddedSuccessAlert(true);
    setTimeout(() => setAddedSuccessAlert(false), 4000);
  };

  // Remove single item from AI preview before adding
  const handleRemovePreviewItem = (id) => {
    setParsedPreviewItems(prev => prev.filter(item => item.id !== id));
  };

  // Water handlers
  const handleAddWater = (delta = 1) => {
    const nextWater = Math.max(0, waterGlasses + delta);
    updateNutritionState(mealsList, nextWater);
    apiUpdateWater(delta, selectedDate, nextWater).catch(() => {});
    if (onRecordActivity) {
      onRecordActivity({
        type: 'water',
        date: selectedDate,
        title: delta > 0 ? 'Logged Water' : 'Adjusted Water Intake',
        description: `${nextWater * glassVolumeMl} ml (${nextWater} glasses)`,
        icon: 'Droplets',
        badgeColor: 'cyan'
      });
    }
  };

  // Manual meal add / edit
  const handleAddManualMeal = (e) => {
    e.preventDefault();
    if (!mealName || !mealCals) return;

    if (editingMealId) {
      const updatedMeals = mealsList.map(m =>
        m.id === editingMealId
          ? {
              ...m,
              name: mealName,
              category: mealCategory,
              calories: parseInt(mealCals, 10) || 0,
              protein: parseInt(mealProtein || 0, 10),
              carbs: parseInt(mealCarbs || 0, 10),
              fat: parseInt(mealFat || 0, 10)
            }
          : m
      );
      updateNutritionState(updatedMeals);
      if (onRecordActivity) {
        onRecordActivity({
          type: 'nutrition',
          date: selectedDate,
          title: `Edited ${mealCategory}: ${mealName}`,
          description: `${parseInt(mealCals, 10) || 0} kcal • ${parseInt(mealProtein || 0, 10)}g P`,
          icon: 'Utensils',
          badgeColor: 'lime'
        });
      }
    } else {
      const newMeal = {
        id: `meal_${Date.now()}`,
        name: mealName,
        category: mealCategory,
        calories: parseInt(mealCals, 10),
        protein: parseInt(mealProtein || 0, 10),
        carbs: parseInt(mealCarbs || 0, 10),
        fat: parseInt(mealFat || 0, 10),
        time: getFormattedTime(new Date()),
        timestamp: new Date().toISOString()
      };

      updateNutritionState([...mealsList, newMeal]);
      apiLogMeal({ ...newMeal, date: selectedDate }).catch(() => {});

      if (onRecordActivity) {
        onRecordActivity({
          type: 'nutrition',
          date: selectedDate,
          title: `Logged ${newMeal.category}: ${newMeal.name}`,
          description: `${newMeal.calories} kcal • ${newMeal.protein}g P`,
          icon: 'Utensils',
          badgeColor: 'lime'
        });
      }
    }

    setEditingMealId(null);
    setMealName('');
    setMealCals('');
    setMealProtein('');
    setMealCarbs('');
    setMealFat('');
    setShowAddMealModal(false);
  };

  const handleDeleteMeal = (id) => {
    const nextMeals = mealsList.filter(m => m.id !== id);
    updateNutritionState(nextMeals);
    apiDeleteMeal(id, selectedDate).catch(() => {});
  };

  // Calculate metabolic targets
  const metabolicStats = calculateAthleteMetabolicTargets(
    userProfile.currentWeightKg || userProfile.startingWeightKg || 61.4,
    userProfile.heightCm || 175,
    25,
    'male',
    advisorGoal
  );

  const applyMetabolicTargets = () => {
    setUserProfile(prev => ({
      ...prev,
      dailyCalorieGoal: metabolicStats.targetCalories,
      dailyProteinGoal: metabolicStats.proteinGrams,
      dailyCarbsGoal: metabolicStats.carbGrams,
      dailyFatGoal: metabolicStats.fatGrams
    }));
    if (onRecordActivity) {
      onRecordActivity({
        type: 'nutrition',
        date: todayDateStr,
        title: 'Updated Metabolic Targets',
        description: `${metabolicStats.targetCalories} kcal • ${metabolicStats.proteinGrams}g P • ${metabolicStats.carbGrams}g C • ${metabolicStats.fatGrams}g F`,
        icon: 'Sparkles',
        badgeColor: 'lime'
      });
    }
    setShowAdvisor(false);
    setAddedSuccessAlert(true);
    setTimeout(() => setAddedSuccessAlert(false), 4000);
  };

  // Totals for the AI preview
  const round1 = (v) => Math.round((Number(v) || 0) * 10) / 10;
  const previewTotalCals = Math.round(parsedPreviewItems?.reduce((s, i) => s + (i.calories || 0), 0) || 0);
  const previewTotalProtein = round1(parsedPreviewItems?.reduce((s, i) => s + (i.protein || 0), 0) || 0);
  const previewTotalCarbs = round1(parsedPreviewItems?.reduce((s, i) => s + (i.carbs || 0), 0) || 0);
  const previewTotalFat = round1(parsedPreviewItems?.reduce((s, i) => s + (i.fat || 0), 0) || 0);

  return (
    <div className="space-y-6 pb-12 select-none">
      
      {/* Header and Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-condensed font-black text-[#16151a] tracking-wider uppercase flex items-center gap-2.5">
            <Apple className="w-8 h-8 text-[#ff5a1f]" />
            {t('food_title')}
          </h1>
          <p className="text-xs text-[#8a8578] mt-0.5 font-sans">
            {t('food_sub')}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowBarcodeModal(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#ff5a1f] hover:bg-[#e84b12] text-white text-xs font-bold transition-colors font-mono shadow-sm"
          >
            <ScanBarcode className="w-3.5 h-3.5" /> {t('scan_barcode')}
          </button>
          <button
            onClick={() => setShowAdvisor(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#faf5ee] border border-[#efe8dc] hover:border-[#ff5a1f] text-[#4a463d] hover:text-[#ff5a1f] text-xs font-bold transition-colors font-mono"
          >
            <Calculator className="w-3.5 h-3.5 text-[#ff5a1f]" /> {t('target_advisor')}
          </button>
          <button
            onClick={openAddMealModal}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-[#faf5ee] border border-[#efe8dc] hover:border-[#ff5a1f] text-[#ff5a1f] text-xs font-bold transition-colors font-mono"
          >
            <Plus className="w-3.5 h-3.5 text-[#ff5a1f]" /> {t('manual_entry')}
          </button>
        </div>
      </div>

      {showBarcodeModal && (
        <Suspense fallback={null}>
          <BarcodeScannerModal
            isOpen={showBarcodeModal}
            onClose={() => setShowBarcodeModal(false)}
            defaultCategory={targetCategory}
            onAddFood={(item) => handleQuickAddFavorite(item)}
          />
        </Suspense>
      )}

      {/* ========================================================================= */}
      {/* INTERACTIVE DATE NAVIGATOR & PAST LOGS ACCESS */}
      {/* ========================================================================= */}
      <div className="p-3.5 rounded-2xl bg-white border border-[#efe8dc] shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center justify-between sm:justify-start gap-2">
          <button
            onClick={handlePrevDay}
            className="p-2 rounded-xl bg-white hover:bg-[#faf5ee] border border-[#efe8dc] text-[#4a463d] hover:text-[#16151a] transition-colors"
            title="Previous Day"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="relative flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white border border-[#efe8dc]">
            <Calendar className="w-4 h-4 text-[#ff5a1f]" />
            <span className="text-xs sm:text-sm font-condensed font-black text-[#16151a] uppercase tracking-wider">
              {formatDateLabel(selectedDate)}
            </span>
            <span className="text-[11px] font-mono text-[#8a8578]">
              ({selectedDate})
            </span>
            <input
              type="date"
              max={todayDateStr}
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="absolute inset-0 opacity-0 w-full h-full cursor-pointer"
              title="Pick date from calendar"
            />
          </div>

          <button
            onClick={handleNextDay}
            disabled={selectedDate >= todayDateStr}
            className={`p-2 rounded-xl transition-colors ${
              selectedDate >= todayDateStr
                ? 'opacity-30 cursor-not-allowed bg-white border border-[#efe8dc] text-[#8a8578]'
                : 'bg-white hover:bg-[#faf5ee] border border-[#efe8dc] text-[#4a463d] hover:text-[#16151a]'
            }`}
            title="Next Day"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-center sm:justify-end gap-2 self-stretch sm:self-auto">
          {selectedDate !== todayDateStr && (
            <button
              onClick={() => setSelectedDate(todayDateStr)}
              className="flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl bg-white hover:bg-[#faf5ee] border border-[#efe8dc] text-[#ff5a1f] text-xs font-mono font-bold transition-colors flex-1 sm:flex-initial"
            >
              <RotateCcw className="w-3 h-3" /> Today
            </button>
          )}

          <button
            onClick={() => setShowHistoryModal(true)}
            className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#faf5ee] text-[#4a463d] hover:text-[#16151a] border border-[#efe8dc] hover:border-[#ff5a1f] text-xs font-mono font-bold transition-all shadow-sm flex-1 sm:flex-initial"
          >
            <History className="w-3.5 h-3.5 text-[#ff5a1f]" />
            <span>Past Days Logbook</span>
          </button>
        </div>
      </div>

      {/* Historical Log Indicator Banner */}
      {selectedDate !== todayDateStr && (
        <div className="p-3.5 rounded-2xl bg-white border border-[#ff5a1f]/40 flex items-center justify-between gap-2 text-xs animate-fade-in shadow-lg">
          <div className="flex items-center gap-2 text-[#4a463d]">
            <Clock className="w-4 h-4 text-[#ff5a1f] shrink-0" />
            <span>
              Viewing historical log for <strong className="text-[#16151a] font-mono">{selectedDate}</strong>. Any meal additions or edits will be saved to this date.
            </span>
          </div>
          <button
            onClick={() => setSelectedDate(todayDateStr)}
            className="px-3 py-1 rounded-lg bg-[#ff5a1f] hover:bg-[#e84b12] text-white font-condensed font-black text-xs uppercase shrink-0"
          >
            Back to Today
          </button>
        </div>
      )}

      {/* ========================================================================= */}
      {/* AI SMART FOOD PARSER CARD */}
      {/* ========================================================================= */}
      <div className="p-6 rounded-3xl bg-white border border-[#efe8dc] shadow-2xl relative overflow-hidden">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-[#ff5a1f]/15 border border-[#ff5a1f]/30 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-[#ff5a1f]" />
            </div>
            <span className="text-xs font-condensed font-black uppercase tracking-wider text-[#ff5a1f]">
              Voice &amp; Smart Meal Logger
            </span>
          </div>
          <span className="text-[11px] font-mono text-[#8a8578] hidden sm:block">
            Trusted calorie estimates
          </span>
        </div>

        {/* Input Bar with Speech Recognition & Submit */}
        <div className="relative flex items-center gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={naturalInput}
              onChange={(e) => setNaturalInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAnalyzeSentence()}
              placeholder="e.g. 3 eggs, 2 toast"
              className="w-full pl-4 pr-12 py-3.5 rounded-2xl bg-white border border-[#efe8dc] text-[#16151a] placeholder-slate-500 text-sm font-medium focus:border-[#ff5a1f] focus:outline-none shadow-inner"
            />
            
            {/* Voice Dictation Button */}
            <button
              type="button"
              aria-label={isListening ? 'Stop voice dictation' : 'Speak your meal'}
              onClick={toggleSpeechRecognition}
              className={`absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-xl transition-all ${
                isListening 
                  ? 'bg-rose-500 text-white animate-pulse' 
                  : 'text-[#8a8578] hover:text-[#ff5a1f] hover:bg-[#faf5ee]'
              }`}
              title={isListening ? "Listening... click to stop" : "Speak your meal (Voice Dictation)"}
            >
              {isListening ? <Mic className="w-4 h-4 animate-bounce" /> : <Mic className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="button"
            aria-label="Calculate calories from food description"
            onClick={() => handleAnalyzeSentence()}
            className="px-5 py-3.5 rounded-2xl bg-[#ff5a1f] hover:bg-[#e84b12] text-white font-condensed font-black text-sm uppercase tracking-wider shadow-lg shadow-[#ff5a1f]/25 transition-all flex items-center gap-2 hover:scale-[1.02] shrink-0"
          >
            <Sparkles className="w-4 h-4 text-white" />
            <span className="hidden sm:inline">Calculate Calories</span>
          </button>
        </div>

        {isListening && (
          <div className="mt-2 text-xs font-semibold text-rose-400 flex items-center gap-1.5 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-rose-500"></span> Listening to your voice... Speak naturally now.
          </div>
        )}

        {speechError && (
          <div className="mt-2 text-xs font-semibold text-amber-600">
            {speechError}
          </div>
        )}

        {/* Compact Single-Row Horizontal Suggestion Chips */}
        <div className="mt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 text-xs">
          <span className="text-[#8a8578] font-bold shrink-0 text-[10px] uppercase tracking-wider mr-0.5">Try:</span>
          {[
            { short: '3 eggs', prompt: examplePrompts[0] },
            { short: 'Chicken rice', prompt: examplePrompts[1] },
            { short: 'Whey shake', prompt: examplePrompts[2] },
            { short: 'Paneer roti', prompt: examplePrompts[3] },
            { short: 'Oats & milk', prompt: examplePrompts[4] }
          ].map((item, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setNaturalInput(item.prompt);
                handleAnalyzeSentence(item.prompt);
              }}
              className="shrink-0 px-2.5 py-1 rounded-full bg-white hover:bg-[#faf5ee] text-[#4a463d] hover:text-[#16151a] border border-[#efe8dc] hover:border-[#ff5a1f]/40 text-[10.5px] font-semibold transition-colors whitespace-nowrap"
            >
              {item.short}
            </button>
          ))}
        </div>

        {/* AI PARSED BREAKDOWN PREVIEW */}
        {parsedPreviewItems && (
          <div className="mt-6 pt-5 border-t border-[#efe8dc] animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 gap-2">
              <div>
                <h3 className="font-condensed font-black uppercase tracking-wider text-[#16151a] text-base flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-[#ff5a1f]" />
                  Meal Breakdown
                </h3>
                <p className="text-xs text-[#8a8578]">
                  Identified {parsedPreviewItems.length} items. Review real calories and macros before logging:
                </p>
              </div>

              {/* Meal category select */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-[#8a8578] font-bold font-mono">Log As:</span>
                <select
                  value={targetCategory}
                  onChange={(e) => setTargetCategory(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] text-xs font-bold focus:border-[#ff5a1f] focus:outline-none"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                  <option value="Snacks">Snacks / Pre-Workout</option>
                </select>
              </div>
            </div>

            {/* Individual Recognized Items List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 my-3">
              {parsedPreviewItems.map(item => (
                <div 
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-white border border-[#efe8dc] flex items-center justify-between shadow-md"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-[#16151a] text-sm">{item.name}</h4>
                      <span className="px-2 py-0.5 rounded bg-white text-[10px] font-mono text-[#ff5a1f] font-bold border border-[#efe8dc]">
                        {item.amount}
                      </span>
                    </div>
                    <div className="text-xs text-[#8a8578] mt-1 flex items-center gap-2.5 font-mono">
                      <span className="text-[#16151a] font-bold">{item.calories} kcal</span>
                      <span>•</span>
                      <span className="text-[#ff5a1f]">{item.protein}g Protein</span>
                      <span>•</span>
                      <span className="text-[#4a463d]">{item.carbs}g Carbs</span>
                      <span>•</span>
                      <span className="text-[#8a8578]">{item.fat}g Fat</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleRemovePreviewItem(item.id)}
                    className="p-1 text-[#8a8578] hover:text-rose-400 transition-colors"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Total Summary & Confirm Action */}
            <div className="mt-4 p-4 rounded-2xl bg-white border border-[#efe8dc] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-6 text-sm">
                <div>
                  <div className="text-[10px] font-mono font-bold text-[#8a8578] uppercase">Total Real Calories</div>
                  <div className="text-3xl font-condensed font-black text-[#ff5a1f]">{previewTotalCals} kcal</div>
                </div>
                <div className="h-8 w-px bg-[#faf5ee]"></div>
                <div className="flex items-center gap-4 text-xs font-mono">
                  <div>
                    <span className="text-[#8a8578] block text-[10px] uppercase font-bold">Protein</span>
                    <span className="text-[#ff5a1f] font-bold text-base">{previewTotalProtein}g</span>
                  </div>
                  <div>
                    <span className="text-[#8a8578] block text-[10px] uppercase font-bold">Carbs</span>
                    <span className="text-[#16151a] font-bold text-base">{previewTotalCarbs}g</span>
                  </div>
                  <div>
                    <span className="text-[#8a8578] block text-[10px] uppercase font-bold">Fat</span>
                    <span className="text-[#8a8578] font-bold text-base">{previewTotalFat}g</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setParsedPreviewItems(null)}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-[#faf5ee] text-[#8a8578] hover:text-[#16151a] border border-[#efe8dc] font-semibold text-xs transition-colors"
                >
                  Discard
                </button>
                <button
                  onClick={handleConfirmAddAIItems}
                  className="px-5 py-2.5 rounded-xl bg-[#ff5a1f] hover:bg-[#e84b12] text-white font-condensed font-black text-xs sm:text-sm uppercase tracking-wider shadow-lg shadow-[#ff5a1f]/25 transition-all flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4 stroke-[3]" /> Add All to Today's {targetCategory}
                </button>
              </div>
            </div>

          </div>
        )}

        {addedSuccessAlert && (
          <div className="mt-4 p-3.5 rounded-2xl bg-[#ff5a1f]/15 border border-[#ff5a1f]/40 text-[#ff5a1f] text-xs font-bold flex items-center gap-2 animate-bounce-short">
            <CheckCircle2 className="w-4 h-4" /> Successfully calculated and added to your daily calorie tracker!
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MACRONUTRIENT & CALORIE PROGRESS CARDS */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        
        {/* Calories Ring / Card */}
        <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8a8578]">Calories Consumed</span>
              <Flame className="w-4 h-4 text-[#ff5a1f]" />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-4xl font-condensed font-black text-[#16151a]">{totalCals.toLocaleString()}</span>
              <span className="text-xs font-mono font-bold text-[#8a8578]">/ {calGoal.toLocaleString()} kcal</span>
            </div>
            <div className="mt-2 text-xs font-mono font-bold">
              {calGoal - totalCals >= 0 ? (
                <span className="text-[#ff5a1f]">{(calGoal - totalCals).toLocaleString()} kcal remaining</span>
              ) : (
                <span className="text-rose-400">{(totalCals - calGoal).toLocaleString()} kcal over budget</span>
              )}
            </div>
          </div>
          <div className="w-full bg-white border border-[#efe8dc]/50 h-2 rounded-full overflow-hidden mt-4">
            <div className="bg-[#ff5a1f] h-full rounded-full transition-all" style={{ width: `${calPct}%` }}></div>
          </div>
        </div>

        {/* Protein */}
        <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-xl flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ff5a1f] mb-1">Protein Target</div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-4xl font-condensed font-black text-[#16151a]">{totalProtein}</span>
              <span className="text-xs font-mono font-bold text-[#8a8578]">/ {proteinGoal}g</span>
            </div>
            <div className={`mt-2 text-xs font-mono font-bold ${proteinGoal - totalProtein >= 0 ? 'text-[#ff5a1f]' : 'text-rose-500'}`}>
              {proteinGoal - totalProtein >= 0 ? `${proteinGoal - totalProtein}g left` : `${totalProtein - proteinGoal}g over`} · {proteinPct}%
            </div>
          </div>
          <div className="w-full bg-[#faf5ee] border border-[#efe8dc]/50 h-2 rounded-full overflow-hidden mt-4">
            <div className="bg-[#ff5a1f] h-full rounded-full transition-all" style={{ width: `${proteinPct}%` }}></div>
          </div>
        </div>

        {/* Carbs */}
        <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-xl flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#0e9f8f] mb-1">Carbohydrates</div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-4xl font-condensed font-black text-[#16151a]">{totalCarbs}</span>
              <span className="text-xs font-mono font-bold text-[#8a8578]">/ {carbsGoal}g</span>
            </div>
            <div className={`mt-2 text-xs font-mono font-bold ${carbsGoal - totalCarbs >= 0 ? 'text-[#0e9f8f]' : 'text-rose-500'}`}>
              {carbsGoal - totalCarbs >= 0 ? `${carbsGoal - totalCarbs}g left` : `${totalCarbs - carbsGoal}g over`} · {carbsPct}%
            </div>
          </div>
          <div className="w-full bg-[#faf5ee] border border-[#efe8dc]/50 h-2 rounded-full overflow-hidden mt-4">
            <div className="bg-[#0e9f8f] h-full rounded-full transition-all" style={{ width: `${carbsPct}%` }}></div>
          </div>
        </div>

        {/* Fat */}
        <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-xl flex flex-col justify-between">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8a8578] mb-1">Healthy Fats</div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-4xl font-condensed font-black text-[#16151a]">{totalFat}</span>
              <span className="text-xs font-mono font-bold text-[#8a8578]">/ {fatGoal}g</span>
            </div>
            <div className={`mt-2 text-xs font-mono font-bold ${fatGoal - totalFat >= 0 ? 'text-[#4a463d]' : 'text-rose-500'}`}>
              {fatGoal - totalFat >= 0 ? `${fatGoal - totalFat}g left` : `${totalFat - fatGoal}g over`} · {fatPct}%
            </div>
          </div>
          <div className="w-full bg-[#faf5ee] border border-[#efe8dc]/50 h-2 rounded-full overflow-hidden mt-4">
            <div className="bg-[#8e95a5] h-full rounded-full transition-all" style={{ width: `${fatPct}%` }}></div>
          </div>
        </div>

      </div>

      {/* SMART CALORIE CHECK-IN (Adaptive Daily Target) */}
      {(() => {
        const adaptive = computeAdaptiveCalories({
          weightLogs,
          currentWeightKg: userProfile?.currentWeightKg || 70,
          targetWeightKg: userProfile?.targetWeightKg || userProfile?.currentWeightKg || 70,
          dailyCalorieGoal: calGoal,
          dailyProteinGoal: proteinGoal,
          goal: userProfile?.goal,
          lastAdjustDate: userProfile?.lastCalorieAdjustDate || ''
        });
        const isUp = adaptive.status === 'adjust_up';
        const isDown = adaptive.status === 'adjust_down';
        const isReady = adaptive.ready;
        const canApply = isReady && adaptive.deltaCalories !== 0;

        return (
          <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-md space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: isUp
                      ? 'rgba(14, 159, 143, 0.14)'
                      : isDown
                        ? 'rgba(255, 90, 31, 0.14)'
                        : 'rgba(14, 159, 143, 0.12)'
                  }}
                >
                  {isUp ? (
                    <TrendingUp className="w-4 h-4 text-[#0e9f8f]" />
                  ) : isDown ? (
                    <TrendingDown className="w-4 h-4 text-[#ff5a1f]" />
                  ) : (
                    <Scale className="w-4 h-4 text-[#0e9f8f]" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-condensed font-black uppercase tracking-wider text-[#16151a] text-base leading-none">
                      Smart Calorie Check-In
                    </h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                        isUp
                          ? 'bg-[#0e9f8f]/15 text-[#0e9f8f]'
                          : isDown
                            ? 'bg-[#ff5a1f]/15 text-[#ff5a1f]'
                            : adaptive.status === 'on_track'
                              ? 'bg-[#0e9f8f]/12 text-[#0e9f8f]'
                              : 'bg-[#faf5ee] border border-[#efe8dc] text-[#8a8578]'
                      }`}
                    >
                      {adaptive.headline}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#8a8578] mt-1 leading-snug">
                    {adaptive.explanation}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-full bg-[#faf5ee] border border-[#efe8dc] shrink-0">
                {[
                  { id: 'cut', label: 'Cut' },
                  { id: 'maintain', label: 'Maintain' },
                  { id: 'lean_bulk', label: 'Bulk' }
                ].map((opt) => {
                  const active = adaptive.goal === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setUserProfile((prev) => ({
                          ...prev,
                          goal: opt.id
                        }))
                      }
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors ${
                        active ? 'bg-[#ff5a1f] text-white' : 'text-[#8a8578] hover:text-[#16151a]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {isReady && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2.5 border-t border-[#efe8dc]">
                <div className="flex items-center gap-3 text-xs font-mono">
                  <span className="text-[#8a8578]">
                    Now <strong className="text-[#16151a]">{adaptive.currentCalories.toLocaleString()}</strong> kcal
                  </span>
                  {canApply && (
                    <>
                      <ArrowRight className="w-3.5 h-3.5 text-[#ff5a1f]" />
                      <span className="text-[#ff5a1f] font-bold">
                        Suggested {adaptive.suggestedCalories.toLocaleString()} kcal
                      </span>
                    </>
                  )}
                  <span className="text-[10px] text-[#8a8578] hidden sm:inline">
                    · {adaptive.logsUsed} weigh-ins / {adaptive.spanDays}d
                  </span>
                </div>

                {canApply && (
                  <button
                    type="button"
                    onClick={() => {
                      setUserProfile((prev) => ({
                        ...prev,
                        goal: adaptive.goal,
                        dailyCalorieGoal: adaptive.suggestedCalories,
                        dailyProteinGoal: adaptive.suggestedProtein,
                        dailyCarbsGoal: adaptive.suggestedCarbs,
                        dailyFatGoal: adaptive.suggestedFat,
                        lastCalorieAdjustDate: todayDateStr
                      }));
                      if (onRecordActivity) {
                        onRecordActivity({
                          type: 'nutrition',
                          date: todayDateStr,
                          title: 'Adjusted Daily Target',
                          description: `${adaptive.suggestedCalories.toLocaleString()} kcal (${adaptive.goalLabel})`,
                          icon: 'Sparkles',
                          badgeColor: 'teal'
                        });
                      }
                      showSunriseToast(`Daily target updated to ${adaptive.suggestedCalories.toLocaleString()} kcal!`);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#ff5a1f] hover:bg-[#e84b12] text-white text-xs font-bold shadow-sm transition-colors"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                    <span>Apply Target</span>
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* 7-DAY CALORIE & PROTEIN TREND CHART */}
      {(() => {
        const days = [];
        const base = new Date();
        for (let i = 6; i >= 0; i -= 1) {
          const d = new Date(base);
          d.setDate(d.getDate() - i);
          const iso = getLocalDateString(d);
          const found =
            (nutritionLogs || []).find((l) => l.date === iso) ||
            (iso === todayDateStr ? nutritionToday : null);
          const mealsArr = Array.isArray(found?.meals) ? found.meals : [];
          const cals = Math.round(mealsArr.reduce((s, m) => s + Number(m?.calories || 0), 0));
          const prot = Math.round(mealsArr.reduce((s, m) => s + Number(m?.protein || 0), 0));
          days.push({
            iso,
            label: i === 0 ? 'Today' : d.toLocaleDateString('en-US', { weekday: 'short' }),
            cals,
            prot
          });
        }
        const loggedDays = days.filter((d) => d.cals > 0);
        const avgCal = loggedDays.length
          ? Math.round(loggedDays.reduce((s, d) => s + d.cals, 0) / loggedDays.length)
          : 0;
        const avgProt = loggedDays.length
          ? Math.round(loggedDays.reduce((s, d) => s + d.prot, 0) / loggedDays.length)
          : 0;
        const maxBar = Math.max(calGoal || 2400, ...days.map((d) => d.cals));

        return (
          <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-md space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#efe8dc]">
              <div>
                <h3 className="font-condensed font-black uppercase tracking-wider text-[#16151a] text-base leading-none">
                  7-Day Fuel Trend
                </h3>
                <p className="text-[11px] text-[#8a8578] mt-1">
                  Target {calGoal.toLocaleString()} kcal · {proteinGoal}g protein/day
                </p>
              </div>
              <div className="text-right font-mono">
                <div className="text-xs font-bold text-[#16151a]">
                  {avgCal > 0 ? `${avgCal.toLocaleString()} kcal avg` : 'No meals yet'}
                </div>
                {avgProt > 0 && (
                  <div className="text-[10.5px] font-bold text-[#0e9f8f]">{avgProt}g protein/day</div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 items-end h-28 pt-1 relative">
              {days.map((d) => {
                const pct = d.cals > 0 ? Math.max(10, Math.round((d.cals / maxBar) * 100)) : 6;
                const diffRatio = calGoal > 0 ? Math.abs(d.cals - calGoal) / calGoal : 0;
                const barColor =
                  d.cals === 0
                    ? 'rgba(148,140,126,0.22)'
                    : d.cals > calGoal * 1.12
                      ? '#ff5a1f'
                      : diffRatio <= 0.12
                        ? '#0e9f8f'
                        : 'rgba(255,90,31,0.58)';
                return (
                  <div
                    key={d.iso}
                    title={`${d.iso}: ${d.cals.toLocaleString()} kcal, ${d.prot}g protein`}
                    className="flex flex-col items-center justify-end h-full gap-1"
                  >
                    <span className="text-[8.5px] font-mono font-bold text-[#8a8578] tabular-nums">
                      {d.cals > 0 ? `${Math.round(d.cals / 100) / 10}k` : '—'}
                    </span>
                    <div className="w-full flex-1 flex items-end">
                      <div
                        className="w-full rounded-t-lg transition-all duration-300"
                        style={{ height: `${pct}%`, backgroundColor: barColor }}
                      />
                    </div>
                    <span className="text-[9px] font-mono font-bold text-[#8a8578]">{d.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* HYDRATION STATION */}
      {/* ========================================================================= */}
      <div className="p-6 rounded-3xl bg-white border border-[#efe8dc] shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-[#efe8dc] gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#efe8dc] flex items-center justify-center">
              <Droplets className="w-5 h-5 text-[#ff5a1f]" />
            </div>
            <div>
              <h3 className="font-condensed font-black uppercase text-[#16151a] tracking-wide text-lg">Hydration Station</h3>
              <p className="text-xs text-[#8a8578]">Water intake directly supports nutrient delivery and strength endurance</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-2xl font-condensed font-black text-[#ff5a1f]">
              {(totalWaterMl / 1000).toFixed(2)}L <span className="text-xs font-mono font-normal text-[#8a8578]">/ {(waterGoalMl / 1000).toFixed(1)}L Goal</span>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => handleAddWater(-1)}
                className="w-8 h-8 rounded-xl bg-white hover:bg-[#faf5ee] border border-[#efe8dc] text-[#4a463d] font-mono font-bold text-sm transition-colors"
              >
                -
              </button>
              <button
                onClick={() => handleAddWater(1)}
                className="px-3.5 py-1.5 rounded-xl bg-[#ff5a1f] hover:bg-[#e84b12] text-white font-condensed font-black uppercase tracking-wider text-xs shadow-md shadow-[#ff5a1f]/20 flex items-center gap-1 transition-all"
              >
                <Plus className="w-3.5 h-3.5 stroke-[3]" /> 250 ml
              </button>
            </div>
          </div>
        </div>

        {/* Glasses Grid */}
        <div className="mt-5 grid grid-cols-7 sm:grid-cols-14 gap-2">
          {Array.from({ length: totalGlassesGoal }).map((_, i) => {
            const isFull = i < waterGlasses;
            return (
              <button
                key={i}
                onClick={() => handleAddWater(isFull ? -1 : 1)}
                className={`py-3 rounded-xl border flex flex-col items-center justify-center transition-all ${
                  isFull
                    ? 'bg-[#ff5a1f]/15 border-[#ff5a1f]/60 text-[#ff5a1f] shadow-md shadow-[#ff5a1f]/10 scale-105'
                    : 'bg-white border-[#efe8dc] text-zinc-600 hover:border-zinc-500'
                }`}
                title={`Glass ${i + 1} (250ml)`}
              >
                <Droplets className={`w-4 h-4 ${isFull ? 'fill-[#ff5a1f] text-[#ff5a1f]' : ''}`} />
                <span className="text-[9px] font-mono font-bold mt-1">{i + 1}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TODAY'S MEAL LOG (Categorized) */}
      {/* ========================================================================= */}
      <div className="rounded-3xl bg-white border border-[#efe8dc] shadow-xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-[#efe8dc] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="font-condensed font-black uppercase text-[#16151a] tracking-wider text-lg">
              {selectedDate === todayDateStr ? "Today's Meals Log" : `${selectedDate} Meals Log`}
            </h3>
            {selectedDate === todayDateStr && (
              <span className="px-2 py-0.5 rounded-full bg-[#ff5a1f]/15 border border-[#ff5a1f]/40 text-[#ff5a1f] text-[10px] font-mono font-bold">
                Live
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            {prevDayMeals.length > 0 && (
              <button
                type="button"
                onClick={handleCopyPreviousDay}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#efe8dc] hover:border-[#ff5a1f]/50 text-[10px] font-mono font-bold text-[#16151a] transition-colors"
                title={`Copy ${prevDayMeals.length} meal(s) from ${prevDateStr}`}
              >
                <Copy className="w-3 h-3 text-[#ff5a1f]" />
                Copy Prev ({prevDayMeals.length})
              </button>
            )}
            <span className="text-xs text-[#8a8578] font-mono font-bold">
              {mealsList.length === 1 ? '1 Item Logged' : `${mealsList.length} Items Logged`}
            </span>
          </div>
        </div>

        {/* 1-Tap Quick Add Staples */}
        <div className="px-4 py-2.5 bg-[#faf5ee]/50 border-b border-[#efe8dc] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a8578] shrink-0 flex items-center gap-1 pr-1">
            <Plus className="w-3 h-3 text-[#0e9f8f]" /> Quick:
          </span>
          {QUICK_MEAL_STAPLES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleQuickAddFavorite(item)}
              className="shrink-0 px-2.5 py-1 rounded-full bg-white border border-[#efe8dc] hover:border-[#0e9f8f] text-[11px] font-bold text-[#16151a] transition-colors active:scale-95"
              title={`Add ${item.name} (${item.protein}g protein)`}
            >
              + {item.name} <span className="font-mono text-[#0e9f8f]">{item.calories}</span>
            </button>
          ))}
        </div>

        {favoriteMeals.length > 0 && (
          <div className="px-4 py-2.5 bg-[#faf5ee]/70 border-b border-[#efe8dc] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8a8578] shrink-0 flex items-center gap-1 pr-1">
              <Star className="w-3 h-3 text-[#ff5a1f] fill-[#ff5a1f]" /> Saved:
            </span>
            {favoriteMeals.map((fav) => (
              <button
                key={fav.id}
                type="button"
                onClick={() => handleQuickAddFavorite(fav)}
                className="shrink-0 px-2.5 py-1 rounded-full bg-white border border-[#efe8dc] hover:border-[#ff5a1f] text-[11px] font-bold text-[#16151a] transition-colors"
              >
                + {fav.name} <span className="font-mono text-[#ff5a1f]">{fav.calories}</span>
              </button>
            ))}
          </div>
        )}

        {mealsList.length > 0 && (
          <div className="px-4 py-2.5 border-b border-[#efe8dc] flex flex-wrap items-center gap-1.5">
            {['All', 'Breakfast', 'Lunch', 'Dinner', 'Snack'].map((cat) => {
              const count = cat === 'All'
                ? mealsList.length
                : mealsList.filter((m) => String(m.category || '').toLowerCase() === cat.toLowerCase()).length;
              if (cat !== 'All' && count === 0) return null;
              const active = mealFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMealFilter(cat)}
                  className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold transition-colors border ${
                    active
                      ? 'bg-[#ff5a1f] border-[#ff5a1f] text-white'
                      : 'bg-[#faf5ee] border-[#efe8dc] text-[#4a463d] hover:border-[#ff5a1f]/50'
                  }`}
                >
                  {cat} ({count})
                </button>
              );
            })}
          </div>
        )}

        {mealsList.length === 0 ? (
          <div className="py-12 text-center text-[#8a8578] text-sm">
            {selectedDate === todayDateStr 
              ? "No meals logged today yet. Type what you ate above to start tracking!"
              : `No meals recorded for ${selectedDate}.`}
          </div>
        ) : (
          <div className="divide-y divide-[#efe8dc]">
            {(() => {
              const filteredMeals = mealsList.filter(
                (meal) => mealFilter === 'All' || String(meal.category || '').toLowerCase() === mealFilter.toLowerCase()
              );
              if (filteredMeals.length === 0) {
                return (
                  <div className="py-8 text-center text-xs text-[#8a8578] space-y-2">
                    <div>No {mealFilter} meals logged for this date.</div>
                    <button
                      type="button"
                      onClick={() => setMealFilter('All')}
                      className="px-3 py-1 rounded-full bg-[#faf5ee] border border-[#efe8dc] text-[#ff5a1f] font-mono font-bold text-[11px]"
                    >
                      Show All Meals
                    </button>
                  </div>
                );
              }
              return filteredMeals.map((meal) => (
              <div key={meal.id} className="p-4 flex items-center justify-between hover:bg-[#faf5ee] transition-colors">
                <div>
                  <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
                    <span className="px-2 py-0.5 rounded-lg bg-white border border-[#efe8dc] text-[10px] font-mono font-bold text-[#4a463d] uppercase shrink-0">
                      {meal.category}
                    </span>
                    <h4 className="font-bold text-[#16151a] text-sm">{meal.name}</h4>
                    {meal.time && (
                      <span className="text-[10px] font-mono text-[#ff5a1f] bg-[#ff5a1f]/10 border border-[#ff5a1f]/30 px-1.5 py-0.5 rounded-md whitespace-nowrap shrink-0">
                        {meal.time}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#8a8578] mt-1 flex items-center gap-3 font-mono">
                    <span className="text-[#16151a] font-bold">{meal.calories} kcal</span>
                    <span>•</span>
                    <span className="text-[#ff5a1f]">{meal.protein}g Protein</span>
                    <span>•</span>
                    <span className="text-[#4a463d]">{meal.carbs}g Carbs</span>
                    <span>•</span>
                    <span className="text-[#8a8578]">{meal.fat}g Fat</span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={isMealFavorited(meal) ? 'Remove meal from favorites' : 'Save meal to favorites'}
                    onClick={() => handleToggleFavoriteMeal(meal)}
                    className={`p-1.5 rounded-lg hover:bg-white transition-colors ${
                      isMealFavorited(meal) ? 'text-[#ff5a1f]' : 'text-[#8a8578] hover:text-[#ff5a1f]'
                    }`}
                    title={isMealFavorited(meal) ? 'Saved in favorites' : 'Save as favorite'}
                  >
                    <Star className={`w-4 h-4 ${isMealFavorited(meal) ? 'fill-[#ff5a1f]' : ''}`} />
                  </button>
                  <button
                    onClick={() => openEditMealModal(meal)}
                    aria-label="Edit meal"
                    className="text-[#8a8578] hover:text-[#ff5a1f] p-1.5 rounded-lg hover:bg-white transition-colors"
                    title="Edit meal"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDeleteMeal(meal.id)}
                    aria-label="Delete meal"
                    className="text-[#8a8578] hover:text-rose-400 p-1.5 rounded-lg hover:bg-white transition-colors"
                    title="Delete meal"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              ));
            })()}
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* METABOLIC TARGET ADVISOR MODAL */}
      {/* ========================================================================= */}
      {showAdvisor && (typeof document !== 'undefined' ? createPortal(
        <div onClick={() => setShowAdvisor(false)} className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#16151a]/70 backdrop-blur-sm animate-fade-in">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-white border border-[#efe8dc] rounded-3xl p-6 shadow-2xl relative max-h-[85dvh] overflow-y-auto no-scrollbar">
            <h2 className="text-xl font-condensed font-black uppercase text-[#16151a] tracking-wider mb-2 flex items-center gap-2">
              <Calculator className="w-5 h-5 text-[#ff5a1f]" />
              Smart Metabolic Target Advisor
            </h2>
            <p className="text-xs text-[#8a8578] mb-4">
              Calculated from your height, weight, age &amp; daily activity.
            </p>

            {/* Goal Toggle */}
            <div className="flex bg-white border border-[#efe8dc] p-1 rounded-2xl mb-4 gap-1">
              {[
                { id: 'cut', label: 'Fat Loss (-500 kcal)' },
                { id: 'maintain', label: 'Maintain Weight' },
                { id: 'bulk', label: 'Build Muscle (+300)' }
              ].map(g => (
                <button
                  key={g.id}
                  onClick={() => setAdvisorGoal(g.id)}
                  className={`flex-1 py-2 rounded-xl text-xs font-condensed font-black uppercase tracking-wider transition-all ${
                    advisorGoal === g.id
                      ? 'bg-[#ff5a1f] text-white shadow-md'
                      : 'text-[#8a8578] hover:text-[#16151a] hover:bg-[#faf5ee]'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>

            {/* Calculated Values Card */}
            <div className="p-4 rounded-2xl bg-white border border-[#efe8dc] space-y-3 mb-4 font-mono">
              <div className="flex justify-between text-xs text-[#8a8578]">
                <span>Calories burned at rest:</span>
                <span className="text-[#16151a] font-bold">{metabolicStats.bmr} kcal/day</span>
              </div>
              <div className="flex justify-between text-xs text-[#8a8578]">
                <span>Daily calorie burn:</span>
                <span className="text-[#16151a] font-bold">{metabolicStats.tdee} kcal/day</span>
              </div>
              <div className="pt-2 border-t border-[#efe8dc] flex justify-between items-center text-sm">
                <span className="text-[#ff5a1f] font-bold">Recommended Calorie Target:</span>
                <span className="text-[#ff5a1f] font-condensed font-black text-2xl">{metabolicStats.targetCalories} kcal</span>
              </div>
              <div className="flex justify-between text-xs text-[#4a463d] pt-2 border-t border-[#efe8dc]">
                <span>Protein: <strong className="text-[#ff5a1f]">{metabolicStats.proteinGrams}g</strong></span>
                <span>Carbs: <strong className="text-[#16151a]">{metabolicStats.carbGrams}g</strong></span>
                <span>Fats: <strong className="text-[#8a8578]">{metabolicStats.fatGrams}g</strong></span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#efe8dc]">
              <button
                type="button"
                onClick={() => setShowAdvisor(false)}
                className="px-4 py-2 rounded-xl bg-white border border-[#efe8dc] text-[#4a463d] hover:text-[#16151a] text-xs font-bold transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={applyMetabolicTargets}
                className="px-5 py-2.5 rounded-xl bg-[#ff5a1f] hover:bg-[#e84b12] text-white font-condensed font-black uppercase tracking-wider text-xs shadow-md shadow-[#ff5a1f]/25 transition-all"
              >
                Apply These Targets
              </button>
            </div>
          </div>
        </div>,
        document.body
      ) : null)}

      {/* ========================================================================= */}
      {/* MANUAL ADD MEAL MODAL */}
      {/* ========================================================================= */}
      {showAddMealModal && (typeof document !== 'undefined' ? createPortal(
        <div onClick={() => setShowAddMealModal(false)} className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#16151a]/70 backdrop-blur-sm animate-fade-in">
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-white border border-[#efe8dc] rounded-3xl p-6 shadow-2xl max-h-[85dvh] overflow-y-auto no-scrollbar">
            <h2 className="text-xl font-condensed font-black uppercase text-[#16151a] tracking-wider mb-4 flex items-center gap-2">
              {editingMealId ? <Edit2 className="w-5 h-5 text-[#ff5a1f]" /> : <Plus className="w-5 h-5 text-[#ff5a1f]" />}
              {editingMealId ? 'Edit Meal Entry' : 'Manual Meal Entry'}
            </h2>

            <form onSubmit={handleAddManualMeal} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold uppercase text-[#8a8578] mb-1">Meal Name</label>
                <input
                  type="text"
                  placeholder="e.g. 150g Sirloin Steak with Asparagus"
                  value={mealName}
                  onChange={(e) => setMealName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] text-sm focus:border-[#ff5a1f] focus:outline-none"
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold uppercase text-[#8a8578] mb-1">Category</label>
                <select
                  value={mealCategory}
                  onChange={(e) => setMealCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] text-sm focus:border-[#ff5a1f] focus:outline-none"
                >
                  <option value="Breakfast">Breakfast</option>
                  <option value="Lunch">Lunch</option>
                  <option value="Dinner">Dinner</option>
                  <option value="Snacks">Snacks / Pre-Workout</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono font-bold text-[#8a8578] mb-1">Calories (kcal)</label>
                  <input
                    type="number"
                    placeholder="e.g. 450"
                    value={mealCals}
                    onChange={(e) => setMealCals(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] font-mono text-sm focus:border-[#ff5a1f] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-bold text-[#8a8578] mb-1">Protein (g)</label>
                  <input
                    type="number"
                    placeholder="e.g. 40"
                    value={mealProtein}
                    onChange={(e) => setMealProtein(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] font-mono text-sm focus:border-[#ff5a1f] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-bold text-[#8a8578] mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    placeholder="e.g. 25"
                    value={mealCarbs}
                    onChange={(e) => setMealCarbs(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] font-mono text-sm focus:border-[#ff5a1f] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono font-bold text-[#8a8578] mb-1">Fats (g)</label>
                  <input
                    type="number"
                    placeholder="e.g. 15"
                    value={mealFat}
                    onChange={(e) => setMealFat(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] font-mono text-sm focus:border-[#ff5a1f] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#efe8dc]">
                <button
                  type="button"
                  onClick={() => {
                    setEditingMealId(null);
                    setShowAddMealModal(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-white border border-[#efe8dc] text-[#4a463d] hover:text-[#16151a] font-semibold text-sm transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-[#ff5a1f] hover:bg-[#e84b12] text-white font-condensed font-black uppercase tracking-wider text-sm shadow-md shadow-[#ff5a1f]/25 transition-all"
                >
                  {editingMealId ? 'Update Meal' : 'Save Meal'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      ) : null)}

      {/* ========================================================================= */}
      {/* HISTORICAL DAYS NUTRITION LOGBOOK MODAL */}
      {/* ========================================================================= */}
      {showHistoryModal && (typeof document !== 'undefined' ? createPortal(
        <div
          onClick={() => setShowHistoryModal(false)}
          className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-4 bg-[#16151a]/70 backdrop-blur-sm animate-fade-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white border border-[#efe8dc] rounded-3xl shadow-2xl overflow-hidden max-h-[85dvh] flex flex-col animate-scale-up"
          >
            {/* Modal Header */}
            <div className="p-4 bg-white border-b border-[#efe8dc] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase text-[#ff5a1f] tracking-wider">
                  Past Days
                </span>
                <h3 className="text-lg font-condensed font-black text-[#16151a] uppercase tracking-wider">
                  Nutrition History
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close nutrition history"
                onClick={() => setShowHistoryModal(false)}
                className="w-8 h-8 rounded-full bg-white hover:bg-[#faf5ee] border border-[#efe8dc] text-[#4a463d] hover:text-[#16151a] flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Days List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {(!nutritionLogs || nutritionLogs.length === 0) ? (
                <div className="p-8 text-center text-[#8a8578] text-sm">
                  No saved days yet. Add today&apos;s meals to start your history!
                </div>
              ) : (
                nutritionLogs.map((log) => {
                  const dayCals = log.meals.reduce((s, m) => s + (m.calories || 0), 0);
                  const dayP = Math.round(log.meals.reduce((s, m) => s + (m.protein || 0), 0));
                  const dayC = Math.round(log.meals.reduce((s, m) => s + (m.carbs || 0), 0));
                  const dayF = Math.round(log.meals.reduce((s, m) => s + (m.fat || 0), 0));
                  const isCurrent = log.date === selectedDate;
                  const isToday = log.date === todayDateStr;

                  return (
                    <div 
                      key={log.date}
                      onClick={() => {
                        setSelectedDate(log.date);
                        setShowHistoryModal(false);
                      }}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer group ${
                        isCurrent 
                          ? 'bg-white border-[#ff5a1f]/60 shadow-lg' 
                          : 'bg-[#faf5ee] border-[#efe8dc] hover:border-[#ff5a1f]/40'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono font-bold text-[#16151a]">
                            {log.date}
                          </span>
                          {isToday && (
                            <span className="px-2 py-0.5 rounded-full bg-[#ff5a1f] text-white text-[10px] font-condensed font-black uppercase">
                              Today
                            </span>
                          )}
                          {isCurrent && !isToday && (
                            <span className="px-2 py-0.5 rounded-full bg-white border border-[#efe8dc] text-[#ff5a1f] text-[10px] font-mono font-bold">
                              Viewing
                            </span>
                          )}
                        </div>

                        <div className="text-right">
                          <span className="font-condensed font-black text-lg text-[#16151a]">
                            {dayCals.toLocaleString()}
                          </span>
                          <span className="text-[10px] font-mono text-[#8a8578] font-bold ml-1">
                            / {calGoal} kcal
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[#8a8578] pt-2 border-t border-[#efe8dc]">
                        <div className="flex items-center gap-3 font-mono">
                          <span className="text-[#ff5a1f] font-bold">{dayP}g P</span>
                          <span>•</span>
                          <span className="text-[#4a463d] font-bold">{dayC}g C</span>
                          <span>•</span>
                          <span className="text-[#8a8578] font-bold">{dayF}g F</span>
                        </div>

                        <div className="flex items-center gap-2 text-[#8a8578] font-mono">
                          <span>{log.meals.length} meals</span>
                          <span>•</span>
                          <span className="text-[#ff5a1f] font-bold">{log.waterGlasses || 0} gls</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-white border-t border-[#efe8dc] flex items-center justify-between">
              <span className="text-xs text-[#8a8578] font-mono">
                {nutritionLogs?.length || 0} Daily Records Saved
              </span>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="px-4 py-2 rounded-xl bg-white hover:bg-[#faf5ee] border border-[#efe8dc] text-[#16151a] text-xs font-bold transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>,
        document.body
      ) : null)}

    </div>
  );
}
