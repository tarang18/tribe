import { useState, useEffect } from 'react';
import { safeGetItem, safeSetItem } from './helpers.js';

const LANG_KEY = 'tribe_lang';
const LANG_EVENT = 'tribe:lang-change';

export const SUPPORTED_LANGUAGES = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' }
];

const DICT = {
  en: {
    nav_home: 'HOME',
    nav_train: 'TRAIN',
    nav_proof: 'PROOF',
    nav_eat: 'EAT',
    nav_profile: 'PROFILE',
    back_home: '← Back to Home',
    food_title: 'Food & Nutrition',
    food_sub: 'Say, type, or scan what you ate — TRIBE tracks calories and protein automatically.',
    scan_barcode: 'Scan Barcode',
    target_advisor: 'Target Advisor',
    manual_entry: 'Manual Entry',
    profile_title: 'Athlete Profile & Settings',
    profile_sub: 'Manage your goals, daily targets, language, and connected apps.',
    appearance_title: 'Appearance & Theme',
    language_label: 'App Language',
    progress_title: 'Your Progress',
    progress_sub: 'See your streaks, weekly progress, and strongest lifts.',
    workouts_title: 'Workouts & Routines',
    workouts_sub: 'Select a routine, browse exercise tutorials, or track personal records.',
    start_workout: 'Start Workout ▸',
    resume_workout: 'Resume Workout ▸',
    good_morning: 'Good morning',
    good_afternoon: 'Good afternoon',
    good_evening: 'Good evening'
  },
  hi: {
    nav_home: 'होम',
    nav_train: 'वर्कआउट',
    nav_proof: 'प्रगति',
    nav_eat: 'डाइट',
    nav_profile: 'प्रोफाइल',
    back_home: '← होम पर जाएं',
    food_title: 'खाना और न्यूट्रिशन',
    food_sub: 'जो खाया वो बोलें, लिखें या बारकोड स्कैन करें — कैलोरी और प्रोटीन अपने-आप जुड़ेंगे।',
    scan_barcode: 'स्कैन करें',
    target_advisor: 'टारगेट सलाह',
    manual_entry: 'खुद जोड़ें',
    profile_title: 'प्रोफाइल और सेटिंग्स',
    profile_sub: 'अपने लक्ष्य, रोज़ के टारगेट, भाषा और ऐप्स यहाँ सेट करें।',
    appearance_title: 'थीम और दिखावट',
    language_label: 'ऐप की भाषा',
    progress_title: 'आपकी प्रगति',
    progress_sub: 'अपनी स्ट्रीक, साप्ताहिक प्रोग्रेस और बेस्ट लिफ्ट देखें।',
    workouts_title: 'वर्कआउट और रूटीन',
    workouts_sub: 'रूटीन चुनें, एक्सरसाइज़ सीखें या अपने बेस्ट रिकॉर्ड देखें।',
    start_workout: 'वर्कआउट शुरू करें ▸',
    resume_workout: 'वर्कआउट जारी रखें ▸',
    good_morning: 'सुप्रभात',
    good_afternoon: 'नमस्कार',
    good_evening: 'शुभ संध्या'
  }
};

export function getAppLanguage() {
  if (typeof window === 'undefined') return 'en';
  const saved = safeGetItem(LANG_KEY, 'en');
  return saved === 'hi' ? 'hi' : 'en';
}

export function setAppLanguage(lang) {
  const next = lang === 'hi' ? 'hi' : 'en';
  if (typeof window !== 'undefined') {
    safeSetItem(LANG_KEY, next);
    window.dispatchEvent(new CustomEvent(LANG_EVENT, { detail: next }));
  }
  return next;
}

export function translate(key, lang = 'en') {
  const table = DICT[lang] || DICT.en;
  return table[key] ?? DICT.en[key] ?? key;
}

export function useAppLanguage() {
  const [lang, setLang] = useState(() => getAppLanguage());

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onChange = (e) => {
      const next = e?.detail === 'hi' ? 'hi' : getAppLanguage();
      setLang(next);
    };
    window.addEventListener(LANG_EVENT, onChange);
    return () => window.removeEventListener(LANG_EVENT, onChange);
  }, []);

  return {
    lang,
    setLanguage: setAppLanguage,
    t: (key) => translate(key, lang)
  };
}
