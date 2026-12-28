import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Activity,
  Utensils,
  Droplets,
  Dumbbell,
  Trophy,
  Scale,
  Calendar,
  CheckCircle2,
  Clock,
  Sparkles,
  ArrowRight,
  Trash2,
  Music,
  Watch
} from 'lucide-react';
import { formatRelativeTimestamp } from '../utils/dateUtils';
import { FLUTTER_SPRING, FLUTTER_BOUNCE } from './MotionPrimitives';

export default function ActivityFeedModal({
  isOpen,
  onClose,
  activityLogs = [],
  onDeleteActivity,
  onNavigateTab
}) {
  const [filterType, setFilterType] = useState('all');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filteredLogs = activityLogs.filter((act) => {
    if (filterType === 'all') return true;
    if (filterType === 'nutrition') return act.type === 'nutrition' || act.type === 'water';
    if (filterType === 'workouts') return act.type === 'workout' || act.type === 'pr';
    if (filterType === 'weight') return act.type === 'weight';
    return true;
  });

  const getIcon = (type) => {
    switch (type) {
      case 'nutrition':
        return <Utensils className="w-4 h-4 text-[#ff5a1f]" />;
      case 'water':
        return <Droplets className="w-4 h-4 text-[#0e9f8f]" />;
      case 'workout':
        return <Dumbbell className="w-4 h-4 text-[#ff5a1f]" />;
      case 'pr':
        return <Trophy className="w-4 h-4 text-amber-600" />;
      case 'weight':
        return <Scale className="w-4 h-4 text-[#ff5a1f]" />;
      case 'split':
        return <Calendar className="w-4 h-4 text-[#0e9f8f]" />;
      case 'spotify':
        return <Music className="w-4 h-4 text-[#1DB954]" />;
      case 'watch':
        return <Watch className="w-4 h-4 text-[#0e9f8f]" />;
      default:
        return <Sparkles className="w-4 h-4 text-[#ff5a1f]" />;
    }
  };

  const getBadgeStyle = (type) => {
    switch (type) {
      case 'nutrition':
        return 'bg-[#ff5a1f]/10 border-[#ff5a1f]/25 text-[#ff5a1f]';
      case 'water':
        return 'bg-cyan-500/10 border-cyan-500/25 text-[#0e9f8f]';
      case 'workout':
        return 'bg-[#ff5a1f]/12 border-[#ff5a1f]/25 text-[#ff5a1f]';
      case 'pr':
        return 'bg-amber-500/15 border-amber-500/25 text-amber-700';
      case 'weight':
        return 'bg-[#ff5a1f]/12 border-[#ff5a1f]/25 text-[#ff5a1f]';
      case 'split':
        return 'bg-[#0e9f8f]/12 border-[#0e9f8f]/25 text-[#0e9f8f]';
      case 'spotify':
        return 'bg-[#faf5ee] border-[#1DB954]/30 text-[#1DB954]';
      case 'watch':
        return 'bg-cyan-500/12 border-cyan-500/25 text-[#0e9f8f]';
      default:
        return 'bg-[#faf5ee] border-[#e8e0d2] text-[#4a463d]';
    }
  };

  const getFriendlyTypeLabel = (type) => {
    switch (type) {
      case 'nutrition':
        return 'Meal';
      case 'water':
        return 'Water';
      case 'workout':
        return 'Workout';
      case 'pr':
        return 'Best Lift';
      case 'weight':
        return 'Weight';
      case 'split':
        return 'Plan';
      case 'spotify':
        return 'Music';
      case 'watch':
        return 'Watch';
      default:
        return 'Update';
    }
  };

  const filters = [
    { id: 'all', label: 'All', count: activityLogs.length },
    { id: 'nutrition', label: 'Food', count: activityLogs.filter((a) => a.type === 'nutrition' || a.type === 'water').length },
    { id: 'workouts', label: 'Train', count: activityLogs.filter((a) => a.type === 'workout' || a.type === 'pr').length },
    { id: 'weight', label: 'Weight', count: activityLogs.filter((a) => a.type === 'weight').length }
  ];

  const modal = (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={onClose}
      className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-4 bg-[#16151a]/65 backdrop-blur-sm"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={FLUTTER_SPRING}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white border border-[#efe8dc] rounded-3xl shadow-2xl overflow-hidden max-h-[85dvh] flex flex-col"
      >
        {/* Header */}
        <div className="p-4 bg-white border-b border-[#efe8dc] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <motion.div
              whileHover={{ rotate: 8, scale: 1.05 }}
              transition={FLUTTER_BOUNCE}
              className="w-9 h-9 rounded-2xl bg-[#ff5a1f]/15 flex items-center justify-center text-[#ff5a1f] shrink-0"
            >
              <Activity className="w-5 h-5" />
            </motion.div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-lg font-black text-[#16151a] uppercase font-['Bebas_Neue',sans-serif] tracking-wider leading-none">
                  Recent Activity
                </h3>
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0e9f8f]/12 text-[10px] font-bold text-[#0e9f8f] whitespace-nowrap shrink-0">
                  <CheckCircle2 className="w-3 h-3" />
                  Saved
                </span>
              </div>
              <p className="text-[11px] text-[#8a8578] mt-0.5">
                {activityLogs.length} {activityLogs.length === 1 ? 'update' : 'updates'} from your workouts, meals &amp; progress
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            aria-label="Close recent activity"
            className="w-8 h-8 rounded-full bg-[#faf5ee] hover:bg-[#efe8dc] text-[#4a463d] hover:text-[#16151a] flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </motion.button>
        </div>

        {/* Filter Pills with Sliding Spring Indicator */}
        <div className="p-3 bg-[#faf5ee] border-b border-[#efe8dc] flex items-center gap-1.5 flex-wrap">
          {filters.map((f) => {
            const active = filterType === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterType(f.id)}
                className={`relative px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors shrink-0 flex items-center gap-1 ${
                  active
                    ? 'text-white'
                    : 'bg-white border border-[#efe8dc] text-[#8a8578] hover:text-[#16151a]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="activityFilterPill"
                    transition={FLUTTER_SPRING}
                    className="absolute inset-0 rounded-xl bg-[#ff5a1f] shadow-md shadow-[#ff5a1f]/25"
                  />
                )}
                <span className="relative z-10">{f.label}</span>
                <span
                  className={`relative z-10 text-[10px] px-1.5 py-0.5 rounded-full leading-none ${
                    active ? 'bg-white/25 text-white' : 'bg-[#faf5ee] text-[#4a463d]'
                  }`}
                >
                  {f.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Animated Activity Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {filteredLogs.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-12 text-[#8a8578] space-y-2"
            >
              <Sparkles className="w-8 h-8 mx-auto text-[#ff5a1f]/60 stroke-[1.5]" />
              <p className="text-xs font-medium">Nothing here yet — start a workout or add a meal!</p>
            </motion.div>
          ) : (
            <AnimatePresence initial={false}>
              {filteredLogs.map((act, idx) => (
                <motion.div
                  key={act.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ ...FLUTTER_SPRING, delay: Math.min(idx * 0.03, 0.2) }}
                  className="p-3 rounded-2xl bg-[#faf5ee] border border-[#e8e0d2] hover:border-[#ff5a1f]/40 transition-colors flex items-start gap-3 group"
                >
                  <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${getBadgeStyle(act.type)}`}>
                    {getIcon(act.type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-extrabold text-[#16151a] group-hover:text-[#ff5a1f] transition-colors truncate">
                        {act.title}
                      </h4>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] text-[#8a8578] flex items-center gap-1 whitespace-nowrap">
                          <Clock className="w-3 h-3" />
                          {formatRelativeTimestamp(act.timestamp)}
                        </span>
                        {onDeleteActivity && (
                          <button
                            type="button"
                            onClick={() => onDeleteActivity(act.id)}
                            aria-label={`Remove ${act.title}`}
                            className="opacity-60 hover:opacity-100 text-[#8a8578] hover:text-rose-500 p-0.5 transition-all"
                            title="Remove"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-[#4a463d] mt-0.5 font-medium leading-snug">
                      {act.description}
                    </p>

                    <div className="flex items-center gap-2 mt-2">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getBadgeStyle(act.type)}`}>
                        {getFriendlyTypeLabel(act.type)}
                      </span>
                      <span className="text-[10px] text-[#8a8578]">
                        {act.date}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 bg-[#faf5ee] border-t border-[#efe8dc] flex items-center justify-between gap-2 text-xs">
          <span className="text-[#8a8578] text-[11px] flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#0e9f8f]" />
            Saved automatically to your account
          </span>
          {onNavigateTab && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                onNavigateTab('profile');
                onClose?.();
              }}
              className="text-[#ff5a1f] font-bold flex items-center gap-1 hover:underline shrink-0"
            >
              <span>Settings</span>
              <ArrowRight className="w-3 h-3" />
            </motion.button>
          )}
        </div>
      </motion.div>
    </motion.div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
