import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Mail,
  Phone,
  Lock,
  ShieldCheck,
  Send,
  Calendar,
  Download,
  Copy,
  Check,
  LogOut,
  MessageCircle,
  MessageSquare,
  FileText,
  BookmarkCheck,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  Flame,
  Utensils,
  Dumbbell,
  Footprints,
  Scale,
  Droplets,
  ChevronDown,
  Sparkles,
  History
} from 'lucide-react';
import {
  apiAccountLogin,
  apiGetAccountSession,
  apiUpdateAccountContact,
  apiSaveDailyReport,
  apiSendDailyReport,
  setStoredAccountSession,
  clearStoredAccountSession,
  getStoredAccountSession
} from '../utils/apiClient';
import {
  buildDailyReport,
  buildDailyArchivesCsv,
  getTodayIsoDate,
  normalizeEmail,
  normalizePhone,
  phoneDigitsOnly
} from '../utils/dailyReportFormatter';
import { FLUTTER_SPRING, FLUTTER_BOUNCE } from './MotionPrimitives';
import { showSunriseToast } from '../utils/celebrate';

function formatFriendlyDate(isoStr) {
  if (!isoStr || typeof isoStr !== 'string') return '';
  const parts = isoStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoStr;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
}

export default function AccountSyncModal({
  isOpen,
  onClose,
  initialTab = 'account', // 'account' | 'send' | 'vault'
  accountSession,
  onAccountSessionChange,
  onHydrateDatabaseFromAccount,
  currentSnapshot,
  dailyArchives = {},
  onUpsertDailyArchive
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [authMode, setAuthMode] = useState('auto');
  const [gmailInput, setGmailInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [savedWebhookUrl, setSavedWebhookUrl] = useState('');
  const [autoDailySave, setAutoDailySave] = useState(true);
  const [autoDailyEmail, setAutoDailyEmail] = useState(true);

  const [selectedDate, setSelectedDate] = useState(getTodayIsoDate());
  const [showTextPreview, setShowTextPreview] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [capabilities, setCapabilities] = useState({
    serverEmailConfigured: false,
    serverSmsConfigured: false,
    serverWebhookConfigured: false
  });

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab || 'account');
    setErrorMsg('');
    setStatusMsg('');
    setShowTextPreview(false);
    const acc = accountSession?.account;
    if (acc) {
      setGmailInput(acc.gmail || '');
      setPhoneInput(acc.phone || '');
      setNameInput(acc.name || '');
      setSavedWebhookUrl(acc.customWebhookUrl || '');
      setAutoDailySave(acc.autoDailySave !== false);
      setAutoDailyEmail(acc.autoDailyEmail !== false);
    }
    apiGetAccountSession().then((res) => {
      if (res?.ok && res.data?.capabilities) {
        setCapabilities(res.data.capabilities);
      }
    });
  }, [isOpen, initialTab, accountSession]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const activeAccount = accountSession?.account || null;

  const sortedSavedDates = useMemo(() => {
    const keys = Object.keys(dailyArchives || {});
    const today = getTodayIsoDate();
    if (!keys.includes(today)) keys.push(today);
    return keys.sort((a, b) => String(b || '').localeCompare(String(a || '')));
  }, [dailyArchives]);

  const previewReport = useMemo(() => {
    const today = getTodayIsoDate();
    if (selectedDate !== today && dailyArchives?.[selectedDate]?.preciseText) {
      return dailyArchives[selectedDate];
    }
    return buildDailyReport(currentSnapshot, selectedDate, activeAccount || {});
  }, [selectedDate, dailyArchives, currentSnapshot, activeAccount]);

  const stats = previewReport?.structured || {};
  const caloriesVal = Number(stats.nutrition?.calories ?? 0);
  const proteinVal = Math.round(Number(stats.nutrition?.protein ?? 0));
  const workoutsCount = Number(stats.workouts?.count ?? 0);
  const stepsVal = Number(stats.activity?.steps ?? 0);
  const weightVal = stats.body?.weightKg;
  const waterVal = stats.nutrition?.waterMl ?? (stats.nutrition?.waterGlasses ? stats.nutrition.waterGlasses * 250 : 0);

  const quickLinks = useMemo(() => {
    const cleanEmail = normalizeEmail(gmailInput || activeAccount?.gmail || '');
    const digits = phoneDigitsOnly(phoneInput || activeAccount?.phone || '');
    const subj = encodeURIComponent(
      previewReport.subject || `My TRIBE Day (${formatFriendlyDate(selectedDate)})`
    );
    const body = encodeURIComponent(previewReport.preciseText || '');
    return {
      gmailComposeUrl: cleanEmail
        ? `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(cleanEmail)}&su=${subj}&body=${body}`
        : '',
      mailtoUrl: cleanEmail ? `mailto:${cleanEmail}?subject=${subj}&body=${body}` : '',
      whatsappUrl: digits ? `https://wa.me/${digits}?text=${body}` : '',
      smsUrl: digits ? `sms:${digits}?body=${body}` : ''
    };
  }, [gmailInput, phoneInput, activeAccount, previewReport, selectedDate]);

  if (!isOpen) return null;

  const handleLoginOrCreate = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    const gmail = normalizeEmail(gmailInput);
    const phone = normalizePhone(phoneInput);
    if (!gmail) {
      setErrorMsg('Please enter your Gmail or email address.');
      return;
    }
    if (!passcodeInput || passcodeInput.trim().length < 4) {
      setErrorMsg('Please choose a PIN of at least 4 characters.');
      return;
    }

    setIsBusy(true);
    try {
      const res = await apiAccountLogin({
        gmail,
        phone,
        passcode: passcodeInput.trim(),
        name: nameInput.trim(),
        mode: authMode,
        currentSnapshot
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Could not sign in right now. Please try again.');
        return;
      }
      const nextSession = {
        token: res.data.token,
        account: res.data.account
      };
      setStoredAccountSession(nextSession);
      onAccountSessionChange?.(nextSession);
      if (res.data.capabilities) setCapabilities(res.data.capabilities);
      if (res.data.database) {
        onHydrateDatabaseFromAccount?.(res.data.database);
      }
      setPasscodeInput('');
      const msg = res.data.isNewAccount
        ? 'Welcome! Your account is ready and your progress is backed up.'
        : 'Welcome back! Your saved progress is loaded.';
      setStatusMsg(msg);
      showSunriseToast(msg);
    } finally {
      setIsBusy(false);
    }
  };

  const handleUpdateContact = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setStatusMsg('');
    if (!normalizeEmail(gmailInput)) {
      setErrorMsg('Please enter a valid Gmail or email address.');
      return;
    }
    setIsBusy(true);
    try {
      const res = await apiUpdateAccountContact({
        gmail: gmailInput.trim(),
        phone: phoneInput.trim(),
        name: nameInput.trim(),
        autoDailySave,
        autoDailyEmail,
        customWebhookUrl: savedWebhookUrl
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Could not save your settings right now.');
        return;
      }
      const prev = getStoredAccountSession();
      const updated = { ...(prev || accountSession), account: res.data.account };
      setStoredAccountSession(updated);
      onAccountSessionChange?.(updated);
      setStatusMsg('Settings saved!');
      showSunriseToast('Account settings saved');
    } finally {
      setIsBusy(false);
    }
  };

  const handleSignOut = () => {
    clearStoredAccountSession();
    onAccountSessionChange?.(null);
    setPasscodeInput('');
    setStatusMsg('Signed out safely. Sign in anytime to see your progress.');
  };

  const handleSaveTodaySnapshot = async (dateToSave = selectedDate) => {
    setErrorMsg('');
    setStatusMsg('');
    setIsBusy(true);
    try {
      const built = buildDailyReport(currentSnapshot, dateToSave, activeAccount || {});
      onUpsertDailyArchive?.(dateToSave, built);
      if (activeAccount) {
        const res = await apiSaveDailyReport({ date: dateToSave, snapshot: currentSnapshot });
        if (res.ok) {
          const msg = `Saved ${formatFriendlyDate(dateToSave)}! (${res.data.totalDaysArchived} days kept)`;
          setStatusMsg(msg);
          showSunriseToast(msg);
          return;
        }
      }
      const msg = `Saved ${formatFriendlyDate(dateToSave)} on this device!`;
      setStatusMsg(msg);
      showSunriseToast(msg);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDispatchAndSave = async (channel, openLinkAfter) => {
    setErrorMsg('');
    setStatusMsg('');
    setIsBusy(true);
    try {
      const built = buildDailyReport(
        currentSnapshot,
        selectedDate,
        activeAccount || { gmail: gmailInput, phone: phoneInput }
      );
      onUpsertDailyArchive?.(selectedDate, built);

      if (activeAccount) {
        const res = await apiSendDailyReport({
          date: selectedDate,
          channel,
          gmail: gmailInput.trim() || activeAccount?.gmail || '',
          phone: phoneInput.trim() || activeAccount?.phone || '',
          customWebhookUrl: savedWebhookUrl,
          snapshot: currentSnapshot
        });
        if (res.ok) {
          const del = res.data.delivery;
          if (channel === 'gmail' && del.serverEmailSent) {
            setStatusMsg(`Sent to ${gmailInput || activeAccount?.gmail}!`);
            showSunriseToast('Summary emailed!');
            return;
          }
          if (channel === 'mobile' && del.serverSmsSent) {
            setStatusMsg(`Text sent to ${phoneInput || activeAccount?.phone}!`);
            showSunriseToast('Text sent!');
            return;
          }
        }
      }

      if (openLinkAfter) {
        window.open(openLinkAfter, '_blank', 'noopener,noreferrer');
        setStatusMsg(`Saved ${formatFriendlyDate(selectedDate)} and opened your app to share.`);
      } else {
        setStatusMsg(`Saved ${formatFriendlyDate(selectedDate)}!`);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(previewReport.preciseText || '');
      setCopied(true);
      showSunriseToast('Summary copied!');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setErrorMsg('Copy is blocked here — tap Download instead.');
    }
  };

  const handleDownloadTxt = (reportObj = previewReport) => {
    const blob = new Blob([reportObj.preciseText || ''], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tribe_day_${reportObj.date}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showSunriseToast(`Saved ${formatFriendlyDate(reportObj.date)}`);
  };

  const handleDownloadHistory = () => {
    const combined = {
      ...dailyArchives,
      [getTodayIsoDate()]: buildDailyReport(currentSnapshot, getTodayIsoDate(), activeAccount || {})
    };
    const csv = buildDailyArchivesCsv(combined);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tribe_history_${getTodayIsoDate()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showSunriseToast(`Downloaded ${Object.keys(combined).length} days!`);
  };

  const summaryCards = [
    {
      label: 'Calories',
      value: caloriesVal.toLocaleString(),
      unit: 'kcal',
      icon: Flame,
      accent: 'text-[#ff5a1f]',
      tint: 'bg-[#ff5a1f]/12'
    },
    {
      label: 'Protein',
      value: `${proteinVal}g`,
      unit: 'today',
      icon: Utensils,
      accent: 'text-[#0e9f8f]',
      tint: 'bg-[#0e9f8f]/12'
    },
    {
      label: workoutsCount === 1 ? 'Workout' : 'Workouts',
      value: `${workoutsCount}`,
      unit: workoutsCount === 1 ? 'session' : 'sessions',
      icon: Dumbbell,
      accent: 'text-[#f59e0b]',
      tint: 'bg-[#ffd23f]/20'
    },
    {
      label: 'Steps',
      value: stepsVal.toLocaleString(),
      unit: 'walked',
      icon: Footprints,
      accent: 'text-[#ff5a1f]',
      tint: 'bg-[#ff5a1f]/12'
    },
    {
      label: 'Weight',
      value: weightVal ? `${weightVal}` : '—',
      unit: weightVal ? 'kg' : 'not set',
      icon: Scale,
      accent: 'text-[#16151a]',
      tint: 'bg-[#efe8dc]/70'
    },
    {
      label: 'Water',
      value: waterVal > 0 ? `${(waterVal / 1000).toFixed(1)}` : '0',
      unit: 'liters',
      icon: Droplets,
      accent: 'text-[#0e9f8f]',
      tint: 'bg-[#0e9f8f]/12'
    }
  ];

  const tabs = [
    { id: 'send', label: 'Summary' },
    { id: 'vault', label: `Past Days (${sortedSavedDates.length})` },
    { id: 'account', label: activeAccount ? 'Account' : 'Sign In' }
  ];

  const modal = (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={onClose}
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#16151a]/65 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={FLUTTER_SPRING}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white border border-[#efe8dc] p-5 shadow-2xl space-y-4 max-h-[86dvh] overflow-y-auto no-scrollbar"
      >
        {/* Friendly Header */}
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#efe8dc]">
          <div className="flex items-center gap-3 min-w-0">
            <motion.div
              whileHover={{ rotate: -8, scale: 1.05 }}
              transition={FLUTTER_BOUNCE}
              className="w-10 h-10 rounded-2xl bg-[#ff5a1f]/15 flex items-center justify-center shrink-0"
            >
              <Sparkles className="w-5 h-5 text-[#ff5a1f]" />
            </motion.div>
            <div className="min-w-0">
              <h3 className="font-condensed font-black text-xl text-[#16151a] uppercase tracking-wider leading-tight">
                Daily Summary
              </h3>
              <p className="text-[11px] text-[#8a8578] truncate">
                {activeAccount
                  ? activeAccount.gmail || activeAccount.phone
                  : 'Save & share your day in one tap'}
              </p>
            </div>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#faf5ee] hover:bg-[#efe8dc] text-[#4a463d] hover:text-[#16151a] flex items-center justify-center transition-colors shrink-0"
            aria-label="Close Daily Summary"
          >
            <X className="w-4 h-4" />
          </motion.button>
        </div>

        {/* Animated 3-Tab Pill Switcher */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#faf5ee] border border-[#efe8dc]">
          {tabs.map((t) => {
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTab(t.id);
                  setErrorMsg('');
                }}
                className={`relative py-2 px-1.5 rounded-xl text-[11px] font-bold transition-colors whitespace-nowrap ${
                  isActive ? 'text-white' : 'text-[#8a8578] hover:text-[#16151a]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="dailySummaryTabPill"
                    transition={FLUTTER_SPRING}
                    className="absolute inset-0 rounded-xl bg-[#ff5a1f] shadow-md shadow-[#ff5a1f]/25"
                  />
                )}
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Animated Status Banners */}
        <AnimatePresence mode="wait">
          {errorMsg && (
            <motion.div
              key="err"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="p-3 rounded-2xl bg-rose-500/12 border border-rose-500/30 text-rose-600 text-xs font-semibold flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </motion.div>
          )}
          {!errorMsg && statusMsg && (
            <motion.div
              key="ok"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="p-3 rounded-2xl bg-[#0e9f8f]/12 border border-[#0e9f8f]/30 text-[#0e9f8f] text-xs font-bold flex items-start gap-2"
            >
              <Check className="w-4 h-4 shrink-0 mt-0.5 stroke-[3]" />
              <span>{statusMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Animated Tab Content */}
        <AnimatePresence mode="wait">
          {/* TAB 1: FRIENDLY SUMMARY & ONE-TAP SHARE */}
          {activeTab === 'send' && (
            <motion.div
              key="tab-send"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-3.5"
            >
              {/* Date Picker Row */}
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-[#faf5ee] border border-[#efe8dc]">
                <div className="flex items-center gap-2 text-xs font-bold text-[#16151a]">
                  <Calendar className="w-4 h-4 text-[#ff5a1f]" />
                  <span>{formatFriendlyDate(selectedDate)}</span>
                </div>
                <input
                  type="date"
                  value={selectedDate}
                  max={getTodayIsoDate()}
                  onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                  className="px-2.5 py-1 rounded-xl bg-white border border-[#efe8dc] text-[11px] font-mono text-[#16151a] focus:border-[#ff5a1f] focus:outline-none"
                />
              </div>

              {/* Clean Visual Daily Summary Cards */}
              <div className="grid grid-cols-3 gap-2">
                {summaryCards.map((c, idx) => {
                  const Icon = c.icon;
                  return (
                    <motion.div
                      key={c.label}
                      initial={{ opacity: 0, scale: 0.9, y: 8 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ ...FLUTTER_SPRING, delay: idx * 0.04 }}
                      whileHover={{ y: -2 }}
                      className="p-2.5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] text-center space-y-1"
                    >
                      <div className={`w-7 h-7 mx-auto rounded-xl ${c.tint} flex items-center justify-center`}>
                        <Icon className={`w-3.5 h-3.5 ${c.accent}`} />
                      </div>
                      <div className="font-condensed font-black text-xl leading-none text-[#16151a] tabular-nums">
                        {c.value}
                      </div>
                      <div className="text-[10px] font-bold text-[#8a8578] leading-tight">
                        {c.label}
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Optional Collapsible Text Preview */}
              <div className="rounded-2xl border border-[#efe8dc] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowTextPreview((v) => !v)}
                  className="w-full px-3.5 py-2.5 bg-[#faf5ee] flex items-center justify-between text-xs font-bold text-[#4a463d] hover:text-[#16151a] transition-colors"
                >
                  <span className="flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#ff5a1f]" />
                    {showTextPreview ? 'Hide message preview' : 'Preview message text'}
                  </span>
                  <motion.span animate={{ rotate: showTextPreview ? 180 : 0 }} transition={{ duration: 0.2 }}>
                    <ChevronDown className="w-4 h-4" />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {showTextPreview && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden bg-white"
                    >
                      <pre className="p-3 text-[11px] font-sans text-[#4a463d] whitespace-pre-wrap leading-relaxed max-h-44 overflow-y-auto">
                        {previewReport.preciseText}
                      </pre>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Optional Quick Recipient Fields when signed out */}
              {!activeAccount && (
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="email"
                    value={gmailInput}
                    onChange={(e) => setGmailInput(e.target.value)}
                    placeholder="Your email (optional)"
                    className="px-3 py-2 rounded-xl bg-[#faf5ee] border border-[#efe8dc] text-xs text-[#16151a] focus:border-[#ff5a1f] focus:outline-none"
                  />
                  <input
                    type="tel"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="Phone (optional)"
                    className="px-3 py-2 rounded-xl bg-[#faf5ee] border border-[#efe8dc] text-xs text-[#16151a] focus:border-[#ff5a1f] focus:outline-none"
                  />
                </div>
              )}

              {/* Primary Save Action */}
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                transition={FLUTTER_BOUNCE}
                disabled={isBusy}
                onClick={() => handleSaveTodaySnapshot(selectedDate)}
                className="sunrise-btn tribe-interactive-shimmer w-full py-3 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isBusy ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <BookmarkCheck className="w-4 h-4" />
                )}
                <span>Save Today</span>
              </motion.button>

              {/* Easy 2x2 Share Grid */}
              <div className="grid grid-cols-2 gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  disabled={!quickLinks.gmailComposeUrl || isBusy}
                  onClick={() => handleDispatchAndSave('gmail', quickLinks.gmailComposeUrl)}
                  className="py-2.5 px-3 rounded-2xl bg-[#faf5ee] hover:bg-white disabled:opacity-50 border border-[#efe8dc] text-[#16151a] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                  title={quickLinks.gmailComposeUrl ? 'Send your summary by email' : 'Add your email in Account first'}
                >
                  <Mail className="w-4 h-4 text-[#ff5a1f] shrink-0" />
                  <span>Email</span>
                  {!capabilities.serverEmailConfigured && <ExternalLink className="w-3 h-3 text-[#8a8578] shrink-0" />}
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  disabled={!quickLinks.whatsappUrl || isBusy}
                  onClick={() => handleDispatchAndSave('mobile', quickLinks.whatsappUrl)}
                  className="py-2.5 px-3 rounded-2xl bg-[#faf5ee] hover:bg-white disabled:opacity-50 border border-[#efe8dc] text-[#16151a] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                  title={quickLinks.whatsappUrl ? 'Share on WhatsApp' : 'Add your phone number in Account first'}
                >
                  <MessageCircle className="w-4 h-4 text-[#0e9f8f] shrink-0" />
                  <span>WhatsApp</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  disabled={!quickLinks.smsUrl || isBusy}
                  onClick={() => handleDispatchAndSave('mobile', quickLinks.smsUrl)}
                  className="py-2.5 px-3 rounded-2xl bg-[#faf5ee] hover:bg-white disabled:opacity-50 border border-[#efe8dc] text-[#16151a] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageSquare className="w-4 h-4 text-[#0e9f8f] shrink-0" />
                  <span>Text</span>
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={handleCopyText}
                  className="py-2.5 px-3 rounded-2xl bg-[#faf5ee] hover:bg-white border border-[#efe8dc] text-[#16151a] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-[#0e9f8f]" />
                  ) : (
                    <Copy className="w-4 h-4 text-[#8a8578]" />
                  )}
                  <span>{copied ? 'Copied!' : 'Copy'}</span>
                </motion.button>
              </div>

              {/* Clean Footer Links */}
              <div className="flex items-center justify-between gap-2 pt-1 text-[11px] font-bold">
                {quickLinks.mailtoUrl ? (
                  <a
                    href={quickLinks.mailtoUrl}
                    onClick={() => handleSaveTodaySnapshot(selectedDate)}
                    className="text-[#0e9f8f] hover:underline inline-flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" /> Open Mail App
                  </a>
                ) : (
                  <span className="text-[#8a8578] font-medium">Add email in Account to share faster</span>
                )}
                <button
                  type="button"
                  onClick={() => handleDownloadTxt(previewReport)}
                  className="text-[#ff5a1f] hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  <Download className="w-3 h-3" /> Save File
                </button>
              </div>

              {capabilities.serverEmailConfigured && activeAccount && (
                <div className="px-3 py-2 rounded-2xl bg-[#0e9f8f]/10 border border-[#0e9f8f]/25 flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold text-[#16151a]">
                    Nightly email summary
                  </span>
                  <span className="text-[#0e9f8f] font-bold">
                    {autoDailyEmail ? 'On · 9 PM' : 'Off'}
                  </span>
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 2: PAST DAYS HISTORY */}
          {activeTab === 'vault' && (
            <motion.div
              key="tab-vault"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#8a8578] flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-[#ff5a1f]" />
                  {sortedSavedDates.length} {sortedSavedDates.length === 1 ? 'day' : 'days'} saved
                </span>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={handleDownloadHistory}
                  className="px-3 py-1.5 rounded-xl bg-[#faf5ee] hover:bg-white border border-[#efe8dc] text-[#ff5a1f] text-[11px] font-bold flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" /> Save All
                </motion.button>
              </div>

              <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-0.5 no-scrollbar">
                {sortedSavedDates.map((dateStr, idx) => {
                  const isToday = dateStr === getTodayIsoDate();
                  const entry =
                    isToday || !dailyArchives?.[dateStr]
                      ? buildDailyReport(currentSnapshot, dateStr, activeAccount || {})
                      : dailyArchives[dateStr];
                  const st = entry?.structured || {};
                  const wCount = st.workouts?.count ?? 0;
                  return (
                    <motion.div
                      key={dateStr}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ ...FLUTTER_SPRING, delay: Math.min(idx * 0.03, 0.2) }}
                      className="p-3 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] hover:border-[#ff5a1f]/40 flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-[#16151a]">
                            {formatFriendlyDate(dateStr)}
                          </span>
                          {isToday && (
                            <span className="px-2 py-0.5 rounded-full bg-[#ff5a1f]/15 text-[#ff5a1f] text-[9px] font-bold uppercase">
                              Today
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#8a8578] mt-0.5 leading-snug">
                          {(st.nutrition?.calories ?? 0).toLocaleString()} kcal · {st.nutrition?.protein ?? 0}g protein ·{' '}
                          {wCount} {wCount === 1 ? 'workout' : 'workouts'} ·{' '}
                          {(st.activity?.steps ?? 0).toLocaleString()} steps
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.94 }}
                          onClick={() => {
                            setSelectedDate(dateStr);
                            setActiveTab('send');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-white hover:bg-[#ff5a1f] text-[#16151a] hover:text-white border border-[#efe8dc] text-[11px] font-bold transition-colors"
                        >
                          Open
                        </motion.button>
                        <motion.button
                          type="button"
                          whileTap={{ scale: 0.92 }}
                          onClick={() => handleDownloadTxt(entry)}
                          className="p-1.5 rounded-xl bg-white text-[#8a8578] hover:text-[#16151a] border border-[#efe8dc]"
                          title="Save file"
                          aria-label={`Download ${formatFriendlyDate(dateStr)}`}
                        >
                          <Download className="w-3.5 h-3.5" />
                        </motion.button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* TAB 3: FRIENDLY ACCOUNT & BACKUP */}
          {activeTab === 'account' && (!activeAccount || activeAccount.isGuest) && (
            <motion.form
              key="tab-login"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleLoginOrCreate}
              className="space-y-3"
            >
              <div className="p-3.5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] text-xs text-[#4a463d] leading-relaxed">
                {activeAccount?.isGuest ? (
                  <>
                    Your workouts and meals on this phone will stay with you. Connect your <strong className="text-[#ff5a1f]">Gmail</strong> below to back them up anywhere.
                  </>
                ) : (
                  <>
                    Sign in with your <strong className="text-[#ff5a1f]">Gmail</strong> to automatically keep your workouts, meals, and progress safe on any phone.
                  </>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                {[
                  { id: 'auto', label: 'Continue' },
                  { id: 'login', label: 'Sign In' },
                  { id: 'register', label: 'Create New' }
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAuthMode(m.id)}
                    className={`py-2 rounded-xl border font-bold transition-all ${
                      authMode === m.id
                        ? 'bg-[#ff5a1f]/12 border-[#ff5a1f]/50 text-[#ff5a1f]'
                        : 'bg-white border-[#efe8dc] text-[#8a8578]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#8a8578] mb-1 flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-[#ff5a1f]" /> Email Address
                </label>
                <input
                  type="email"
                  value={gmailInput}
                  onChange={(e) => setGmailInput(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf5ee] border border-[#efe8dc] text-xs text-[#16151a] focus:border-[#ff5a1f] focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-[#8a8578] mb-1 flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-[#0e9f8f]" /> Phone Number (optional)
                </label>
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="+91 9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf5ee] border border-[#efe8dc] text-xs text-[#16151a] focus:border-[#ff5a1f] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#8a8578] mb-1">Your Name</label>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#faf5ee] border border-[#efe8dc] text-xs text-[#16151a] focus:border-[#ff5a1f] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-[#8a8578] mb-1 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-[#ff5a1f]" /> Password / PIN
                  </label>
                  <input
                    type="password"
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="4+ chars"
                    required
                    className="w-full px-3 py-2.5 rounded-xl bg-[#faf5ee] border border-[#efe8dc] text-xs text-[#16151a] focus:border-[#ff5a1f] focus:outline-none"
                  />
                </div>
              </div>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.97 }}
                transition={FLUTTER_BOUNCE}
                disabled={isBusy}
                className="sunrise-btn tribe-interactive-shimmer w-full py-3 rounded-2xl text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isBusy ? <RefreshCw className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                <span>{isBusy ? 'Signing in...' : 'Continue'}</span>
              </motion.button>
            </motion.form>
          )}

          {activeTab === 'account' && activeAccount && !activeAccount.isGuest && (
            <motion.form
              key="tab-account"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleUpdateContact}
              className="space-y-3"
            >
              <div className="p-3.5 rounded-2xl bg-[#faf5ee] border border-[#ff5a1f]/30 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] uppercase font-bold text-[#0e9f8f] flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0e9f8f] animate-pulse" />
                    Signed In &amp; Backed Up
                  </div>
                  <div className="text-sm font-black text-[#16151a] truncate mt-0.5">
                    {activeAccount.name || 'Athlete'}
                  </div>
                  <div className="text-[11px] text-[#8a8578] truncate">
                    {activeAccount.gmail || activeAccount.phone}
                  </div>
                </div>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.95 }}
                  onClick={handleSignOut}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-rose-500/15 text-[#4a463d] hover:text-rose-600 border border-[#efe8dc] text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </motion.button>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#8a8578] mb-1">Email Address</label>
                <input
                  type="email"
                  value={gmailInput}
                  onChange={(e) => setGmailInput(e.target.value)}
                  placeholder="you@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf5ee] border border-[#efe8dc] text-xs text-[#16151a] focus:border-[#ff5a1f] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-[#8a8578] mb-1">Phone Number</label>
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="+91 9876543210"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#faf5ee] border border-[#efe8dc] text-xs text-[#16151a] focus:border-[#ff5a1f] focus:outline-none"
                />
              </div>

              <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] cursor-pointer">
                <div>
                  <div className="text-xs font-bold text-[#16151a]">Save my day automatically</div>
                  <div className="text-[11px] text-[#8a8578]">
                    Keeps your workouts, meals &amp; steps saved daily
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={autoDailySave}
                  onChange={(e) => setAutoDailySave(e.target.checked)}
                  className="w-4 h-4 accent-[#ff5a1f] shrink-0"
                />
              </label>

              <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#faf5ee] border border-[#efe8dc] cursor-pointer">
                <div>
                  <div className="text-xs font-bold text-[#16151a]">Nightly email summary (9 PM)</div>
                  <div className="text-[11px] text-[#8a8578]">
                    Get a friendly recap in your inbox every evening
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={autoDailyEmail}
                  onChange={(e) => setAutoDailyEmail(e.target.checked)}
                  className="w-4 h-4 accent-[#ff5a1f] shrink-0"
                />
              </label>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.97 }}
                transition={FLUTTER_BOUNCE}
                disabled={isBusy}
                className="sunrise-btn w-full py-3 rounded-2xl text-white font-bold text-sm disabled:opacity-60"
              >
                {isBusy ? 'Saving...' : 'Save Settings'}
              </motion.button>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
