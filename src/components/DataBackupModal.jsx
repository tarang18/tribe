import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Database, Download, Upload, RotateCcw, Sparkles, X, Check, AlertTriangle, FileSpreadsheet } from 'lucide-react';
import { 
  INITIAL_USER_PROFILE, 
  generateSampleWeightLogs, 
  generateSampleProgressPhotos, 
  SAMPLE_WORKOUT_LOGS, 
  INITIAL_PERSONAL_RECORDS, 
  INITIAL_BODY_MEASUREMENTS, 
  INITIAL_NUTRITION_TODAY 
} from '../data/initialData';
import { buildWorkoutsCsv } from '../utils/analyticsMetrics';
import { getLocalDateString } from '../utils/dateUtils';

import ConfirmDialog from './ConfirmDialog';

export default function DataBackupModal({
  isOpen,
  onClose,
  allState,
  restoreAllState
}) {
  const [activeTab, setActiveTab] = useState('data'); // 'data' or 'profile'
  const [profileForm, setProfileForm] = useState(allState.userProfile);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmAction, setConfirmAction] = useState(null); // 'demo' | 'reset' | null

  useEffect(() => {
    if (!isOpen) return;
    setProfileForm(allState.userProfile);
    setErrorMsg('');
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, allState.userProfile]);

  if (!isOpen) return null;

  const showError = (msg) => {
    setErrorMsg(msg);
    setTimeout(() => setErrorMsg(''), 4000);
  };

  // Export all data to JSON
  const handleExportJSON = () => {
    const exportData = {
      version: '1.6.4',
      app: 'TRIBE',
      exportedAt: new Date().toISOString(),
      ...allState
    };
    const jsonStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tribe_backup_${getLocalDateString()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('Backup JSON exported successfully!');
  };

  const handleExportCSV = () => {
    const csv = buildWorkoutsCsv(allState.workoutLogs || []);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tribe_workouts_${getLocalDateString()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice(`Exported ${(allState.workoutLogs || []).length} workouts as CSV!`);
  };

  // Import data from JSON
  const handleImportJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (parsed.weightLogs && parsed.workoutLogs) {
          restoreAllState(parsed);
          setErrorMsg('');
          showNotice('Data restored successfully from backup!');
        } else {
          showError('Invalid TRIBE backup file — missing workoutLogs or weightLogs.');
        }
      } catch {
        showError('Failed to parse JSON backup file.');
      } finally {
        e.target.value = '';
      }
    };
    reader.readAsText(file);
  };

  // Load 30-Day Elite Demo Data
  const handleLoadDemoData = () => {
    setConfirmAction('demo');
  };

  // Clear / Reset All Data
  const handleResetData = () => {
    setConfirmAction('reset');
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    allState.setUserProfile(profileForm);
    showNotice('Profile preferences saved!');
  };

  const showNotice = (msg) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3500);
  };

  const modal = (
    <div onClick={onClose} className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#16151a]/70 backdrop-blur-sm animate-fade-in">
      <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-white border border-[#efe8dc] rounded-3xl p-6 shadow-2xl relative max-h-[85dvh] overflow-y-auto no-scrollbar">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#e8e0d2]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
              <Database className="w-5 h-5 text-[#0e9f8f]" />
            </div>
            <div>
              <h2 className="font-extrabold text-[#16151a] text-lg">Settings & Data Management</h2>
              <p className="text-xs text-[#8a8578]">Manage backups, targets, and demo data</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg text-[#8a8578] hover:text-[#16151a] hover:bg-[#faf5ee]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-[#faf5ee] p-1 rounded-xl my-4">
          <button
            onClick={() => setActiveTab('data')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'data' ? 'bg-[#ff5a1f] text-white shadow' : 'text-[#8a8578] hover:text-[#16151a]'
            }`}
          >
            Backup & Demo
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'profile' ? 'bg-[#ff5a1f] text-white shadow' : 'text-[#8a8578] hover:text-[#16151a]'
            }`}
          >
            Athlete Goals & Profile
          </button>
        </div>

        {successMsg && (
          <div className="p-3 mb-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-[#0e9f8f] text-xs font-semibold flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" /> {successMsg}
          </div>
        )}

        {errorMsg && (
          <div className="p-3 mb-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 text-xs font-semibold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" /> {errorMsg}
          </div>
        )}

        {/* ================= DATA TAB ================= */}
        {activeTab === 'data' && (
          <div className="space-y-4">
            
            {/* Demo Data Button */}
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
              <div className="flex items-center gap-2 mb-1">
                <Sparkles className="w-4 h-4 text-[#0e9f8f]" />
                <h3 className="font-bold text-[#16151a] text-sm">Load 30-Day Elite Demo Data</h3>
              </div>
              <p className="text-xs text-[#64748b] mb-3">
                Instantly populate your tracker with 30 days of realistic daily weigh-ins, progress photos, workout logs, PRs, and body measurements.
              </p>
              <button
                onClick={handleLoadDemoData}
                className="w-full py-2.5 rounded-xl bg-[#0e9f8f] hover:bg-[#0b8577] text-white font-extrabold text-xs shadow-md transition-all"
              >
                Populate Demo Data
              </button>
            </div>

            {/* Export & Import JSON + CSV */}
            <div className="grid grid-cols-3 gap-2.5">
              <button
                onClick={handleExportJSON}
                className="p-3 rounded-2xl bg-[#faf5ee] hover:bg-[#efe8dc] border border-[#e8e0d2] flex flex-col items-center justify-center text-center transition-colors group"
              >
                <Download className="w-5 h-5 text-[#0e9f8f] mb-1 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-[#16151a] text-[11px]">Export JSON</span>
                <span className="text-[10px] text-[#8a8578]">Full backup</span>
              </button>

              <button
                onClick={handleExportCSV}
                className="p-3 rounded-2xl bg-[#faf5ee] hover:bg-[#efe8dc] border border-[#e8e0d2] flex flex-col items-center justify-center text-center transition-colors group"
              >
                <FileSpreadsheet className="w-5 h-5 text-[#ff5a1f] mb-1 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-[#16151a] text-[11px]">Export CSV</span>
                <span className="text-[10px] text-[#8a8578]">Workouts</span>
              </button>

              <label className="p-3 rounded-2xl bg-[#faf5ee] hover:bg-[#efe8dc] border border-[#e8e0d2] flex flex-col items-center justify-center text-center cursor-pointer transition-colors group">
                <Upload className="w-5 h-5 text-[#0e9f8f] mb-1 group-hover:scale-110 transition-transform" />
                <span className="font-bold text-[#16151a] text-[11px]">Import JSON</span>
                <span className="text-[10px] text-[#8a8578]">Restore file</span>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImportJSON}
                  className="hidden"
                />
              </label>
            </div>

            {/* Reset All Data */}
            <div className="pt-3 border-t border-[#e8e0d2]">
              <button
                onClick={handleResetData}
                className="w-full py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 font-bold text-xs transition-colors flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Erase & Reset All Data
              </button>
            </div>

          </div>
        )}

        {/* ================= PROFILE TAB ================= */}
        {activeTab === 'profile' && (
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#8a8578] mb-1">Athlete Name</label>
              <input
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#faf5ee] border border-[#e8e0d2] text-[#16151a] text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#8a8578] mb-1">Height (cm)</label>
                <input
                  type="number"
                  value={profileForm.heightCm || ''}
                  onChange={(e) => setProfileForm({ ...profileForm, heightCm: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-xl bg-[#faf5ee] border border-[#e8e0d2] text-[#16151a] font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#8a8578] mb-1">Target Weight (kg)</label>
                <input
                  type="number"
                  step="0.1"
                  value={profileForm.targetWeightKg || ''}
                  onChange={(e) => setProfileForm({ ...profileForm, targetWeightKg: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-xl bg-[#faf5ee] border border-[#e8e0d2] text-[#16151a] font-mono text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#8a8578] mb-1">Daily Calories Goal (kcal)</label>
                <input
                  type="number"
                  value={profileForm.dailyCalorieGoal || ''}
                  onChange={(e) => setProfileForm({ ...profileForm, dailyCalorieGoal: parseInt(e.target.value, 10) || 0 })}
                  className="w-full px-3 py-2 rounded-xl bg-[#faf5ee] border border-[#e8e0d2] text-[#16151a] font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#8a8578] mb-1">Daily Water Goal (ml)</label>
                <input
                  type="number"
                  value={profileForm.dailyWaterGoalMl || ''}
                  onChange={(e) => setProfileForm({ ...profileForm, dailyWaterGoalMl: parseInt(e.target.value, 10) || 0 })}
                  className="w-full px-3 py-2 rounded-xl bg-[#faf5ee] border border-[#e8e0d2] text-[#16151a] font-mono text-sm"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#e8e0d2] flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold text-sm shadow-md"
              >
                Save Profile
              </button>
            </div>
          </form>
        )}

      </div>

      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        title={confirmAction === 'demo' ? 'Load 30-Day Demo Data?' : 'Erase All Data?'}
        message={
          confirmAction === 'demo'
            ? 'This will populate daily weigh-ins, progress photos, workout history, PRs, and body measurements.'
            : 'Are you sure you want to erase all logged workouts, weights, meals, and measurements? This cannot be undone.'
        }
        confirmText={confirmAction === 'demo' ? 'Load Demo' : 'Erase Data'}
        variant={confirmAction === 'demo' ? 'accent' : 'danger'}
        onCancel={() => setConfirmAction(null)}
        onConfirm={() => {
          if (confirmAction === 'demo') {
            restoreAllState({
              userProfile: INITIAL_USER_PROFILE,
              weightLogs: generateSampleWeightLogs(),
              photos: generateSampleProgressPhotos(),
              workoutLogs: SAMPLE_WORKOUT_LOGS,
              personalRecords: INITIAL_PERSONAL_RECORDS,
              measurements: INITIAL_BODY_MEASUREMENTS,
              nutritionToday: INITIAL_NUTRITION_TODAY
            });
            showNotice('Loaded 30-Day Elite Demo Data!');
          } else {
            restoreAllState({
              userProfile: INITIAL_USER_PROFILE,
              weightLogs: [],
              photos: [],
              workoutLogs: [],
              personalRecords: {},
              measurements: [],
              nutritionToday: { date: new Date().toISOString().split('T')[0], waterGlasses: 0, meals: [] }
            });
            showNotice('All data has been reset.');
          }
          setConfirmAction(null);
        }}
      />
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
