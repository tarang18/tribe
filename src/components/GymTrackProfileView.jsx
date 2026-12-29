import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  User, 
  Check, 
  CheckCircle2,
  RotateCcw, 
  Scale, 
  Dumbbell, 
  ShieldCheck, 
  Download,
  Upload,
  Sparkles,
  Activity,
  Mail,
  Phone,
  Send,
  Sun,
  Moon,
  Laptop,
  Cloud,
  Smartphone,
  Camera,
  Calendar,
  History,
  ChevronDown,
  RefreshCw,
  ArrowRight
} from 'lucide-react';
import { useAppTheme } from '../utils/theme';
import { useAppLanguage, SUPPORTED_LANGUAGES } from '../utils/i18n';
import { getLocalDateString } from '../utils/dateUtils';
import { getAutoOtaEnabled, getInstalledNativeShellInfo, setAutoOtaEnabled } from '../utils/otaUpdater';
import { showSunriseToast } from '../utils/celebrate';
import {
  syncBackendData,
  checkBackendHealth,
  isStaticOnlyHost,
  clearAllUserDataStorage,
  apiDeleteAccount,
  apiLogoutAccount
} from '../utils/apiClient';
import ConfirmDialog from './ConfirmDialog';
import { calculateBMI, kgToLbs, lbsToKg, validateTribeBackup } from '../utils/helpers';
import SpotifyMonitorCard from './SpotifyMonitorCard';
import AppleWatchSyncCard from './AppleWatchSyncCard';
import { FlutterCard, AnimatedFlameIcon, AnimatedCounter, FLUTTER_SPRING, FLUTTER_BOUNCE } from './MotionPrimitives';

export default function GymTrackProfileView({
  userProfile,
  setUserProfile,
  profiles = [],
  activeProfileId,
  onSwitchProfile,
  onDeleteProfile,
  onOpenProfileModal,
  accountSession = null,
  dailyArchives = {},
  onOpenAccountModal,
  allState,
  onResetDatabase,
  onImportDatabase,
  onOpenActivityFeed,
  spotifyProps,
  appleWatchProps,
  otaStatus = null,
  onCheckOnlineUpdate,
  onApplyOnlineUpdate,
  onForceCleanRefresh,
  onForceSync
}) {
  const [profileForm, setProfileForm] = useState(userProfile);

  useEffect(() => {
    setProfileForm(userProfile);
  }, [userProfile]);
  const [syncStatus, setSyncStatus] = useState('saved'); // 'saved', 'syncing', 'just_saved', 'error'
  const [successMsg, setSuccessMsg] = useState('');
  const [backendLive, setBackendLive] = useState(null); // null = checking, true = online, false = offline/static
  const [showDeleteAccountConfirm, setShowDeleteAccountConfirm] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState('');
  const [pendingRestore, setPendingRestore] = useState(null);
  const [restoreInputKey, setRestoreInputKey] = useState(0);
  const [showFileOptions, setShowFileOptions] = useState(true);
  const [autoOtaOn, setAutoOtaOn] = useState(() => getAutoOtaEnabled());
  const nativeShell = getInstalledNativeShellInfo();

  useEffect(() => {
    let active = true;
    if (isStaticOnlyHost()) {
      setBackendLive(false);
      return;
    }
    checkBackendHealth().then((res) => {
      if (active) setBackendLive(Boolean(res && res.status === 'ok'));
    });
    return () => { active = false; };
  }, []);

  const isImperialProfile = (userProfile?.unitSystem || 'metric') === 'imperial';
  const isImperialForm = (profileForm?.unitSystem || 'metric') === 'imperial';
  const isGuest = Boolean(accountSession?.account?.isGuest);
  const { themeMode, systemIsDark, setThemeMode } = useAppTheme();
  const { lang, setLanguage, t } = useAppLanguage();

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setUserProfile(profileForm);
    if (isGuest) {
      setSyncStatus('just_saved');
      setTimeout(() => setSyncStatus('saved'), 2200);
      showNotice('Saved safely on your phone!');
      return;
    }
    setSyncStatus('syncing');

    // Sync to cloud backend
    const nextPayload = { ...allState, userProfile: profileForm };
    const result = onForceSync ? await onForceSync(nextPayload) : await syncBackendData(nextPayload);

    if (result?.success) {
      setSyncStatus('saved');
      showNotice('Profile saved and backed up!');
    } else {
      setSyncStatus(backendLive ? 'error' : 'saved');
      showNotice(backendLive ? 'Saved on your phone · cloud sync busy.' : 'Saved on your phone.');
    }
  };

  const handleForceSync = async () => {
    if (isGuest) {
      setSyncStatus('just_saved');
      setTimeout(() => setSyncStatus('saved'), 2200);
      showNotice('Saved safely on your phone!');
      showSunriseToast('Saved on your phone!');
      return;
    }
    setSyncStatus('syncing');
    const result = onForceSync ? await onForceSync(allState) : await syncBackendData(allState);
    if (result?.success) {
      setSyncStatus('just_saved');
      setTimeout(() => setSyncStatus('saved'), 2400);
      showNotice('Everything is backed up!');
      showSunriseToast('Everything is backed up!');
    } else {
      setSyncStatus(backendLive ? 'error' : 'saved');
      setTimeout(() => setSyncStatus('saved'), 3000);
      showNotice(backendLive ? 'Saved on phone · cloud unreachable right now.' : 'Saved safely on your phone.');
      showSunriseToast(backendLive ? 'Saved on phone — try again when online' : 'Saved on your phone');
    }
  };

  const handleExportJSON = () => {
    try {
      const blob = new Blob([JSON.stringify(allState, null, 2)], { type: 'application/json' });
      const blobUrl = URL.createObjectURL(blob);
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute('href', blobUrl);
      downloadAnchor.setAttribute('download', `tribe_backup_${getLocalDateString()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
      showNotice('Copy saved to your phone!');
      showSunriseToast('Backup copy saved!');
    } catch {
      showNotice('Could not save a backup copy right now.');
    }
  };

  const handleSelectRestoreFile = async (e) => {
    const file = e.target.files?.[0];
    setRestoreInputKey((k) => k + 1);
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const result = validateTribeBackup(parsed);
      if (!result.valid) {
        showSunriseToast(result.error, 'error');
        showNotice(result.error);
        return;
      }
      setPendingRestore({ fileName: file.name, ...result });
    } catch {
      const msg = 'Could not read that file — choose a TRIBE backup file.';
      showSunriseToast(msg, 'error');
      showNotice(msg);
    }
  };

  const showNotice = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  return (
    <div className="space-y-5 pb-24 animate-fade-in select-none">
      
      {/* Header */}
      <div>
        <h1 className="text-3xl sm:text-4xl font-condensed font-black text-[#16151a] tracking-wider uppercase flex items-center gap-2.5">
          <User className="w-7 h-7 sm:w-8 sm:h-8 text-[#ff5a1f] shrink-0" /> {t('profile_title')}
        </h1>
        <p className="text-xs text-[#8a8578] mt-0.5 font-sans">
          {t('profile_sub')}
        </p>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-2xl bg-[#ff5a1f]/15 border border-[#ff5a1f]/40 text-[#ff5a1f] text-xs font-bold flex items-center gap-2 animate-bounce-short">
          <Check className="w-4 h-4 stroke-[3]" /> {successMsg}
        </div>
      )}

      {/* Athlete Identity Card */}
      <FlutterCard interactive={false} className="p-5 flex items-center gap-4">
        {accountSession?.account?.avatarUrl ? (
          <img
            src={accountSession.account.avatarUrl}
            alt={userProfile?.name || 'Athlete'}
            className="w-16 h-16 rounded-2xl object-cover shadow-lg shrink-0 border-2 border-[#ff5a1f]/60"
          />
        ) : (
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center text-black text-3xl shadow-lg shrink-0 font-condensed font-black"
            style={{ backgroundColor: profiles.find((p) => p.id === activeProfileId)?.avatarColor || '#ff5a1f' }}
          >
            {(userProfile?.name || 'A').charAt(0).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-bold text-[#16151a] tracking-tight">{userProfile?.name || 'Athlete'}</h2>
          </div>
          {accountSession?.account?.gmail && (
            <div className="text-xs text-[#8a8578] mt-0.5 truncate">
              {accountSession.account.gmail}
            </div>
          )}
          <div className="flex items-center gap-1.5 mt-2 text-[11px] text-[#8a8578] font-semibold flex-wrap">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ff5a1f]/10 text-[#ff5a1f] whitespace-nowrap">
              <AnimatedFlameIcon className="w-3 h-3 text-[#ff5a1f] fill-current" /> {userProfile?.streak || 1} Day Streak
            </span>
            <span className="font-mono text-[#16151a] font-bold px-2 py-0.5 rounded-full bg-[#faf5ee] border border-[#efe8dc] whitespace-nowrap">
              {isImperialProfile ? `${kgToLbs(userProfile?.currentWeightKg || 70)} lbs` : `${userProfile?.currentWeightKg || 70} kg`}
            </span>
            <span className="font-mono text-[#4a463d] font-bold px-2 py-0.5 rounded-full bg-[#faf5ee] border border-[#efe8dc] whitespace-nowrap">
              {isImperialProfile ? `${((userProfile?.heightCm || 175) / 2.54).toFixed(1)} in` : `${userProfile?.heightCm || 175} cm`}
            </span>
            <span className="text-[#ff5a1f] font-mono font-bold px-2 py-0.5 rounded-full bg-[#ff5a1f]/10 whitespace-nowrap">
              BMI {calculateBMI(userProfile?.currentWeightKg || 70, userProfile?.heightCm || 175).bmi}
            </span>
            <span className="text-[#4a463d] font-mono px-2 py-0.5 rounded-full bg-[#faf5ee] border border-[#efe8dc] whitespace-nowrap">
              {userProfile?.bodyFatPercent || 15}% BF
            </span>
          </div>
        </div>
      </FlutterCard>

      {/* Appearance & Theme Switcher */}
      <FlutterCard interactive={false} className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#efe8dc]">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#ff5a1f] shrink-0" />
            <h3 className="font-bold text-[#16151a] text-base whitespace-nowrap">
              {t('appearance_title')}
            </h3>
          </div>
          <span className="font-mono text-[10px] font-bold uppercase text-[#ff5a1f] whitespace-nowrap shrink-0">
            {themeMode === 'dark'
              ? 'Night Ember'
              : themeMode === 'system'
                ? `Auto · ${systemIsDark ? 'Dark' : 'Light'}`
                : 'Sunrise Light'}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'system', label: 'Auto', sub: 'Phone', icon: Laptop },
            { id: 'light', label: 'Light', icon: Sun },
            { id: 'dark', label: 'Dark', icon: Moon }
          ].map((opt) => {
            const Icon = opt.icon;
            const active = themeMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setThemeMode(opt.id)}
                className={`py-2.5 px-2 rounded-2xl border font-bold text-xs flex items-center justify-center gap-1.5 transition-all active:scale-95 ${
                  active
                    ? 'bg-[#ff5a1f] border-[#ff5a1f] text-white shadow-md shadow-[#ff5a1f]/20'
                    : 'bg-[#faf5ee] border-[#efe8dc] text-[#4a463d] hover:text-[#16151a]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap">{opt.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-[#8a8578] leading-relaxed">
          {themeMode === 'system'
            ? `Follows your phone automatically (${systemIsDark ? 'Dark' : 'Light'} right now).`
            : 'Choose Auto anytime to match your phone.'}
        </p>
        <div className="pt-2 border-t border-[#efe8dc] flex items-center justify-between gap-3">
          <span className="text-xs font-bold text-[#16151a]">{t('language_label')}</span>
          <div className="flex items-center gap-1 p-1 rounded-full bg-[#faf5ee] border border-[#efe8dc]">
            {SUPPORTED_LANGUAGES.map((opt) => {
              const active = lang === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setLanguage(opt.id);
                    showSunriseToast(opt.id === 'hi' ? 'भाषा हिन्दी सेट हो गई' : 'Language set to English');
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                    active ? 'bg-[#ff5a1f] text-white' : 'text-[#8a8578] hover:text-[#16151a]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </FlutterCard>

      {/* App Updates Card */}
      <FlutterCard interactive={false} className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#efe8dc]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#0e9f8f]/12 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-[#0e9f8f]" />
            </div>
            <div>
              <h3 className="font-bold text-[#16151a] text-base leading-tight">
                App Updates
              </h3>
              <span className="text-[10.5px] text-[#8a8578]">
                Version {otaStatus?.webVersion || '2.1.0'}
              </span>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#0e9f8f]/12 text-[#0e9f8f] text-[10px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0e9f8f] animate-pulse" />
            <span>
              {otaStatus?.status === 'ready_deferred' || otaStatus?.status === 'applying'
                ? 'Ready'
                : autoOtaOn
                ? 'Auto On'
                : 'Manual'}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc]">
          <CheckCircle2 className="w-4 h-4 text-[#0e9f8f] shrink-0" />
          <span className="text-xs text-[#4a463d] font-medium leading-snug">
            {otaStatus?.message || "You're all up to date!"}
          </span>
        </div>

        {nativeShell && (
          <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] text-[11px]">
            <span className="text-[#4a463d] font-medium">
              Phone app · v{nativeShell.versionName}
            </span>
            <span className="font-bold text-[#0e9f8f] whitespace-nowrap">
              {nativeShell.isPlay ? 'Play Store' : 'Updates in-app'}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 py-0.5">
          <div>
            <div className="text-xs font-bold text-[#16151a]">Update automatically</div>
            <div className="text-[11px] text-[#8a8578]">
              Adds new features quietly — never during a workout
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-label="Update automatically"
            aria-checked={autoOtaOn}
            onClick={() => {
              const next = !autoOtaOn;
              setAutoOtaOn(next);
              setAutoOtaEnabled(next);
              showSunriseToast(next ? 'Auto-updates turned on' : 'Auto-updates turned off');
            }}
            className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
              autoOtaOn ? 'bg-[#0e9f8f]' : 'bg-[#e8e0d2]'
            }`}
          >
            <motion.span
              layout
              transition={FLUTTER_SPRING}
              className={`block w-5 h-5 rounded-full bg-white shadow absolute top-0.5 ${
                autoOtaOn ? 'left-[22px]' : 'left-0.5'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {onCheckOnlineUpdate && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              disabled={otaStatus?.status === 'checking'}
              onClick={onCheckOnlineUpdate}
              className="flex-1 py-2.5 px-3 rounded-2xl bg-[#faf5ee] hover:bg-white border border-[#efe8dc] text-[#16151a] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#ff5a1f] ${otaStatus?.status === 'checking' ? 'animate-spin' : ''}`} />
              <span>{otaStatus?.status === 'checking' ? 'Checking...' : 'Check Updates'}</span>
            </motion.button>
          )}
          {onForceCleanRefresh && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                showSunriseToast('Refreshing app safely...');
                onForceCleanRefresh();
              }}
              className="py-2.5 px-3.5 rounded-2xl bg-[#faf5ee] hover:bg-white border border-[#efe8dc] text-[#4a463d] font-bold text-xs whitespace-nowrap transition-colors"
              title="Refreshes the app while keeping all your workouts, meals & photos safe"
            >
              Refresh App
            </motion.button>
          )}
        </div>
        {otaStatus?.status === 'ready_deferred' && onApplyOnlineUpdate && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={onApplyOnlineUpdate}
            className="w-full py-2.5 px-4 rounded-2xl bg-[#ff5a1f] hover:bg-[#e84b12] text-white font-bold text-xs shadow-md shadow-[#ff5a1f]/20"
          >
            Apply New Update
          </motion.button>
        )}
      </FlutterCard>

      {/* Account & Profiles */}
      <FlutterCard interactive={false} className="p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#efe8dc]">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#ff5a1f]/12 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-[#ff5a1f]" />
            </div>
            <h3 className="font-bold text-[#16151a] text-base">
              Account &amp; Profiles
            </h3>
          </div>
          {onOpenProfileModal && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              onClick={() => onOpenProfileModal('list')}
              className="px-3 py-1.5 rounded-xl bg-[#faf5ee] border border-[#efe8dc] text-[#ff5a1f] font-bold text-xs"
            >
              Manage
            </motion.button>
          )}
        </div>
        {isGuest ? (
          <div className="p-3.5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 text-[10px] font-bold">
                <Smartphone className="w-3 h-3" /> On This Phone Only
              </span>
            </div>
            <p className="text-xs text-[#8a8578] leading-relaxed">
              You are trying TRIBE without an account. Everything saves privately on this phone — connect an account anytime to back it up.
            </p>
            {onOpenAccountModal && (
              <button
                type="button"
                onClick={() => onOpenAccountModal('account')}
                className="w-full py-2.5 rounded-xl bg-[#ff5a1f] hover:bg-[#e84b12] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-sm"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>Connect Account to Back Up</span>
              </button>
            )}
          </div>
        ) : (
          <p className="text-xs text-[#8a8578] leading-relaxed">
            Signed in as <strong className="text-[#16151a]">{accountSession?.account?.gmail || 'your email'}</strong>. Everything stays private to you.
          </p>
        )}

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {profiles.map((prof) => {
            const isActive = prof.id === activeProfileId;
            const pName = prof.data?.userProfile?.name || prof.name || 'Athlete';
            const color = prof.avatarColor || '#ff5a1f';
            return (
              <motion.button
                key={prof.id}
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => !isActive && onSwitchProfile?.(prof.id)}
                className={`px-3 py-2 rounded-2xl border flex items-center gap-2 shrink-0 transition-all ${
                  isActive
                    ? 'bg-white border-[#ff5a1f] text-[#16151a] shadow-sm'
                    : 'bg-white border-[#efe8dc] text-[#4a463d] hover:border-[#ff5a1f]/40'
                }`}
              >
                <span
                  className="w-6 h-6 rounded-lg flex items-center justify-center text-black text-xs font-black"
                  style={{ backgroundColor: color }}
                >
                  {pName.charAt(0).toUpperCase()}
                </span>
                <span className="text-xs font-bold whitespace-nowrap">{pName}</span>
                {isActive && <Check className="w-3.5 h-3.5 text-[#ff5a1f]" />}
              </motion.button>
            );
          })}
          {onOpenProfileModal && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => onOpenProfileModal('list')}
              className="px-3 py-2 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] text-xs font-bold text-[#4a463d] hover:text-[#16151a] shrink-0"
            >
              + Add / Switch
            </motion.button>
          )}
        </div>
      </FlutterCard>

      {/* REDESIGNED: Your Day & Sharing (Daily Reports) */}
      {onOpenAccountModal && (() => {
        const savedDaysCount = Object.keys(dailyArchives || {}).length || 1;
        return (
          <FlutterCard interactive={false} accent="coral" className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <motion.div
                  whileHover={{ rotate: -8, scale: 1.06 }}
                  transition={FLUTTER_BOUNCE}
                  className="w-10 h-10 rounded-2xl bg-[#ff5a1f]/15 flex items-center justify-center shrink-0"
                >
                  <Calendar className="w-5 h-5 text-[#ff5a1f]" />
                </motion.div>
                <div className="min-w-0">
                  <h3 className="font-bold text-[#16151a] text-base leading-tight">
                    Your Day &amp; Sharing
                  </h3>
                  <p className="text-[11px] text-[#8a8578] truncate">
                    Easy daily recap &amp; one-tap share
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#ff5a1f]/12 text-[#ff5a1f] text-[11px] font-bold whitespace-nowrap shrink-0">
                {savedDaysCount} {savedDaysCount === 1 ? 'day' : 'days'}
              </span>
            </div>

            {accountSession?.account ? (
              <div className="flex flex-wrap gap-1.5">
                {accountSession.account.gmail && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#faf5ee] border border-[#efe8dc] text-[11px] font-medium text-[#16151a] max-w-full">
                    <Mail className="w-3.5 h-3.5 text-[#ff5a1f] shrink-0" />
                    <span className="truncate">{accountSession.account.gmail}</span>
                  </span>
                )}
                {accountSession.account.phone && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#faf5ee] border border-[#efe8dc] text-[11px] font-medium text-[#16151a]">
                    <Phone className="w-3.5 h-3.5 text-[#0e9f8f] shrink-0" />
                    <span>{accountSession.account.phone}</span>
                  </span>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#8a8578] leading-relaxed px-3.5 py-2.5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc]">
                Sign in with Gmail or phone to save every day automatically and share it with one tap.
              </p>
            )}

            {/* 3 Interactive Quick Action Cards */}
            <div className="grid grid-cols-3 gap-2">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.94 }}
                transition={FLUTTER_BOUNCE}
                onClick={() => onOpenAccountModal('send')}
                className="p-3 rounded-2xl bg-[#ff5a1f] text-white shadow-md shadow-[#ff5a1f]/25 flex flex-col items-center gap-1.5 text-center"
              >
                <Send className="w-4 h-4" />
                <span className="text-xs font-extrabold leading-none">Share</span>
                <span className="text-[10px] text-white/80 leading-none">Today</span>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.94 }}
                transition={FLUTTER_BOUNCE}
                onClick={() => onOpenAccountModal('vault')}
                className="p-3 rounded-2xl bg-[#faf5ee] hover:bg-white border border-[#efe8dc] text-[#16151a] flex flex-col items-center gap-1.5 text-center transition-colors"
              >
                <History className="w-4 h-4 text-[#0e9f8f]" />
                <span className="text-xs font-extrabold leading-none">Past Days</span>
                <span className="text-[10px] text-[#8a8578] leading-none">
                  {savedDaysCount} saved
                </span>
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.94 }}
                transition={FLUTTER_BOUNCE}
                onClick={() => onOpenAccountModal('account')}
                className="p-3 rounded-2xl bg-[#faf5ee] hover:bg-white border border-[#efe8dc] text-[#16151a] flex flex-col items-center gap-1.5 text-center transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-[#ff5a1f]" />
                <span className="text-xs font-extrabold leading-none">
                  {accountSession?.account ? 'Settings' : 'Sign In'}
                </span>
                <span className="text-[10px] text-[#8a8578] leading-none">
                  {accountSession?.account ? 'Linked' : 'Free'}
                </span>
              </motion.button>
            </div>
          </FlutterCard>
        );
      })()}

      {/* REDESIGNED: Your Data & Backup (Friendly Storage & Sync) */}
      {(() => {
        const workoutsCount = allState?.workoutLogs?.length || 0;
        const weightsCount = allState?.weightLogs?.length || 0;
        const photosCount = allState?.photos?.length || 0;
        const updatesCount = allState?.activityLogs?.length || 0;
        const savedTiles = [
          { label: 'Workouts', count: workoutsCount, icon: Dumbbell, tint: 'bg-[#ff5a1f]/12', color: 'text-[#ff5a1f]' },
          { label: 'Weigh-ins', count: weightsCount, icon: Scale, tint: 'bg-[#0e9f8f]/12', color: 'text-[#0e9f8f]' },
          { label: 'Photos', count: photosCount, icon: Camera, tint: 'bg-[#ffd23f]/22', color: 'text-[#d97706]' },
          { label: 'Updates', count: updatesCount, icon: Activity, tint: 'bg-rose-500/12', color: 'text-rose-500' }
        ];
        const isBackedUp = Boolean(backendLive) && !isGuest;
        const isSaving = syncStatus === 'syncing';
        const isJustSaved = syncStatus === 'just_saved';
        const isSyncError = syncStatus === 'error' && !isGuest;

        return (
          <FlutterCard interactive={false} accent="teal" className="p-5 space-y-4">
            {/* Friendly Hero Status Header */}
            <div className="flex items-center gap-3">
              <motion.div
                animate={isSaving ? { rotate: 360 } : isJustSaved ? { scale: [1, 1.15, 1] } : {}}
                transition={isSaving ? { duration: 1, repeat: Infinity, ease: 'linear' } : FLUTTER_SPRING}
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  isSyncError
                    ? 'bg-amber-500/15 text-amber-600'
                    : isJustSaved || isBackedUp
                      ? 'bg-[#0e9f8f]/15 text-[#0e9f8f]'
                      : 'bg-[#ff5a1f]/15 text-[#ff5a1f]'
                }`}
              >
                {isSaving ? (
                  <RefreshCw className="w-6 h-6" />
                ) : isJustSaved ? (
                  <CheckCircle2 className="w-6 h-6" />
                ) : isBackedUp && !isSyncError ? (
                  <Cloud className="w-6 h-6" />
                ) : (
                  <Smartphone className="w-6 h-6" />
                )}
              </motion.div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-bold text-[#16151a] text-base leading-tight">
                    Your Data &amp; Backup
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 whitespace-nowrap ${
                      isSyncError
                        ? 'bg-amber-500/15 text-amber-600'
                        : isBackedUp || isJustSaved
                          ? 'bg-[#0e9f8f]/12 text-[#0e9f8f]'
                          : 'bg-[#ff5a1f]/12 text-[#ff5a1f]'
                    }`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${isSyncError ? 'bg-amber-500' : isBackedUp || isJustSaved ? 'bg-[#0e9f8f]' : 'bg-[#ff5a1f]'} animate-pulse`} />
                    {isGuest ? 'On This Phone Only' : backendLive === null ? 'Checking' : isSyncError ? 'Retry Sync' : isJustSaved ? 'All Saved' : isBackedUp ? 'Safe Online' : 'On Phone'}
                  </span>
                </div>
                <p className="text-[11px] text-[#8a8578] mt-0.5 leading-snug">
                  {isGuest
                    ? 'Saved privately on this phone. Connect an account anytime to back up across devices.'
                    : 'Everything saves automatically as you log meals, workouts & photos.'}
                </p>
              </div>
            </div>

            {/* Interactive 4-Tile "What's Saved" Grid */}
            <div className="grid grid-cols-4 gap-2">
              {savedTiles.map((tile, idx) => {
                const Icon = tile.icon;
                return (
                  <motion.button
                    key={tile.label}
                    type="button"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...FLUTTER_SPRING, delay: idx * 0.04 }}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.93 }}
                    onClick={() => {
                      if (onOpenActivityFeed) {
                        onOpenActivityFeed();
                      } else {
                        showSunriseToast(`${tile.count} ${tile.label.toLowerCase()} saved safely`);
                      }
                    }}
                    className="p-2.5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] hover:border-[#0e9f8f]/40 flex flex-col items-center gap-1 text-center transition-colors"
                  >
                    <span className={`w-7 h-7 rounded-xl ${tile.tint} flex items-center justify-center`}>
                      <Icon className={`w-3.5 h-3.5 ${tile.color}`} />
                    </span>
                    <span className="font-condensed font-black text-xl leading-none text-[#16151a] tabular-nums">
                      <AnimatedCounter value={tile.count} />
                    </span>
                    <span className="text-[9.5px] font-bold text-[#8a8578] leading-tight truncate max-w-full">
                      {tile.label}
                    </span>
                  </motion.button>
                );
              })}
            </div>

            {/* Big Friendly Primary Save Button */}
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={FLUTTER_BOUNCE}
              disabled={isSaving}
              onClick={handleForceSync}
              className={`w-full py-3 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-md ${
                isJustSaved
                  ? 'bg-[#0e9f8f] text-white shadow-[#0e9f8f]/25'
                  : 'sunrise-btn tribe-interactive-shimmer text-white'
              }`}
            >
              {isSaving ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Saving your progress...</span>
                </>
              ) : isJustSaved ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>All Saved!</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isGuest ? 'Keep Saved on This Phone' : 'Save Everything Now'}</span>
                </>
              )}
            </motion.button>

            {/* Collapsible Friendly Backup File Options */}
            <div className="rounded-2xl border border-[#efe8dc] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowFileOptions((v) => !v)}
                className="w-full px-3.5 py-2.5 bg-[#faf5ee] flex items-center justify-between text-xs font-bold text-[#4a463d] hover:text-[#16151a] transition-colors"
              >
                <span>Keep or bring back a backup copy</span>
                <motion.span animate={{ rotate: showFileOptions ? 180 : 0 }} transition={{ duration: 0.2 }}>
                  <ChevronDown className="w-4 h-4" />
                </motion.span>
              </button>

              <AnimatePresence initial={false}>
                {showFileOptions && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="overflow-hidden"
                  >
                    <div className="p-3 bg-white space-y-2.5">
                      <div className="grid grid-cols-2 gap-2">
                        <motion.button
                          type="button"
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={handleExportJSON}
                          className="p-3 rounded-2xl bg-[#faf5ee] hover:bg-white border border-[#efe8dc] hover:border-[#ff5a1f]/40 flex flex-col items-start gap-1 text-left transition-colors"
                        >
                          <span className="w-8 h-8 rounded-xl bg-[#ff5a1f]/12 flex items-center justify-center">
                            <Download className="w-4 h-4 text-[#ff5a1f]" />
                          </span>
                          <span className="text-xs font-extrabold text-[#16151a]">Download Copy</span>
                          <span className="text-[10px] text-[#8a8578] leading-snug">
                            Save a file to your phone
                          </span>
                        </motion.button>

                        <motion.label
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.95 }}
                          className={`p-3 rounded-2xl bg-[#faf5ee] hover:bg-white border border-[#efe8dc] hover:border-[#0e9f8f]/40 flex flex-col items-start gap-1 text-left transition-colors cursor-pointer ${
                            !onImportDatabase ? 'opacity-50 pointer-events-none' : ''
                          }`}
                        >
                          <span className="w-8 h-8 rounded-xl bg-[#0e9f8f]/12 flex items-center justify-center">
                            <Upload className="w-4 h-4 text-[#0e9f8f]" />
                          </span>
                          <span className="text-xs font-extrabold text-[#16151a]">Restore Copy</span>
                          <span className="text-[10px] text-[#8a8578] leading-snug">
                            Open a saved backup file
                          </span>
                          <input
                            key={restoreInputKey}
                            type="file"
                            accept=".json,application/json"
                            onChange={handleSelectRestoreFile}
                            aria-label="Restore TRIBE backup copy"
                            className="sr-only"
                          />
                        </motion.label>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#efe8dc]">
                        <button
                          type="button"
                          onClick={onOpenActivityFeed}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#ff5a1f] hover:underline"
                        >
                          <Activity className="w-3.5 h-3.5" />
                          <span>See Recent Activity ({updatesCount})</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={onResetDatabase}
                          className="text-[11px] font-bold text-[#8a8578] hover:text-rose-500 transition-colors"
                        >
                          Start fresh
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <ConfirmDialog
              isOpen={Boolean(pendingRestore)}
              title="Restore this backup?"
              message={
                pendingRestore
                  ? `Bring back "${pendingRestore.fileName}" (${pendingRestore.summary.workouts} workouts, ${pendingRestore.summary.weights} weigh-ins, ${pendingRestore.summary.measurements} measurements, ${pendingRestore.summary.photos} photos)?`
                  : ''
              }
              confirmText="Restore Copy"
              onCancel={() => setPendingRestore(null)}
              onConfirm={() => {
                if (pendingRestore?.data && onImportDatabase) {
                  onImportDatabase(pendingRestore.data);
                  showNotice('Backup copy restored!');
                  showSunriseToast('Backup copy restored!');
                }
                setPendingRestore(null);
              }}
            />
          </FlutterCard>
        );
      })()}

      {/* Edit Targets & Profile Form */}
      <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-xl">
        <h3 className="font-condensed font-black uppercase text-[#16151a] tracking-wider text-base mb-3">Physique Targets & Goals</h3>

        <form onSubmit={handleSaveProfile} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#8a8578] mb-1">Athlete Name</label>
              <input
                type="text"
                value={profileForm.name || ''}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] text-xs font-semibold focus:border-[#ff5a1f] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#8a8578] mb-1">Display Units</label>
              <select
                value={profileForm.unitSystem || 'metric'}
                onChange={(e) => setProfileForm({ ...profileForm, unitSystem: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] text-xs font-semibold focus:border-[#ff5a1f] focus:outline-none"
              >
                <option value="metric">Metric (kg / cm)</option>
                <option value="imperial">Imperial (lbs / in)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-mono font-bold uppercase text-[#8a8578] mb-1">
                Weight ({isImperialForm ? 'lbs' : 'kg'})
              </label>
              <input
                type="number"
                step="0.1"
                value={
                  isImperialForm
                    ? Number(kgToLbs(profileForm.currentWeightKg || 70)).toFixed(1)
                    : (profileForm.currentWeightKg || '')
                }
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  setProfileForm({
                    ...profileForm,
                    currentWeightKg: isImperialForm ? Number(lbsToKg(val).toFixed(2)) : val
                  });
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] font-mono text-xs font-bold focus:border-[#ff5a1f] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono font-bold uppercase text-[#ff5a1f] mb-1">
                Height ({isImperialForm ? 'in' : 'cm'})
              </label>
              <input
                type="number"
                step="0.5"
                value={
                  isImperialForm
                    ? Number(((profileForm.heightCm || 175) / 2.54).toFixed(1))
                    : (profileForm.heightCm || '')
                }
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  setProfileForm({
                    ...profileForm,
                    heightCm: isImperialForm ? Number((val * 2.54).toFixed(1)) : val
                  });
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#ff5a1f]/50 text-[#16151a] font-mono text-xs font-bold focus:border-[#ff5a1f] focus:outline-none shadow-sm shadow-[#ff5a1f]/10"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono font-bold uppercase text-[#8a8578] mb-1">
                Goal ({isImperialForm ? 'lbs' : 'kg'})
              </label>
              <input
                type="number"
                step="0.1"
                value={
                  isImperialForm
                    ? Number(kgToLbs(profileForm.targetWeightKg || 70)).toFixed(1)
                    : (profileForm.targetWeightKg || '')
                }
                onChange={(e) => {
                  const val = parseFloat(e.target.value) || 0;
                  setProfileForm({
                    ...profileForm,
                    targetWeightKg: isImperialForm ? Number(lbsToKg(val).toFixed(2)) : val
                  });
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] font-mono text-xs font-bold focus:border-[#ff5a1f] focus:outline-none"
              />
            </div>
          </div>

          {/* Live Dynamic BMI Calculator Card */}
          {(() => {
            const calculated = calculateBMI(profileForm.currentWeightKg, profileForm.heightCm);
            return (
              <div className="p-3.5 rounded-2xl bg-white border border-[#efe8dc] flex items-center justify-between">
                <div>
                  <div className="text-[10px] font-mono font-bold text-[#8a8578] uppercase tracking-widest flex items-center gap-1.5">
                    <Scale className="w-3.5 h-3.5 text-[#ff5a1f]" />
                    <span>Real-Time BMI Calculator</span>
                  </div>
                  <div className="flex items-baseline gap-2 mt-1">
                    <span className="text-3xl font-condensed font-black text-[#16151a] leading-none">
                      {calculated.bmi || '--'}
                    </span>
                    <span className="text-[10px] font-mono text-[#8a8578]">kg/m²</span>
                    <span className={`text-xs font-bold ${calculated.color}`}>
                      • {calculated.category}
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-[11px] font-bold text-[#0e9f8f] whitespace-nowrap">
                    Healthy range
                  </div>
                  <div className="text-[11px] font-mono text-[#8a8578] mt-0.5 whitespace-nowrap">
                    BMI 18.5 – 24.9
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#8a8578] mb-1">Daily Calories (kcal)</label>
              <input
                type="number"
                value={profileForm.dailyCalorieGoal ?? ''}
                onChange={(e) => setProfileForm({ ...profileForm, dailyCalorieGoal: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] font-mono text-xs font-bold focus:border-[#ff5a1f] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#8a8578] mb-1">Protein Goal (g)</label>
              <input
                type="number"
                value={profileForm.dailyProteinGoal ?? ''}
                onChange={(e) => setProfileForm({ ...profileForm, dailyProteinGoal: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] font-mono text-xs font-bold focus:border-[#ff5a1f] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#8a8578] mb-1">Carbs Goal (g)</label>
              <input
                type="number"
                value={profileForm.dailyCarbsGoal ?? ''}
                onChange={(e) => setProfileForm({ ...profileForm, dailyCarbsGoal: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] font-mono text-xs font-bold focus:border-[#ff5a1f] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-[#8a8578] mb-1">Fat Goal (g)</label>
              <input
                type="number"
                value={profileForm.dailyFatGoal ?? ''}
                onChange={(e) => setProfileForm({ ...profileForm, dailyFatGoal: parseInt(e.target.value, 10) || 0 })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#efe8dc] text-[#16151a] font-mono text-xs font-bold focus:border-[#ff5a1f] focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="w-full py-3.5 rounded-2xl bg-[#ff5a1f] hover:bg-[#e84b12] active:scale-[0.98] text-white font-condensed font-black text-sm uppercase tracking-wider shadow-xl shadow-[#ff5a1f]/25 transition-all"
            >
              Save & Sync Changes
            </button>
          </div>
        </form>
      </div>

      {/* Connected Apps & Wearables Hub */}
      {spotifyProps && (
        <SpotifyMonitorCard {...spotifyProps} />
      )}
      {appleWatchProps && (
        <AppleWatchSyncCard {...appleWatchProps} />
      )}

      {/* Legal, Privacy & Account Deletion (Google Play Requirement) */}
      <div className="p-5 rounded-3xl bg-white border border-[#efe8dc] shadow-md space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0e9f8f]" />
            <h3 className="text-xs font-condensed font-black uppercase tracking-wider text-[#16151a]">
              Privacy, Security &amp; Data
            </h3>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-[#0e9f8f]/12 text-[#0e9f8f] text-[10px] font-bold">
            Protected
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold">
          <div className="p-2 rounded-xl bg-[#faf5ee] border border-[#efe8dc] text-center text-[#16151a]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0e9f8f] mx-auto mb-0.5" />
            Private Lock
          </div>
          <div className="p-2 rounded-xl bg-[#faf5ee] border border-[#efe8dc] text-center text-[#16151a]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0e9f8f] mx-auto mb-0.5" />
            HTTPS Only
          </div>
          <div className="p-2 rounded-xl bg-[#faf5ee] border border-[#efe8dc] text-center text-[#16151a]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0e9f8f] mx-auto mb-0.5" />
            No Ad Tracking
          </div>
        </div>
        <p className="text-[11px] text-[#8a8578] leading-relaxed">
          Manage your privacy policies, sign out across all phones and browsers, or permanently erase your account and data.
        </p>
        <div className="grid grid-cols-3 gap-2 text-[11px] font-bold">
          <a
            href="./privacy.html"
            target="_blank"
            rel="noopener noreferrer"
            className="text-center py-2 px-2 rounded-xl bg-[#faf5ee] border border-[#efe8dc] hover:border-[#ff5a1f]/50 text-[#16151a]"
          >
            Privacy
          </a>
          <a
            href="./terms.html"
            target="_blank"
            rel="noopener noreferrer"
            className="text-center py-2 px-2 rounded-xl bg-[#faf5ee] border border-[#efe8dc] hover:border-[#ff5a1f]/50 text-[#16151a]"
          >
            Terms
          </a>
          <a
            href="./delete-account.html"
            target="_blank"
            rel="noopener noreferrer"
            className="text-center py-2 px-2 rounded-xl bg-[#faf5ee] border border-[#efe8dc] hover:border-[#ff5a1f]/50 text-[#16151a]"
          >
            Data Info
          </a>
        </div>
        {accountSession?.token && !isGuest && (
          <button
            type="button"
            onClick={async () => {
              await apiLogoutAccount().catch(() => {});
              clearAllUserDataStorage();
              showSunriseToast('Signed out on all devices');
              window.location.reload();
            }}
            className="w-full py-2.5 rounded-xl bg-[#faf5ee] hover:bg-[#efe8dc] border border-[#efe8dc] text-[#16151a] text-xs font-bold transition-colors"
          >
            Sign Out All Devices
          </button>
        )}
        {deleteAccountError && (
          <div className="text-[11px] font-mono text-rose-600 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
            {deleteAccountError}
          </div>
        )}
        <button
          type="button"
          disabled={isDeletingAccount}
          onClick={() => {
            setDeleteAccountError('');
            setShowDeleteAccountConfirm(true);
          }}
          className="w-full py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-600 text-xs font-bold transition-colors disabled:opacity-60"
        >
          {isDeletingAccount ? 'Deleting Account...' : 'Delete Account & Data'}
        </button>
      </div>

      <ConfirmDialog
        isOpen={showDeleteAccountConfirm}
        title="Delete Account & Data?"
        message="This permanently deletes your TRIBE cloud account (if signed in) and immediately erases all workouts, meals, weights, photos, measurements, and step history from this device."
        confirmText={isDeletingAccount ? 'Deleting...' : 'Permanently Delete'}
        variant="danger"
        onCancel={() => setShowDeleteAccountConfirm(false)}
        onConfirm={async () => {
          setShowDeleteAccountConfirm(false);
          setDeleteAccountError('');
          setIsDeletingAccount(true);
          try {
            if (accountSession?.token && !isGuest && !isStaticOnlyHost()) {
              const res = await apiDeleteAccount();
              if (!res?.ok && res?.status !== 401 && res?.status !== 404) {
                setDeleteAccountError(
                  res?.data?.error || 'Could not delete your online account right now. Check your internet and try again.'
                );
                setIsDeletingAccount(false);
                return;
              }
            }
          } catch {
            setDeleteAccountError('Network error while deleting cloud account. Check your connection and try again.');
            setIsDeletingAccount(false);
            return;
          }
          clearAllUserDataStorage();
          window.location.reload();
        }}
      />

    </div>
  );
}
