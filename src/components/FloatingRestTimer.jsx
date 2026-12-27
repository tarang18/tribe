import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Timer, Play, Pause, RotateCcw, Plus, Minus, X, ChevronDown, ChevronUp, Bell } from 'lucide-react';
import { playBeepSound } from '../utils/helpers';
import { showSunriseToast } from '../utils/celebrate';

export default function FloatingRestTimer({ timerState, setTimerState, hasMiniPlayer = false, currentTab = 'workouts' }) {
  const [isMinimized, setIsMinimized] = useState(false);
  const { isRunning, timeLeft, totalTime } = timerState;
  const endTimeRef = useRef(null);
  const alertedRef = useRef(false);

  useEffect(() => {
    if (currentTab !== 'workouts') {
      setIsMinimized(true);
    }
  }, [currentTab]);

  const finishTimer = useCallback(() => {
    endTimeRef.current = null;
    if (!alertedRef.current) {
      alertedRef.current = true;
      playBeepSound(900, 0.4);
      setTimeout(() => playBeepSound(1200, 0.5), 150);
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate([150, 80, 150]);
        } catch {
          // ignore vibrate restrictions
        }
      }
      showSunriseToast("Rest complete — next set!");
    }
    setTimerState((prev) => ({ ...prev, timeLeft: 0, isRunning: false }));
  }, [setTimerState]);

  // Keep timer accurate against wall-clock even when mobile tab/screen sleeps
  useEffect(() => {
    if (!isRunning) {
      endTimeRef.current = null;
      return undefined;
    }
    alertedRef.current = false;
    if (!endTimeRef.current) {
      endTimeRef.current = Date.now() + timeLeft * 1000;
    }

    const syncRemaining = () => {
      if (!endTimeRef.current) return;
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      if (remaining <= 0) {
        finishTimer();
      } else {
        setTimerState((prev) => (prev.timeLeft === remaining ? prev : { ...prev, timeLeft: remaining }));
      }
    };

    const interval = setInterval(syncRemaining, 500);
    document.addEventListener('visibilitychange', syncRemaining);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', syncRemaining);
    };
  }, [isRunning, finishTimer, setTimerState]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!timerState.visible) return null;

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const formattedTime = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  const progressPercent = totalTime > 0 ? ((totalTime - timeLeft) / totalTime) * 100 : 0;

  const setPreset = (sec) => {
    endTimeRef.current = Date.now() + sec * 1000;
    alertedRef.current = false;
    setTimerState({
      ...timerState,
      totalTime: sec,
      timeLeft: sec,
      isRunning: true
    });
  };

  const adjustTime = (delta) => {
    setTimerState((prev) => {
      const nextTime = Math.max(0, prev.timeLeft + delta);
      if (prev.isRunning) {
        endTimeRef.current = Date.now() + nextTime * 1000;
      }
      return {
        ...prev,
        timeLeft: nextTime,
        totalTime: Math.max(prev.totalTime, nextTime)
      };
    });
  };

  const toggleRun = () => {
    setTimerState((prev) => {
      const nextRunning = !prev.isRunning;
      endTimeRef.current = nextRunning ? Date.now() + prev.timeLeft * 1000 : null;
      if (nextRunning) alertedRef.current = false;
      return { ...prev, isRunning: nextRunning };
    });
  };

  const resetTimer = () => {
    endTimeRef.current = null;
    alertedRef.current = false;
    setTimerState((prev) => ({ ...prev, timeLeft: prev.totalTime, isRunning: false }));
  };

  const closeTimer = () => {
    setTimerState(prev => ({ ...prev, visible: false, isRunning: false }));
  };

  const bottomClass = hasMiniPlayer
    ? 'bottom-[calc(146px+env(safe-area-inset-bottom,0px))]'
    : 'bottom-[calc(82px+env(safe-area-inset-bottom,0px))]';

  return (
    <div className={`fixed ${bottomClass} left-3 right-3 sm:left-auto sm:right-6 z-[45] transition-all select-none pointer-events-none`}>
      {isMinimized ? (
        <div
          onClick={() => setIsMinimized(false)}
          className={`pointer-events-auto ml-auto w-fit flex items-center gap-3 px-4 py-2.5 rounded-2xl cursor-pointer shadow-[0_12px_30px_rgba(22,21,26,0.3)] transition-all ${
            timeLeft === 0
              ? 'bg-[#ff5a1f] text-white animate-bounce'
              : 'bg-[#16151a] text-white'
          }`}
        >
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-white/70">REST</span>
          <span className={`font-mono font-bold text-lg ${timeLeft === 0 ? 'text-white' : 'text-[#ffd23f]'}`}>
            {formattedTime}
          </span>
          <ChevronUp className="w-4 h-4 text-white/70" />
        </div>
      ) : (
        <div className="pointer-events-auto ml-auto w-full max-w-[336px] rounded-[22px] bg-[#16151a] text-white shadow-[0_16px_38px_rgba(22,21,26,0.32)] overflow-hidden p-4 border border-white/10">
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-xl bg-[#ff5a1f]/20 flex items-center justify-center">
                <Timer className="w-4 h-4 text-[#ffd23f]" />
              </div>
              <span className="font-mono font-bold text-[11px] uppercase tracking-wider text-white">Rest Clock</span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setIsMinimized(true)}
                aria-label="Minimize rest timer"
                className="p-1 text-white/60 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
                title="Minimize"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
              <button
                onClick={closeTimer}
                aria-label="Close rest timer"
                className="p-1 text-white/60 hover:text-[#ff5a1f] rounded-lg hover:bg-white/10 transition-colors"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Time Display */}
          <div className="my-4 text-center">
            <div className={`font-mono text-4xl font-bold tracking-tight ${timeLeft === 0 ? 'text-[#ff5a1f] animate-pulse' : 'text-[#ffd23f]'}`}>
              {formattedTime}
            </div>
            {timeLeft === 0 && (
              <p className="text-xs font-bold text-[#ff5a1f] mt-1 flex items-center justify-center gap-1">
                <Bell className="w-3.5 h-3.5 animate-bounce" /> TIME&apos;S UP — next set!
              </p>
            )}

            <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden mt-3">
              <div
                className={`h-full transition-all duration-300 rounded-full ${
                  timeLeft === 0 ? 'bg-[#ff5a1f]' : 'bg-gradient-to-r from-[#0e9f8f] to-[#ffd23f]'
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Primary Controls */}
          <div className="flex items-center justify-center gap-2.5 mb-3">
            <button
              onClick={() => adjustTime(-15)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-white transition-colors"
              title="-15s"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              onClick={toggleRun}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full font-extrabold text-xs uppercase tracking-wider transition-all ${
                isRunning
                  ? 'bg-[#0e9f8f] text-white shadow-[0_3px_0_#0a7a6d]'
                  : 'bg-[#ff5a1f] text-white shadow-[0_3px_0_#c73f0e]'
              }`}
            >
              {isRunning ? <><Pause className="w-3.5 h-3.5 fill-current" /> Pause</> : <><Play className="w-3.5 h-3.5 fill-current" /> Start</>}
            </button>
            <button
              onClick={resetTimer}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-white transition-colors"
              title="Reset"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => adjustTime(15)}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/15 text-white transition-colors"
              title="+15s"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Preset Buttons */}
          <div className="grid grid-cols-5 gap-1.5 pt-2.5 border-t border-white/10">
            {[30, 60, 90, 120, 180].map(sec => (
              <button
                key={sec}
                onClick={() => setPreset(sec)}
                className={`py-1.5 rounded-lg text-[11px] font-mono font-bold transition-all ${
                  totalTime === sec
                    ? 'bg-[#ffd23f] text-[#16151a]'
                    : 'bg-white/10 text-white/75 hover:text-white'
                }`}
              >
                {sec < 60 ? `${sec}s` : `${sec / 60}m`}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
