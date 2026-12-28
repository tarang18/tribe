import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Search, X, Check, AlertCircle, Plus, StopCircle } from 'lucide-react';
import {
  lookupFoodByBarcode,
  scaleFoodPortion,
  searchBuiltinBarcodes
} from '../utils/barcodeFoodLookup';

export default function BarcodeScannerModal({
  isOpen,
  onClose,
  defaultCategory = 'Snacks',
  onAddFood
}) {
  const [barcodeInput, setBarcodeInput] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [foundItem, setFoundItem] = useState(null);
  const [multiplier, setMultiplier] = useState(1);
  const [category, setCategory] = useState(defaultCategory);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNote, setCameraNote] = useState('');

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const scanTimerRef = useRef(null);

  const stopCamera = () => {
    if (scanTimerRef.current) {
      clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore stop errors
        }
      });
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }
    setCategory(defaultCategory || 'Snacks');
    setErrorMsg('');
    setCameraNote('');
    setFoundItem(null);
    setMultiplier(1);

    const onKey = (e) => {
      if (e.key === 'Escape') {
        stopCamera();
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stopCamera();
    };
  }, [isOpen, defaultCategory, onClose]);

  const handleLookup = async (rawCode) => {
    setErrorMsg('');
    setIsLookingUp(true);
    try {
      const res = await lookupFoodByBarcode(rawCode);
      if (res.found && res.item) {
        setFoundItem(res.item);
        setMultiplier(1);
        stopCamera();
      } else {
        setFoundItem(null);
        setErrorMsg(res.error || 'Could not find that item.');
      }
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleStartCamera = async () => {
    setErrorMsg('');
    setCameraNote('');
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraNote('Camera preview is unavailable here — type the barcode digits or pick a food below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(async () => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
          const detector = new window.BarcodeDetector({
            formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128']
          });
          scanTimerRef.current = setInterval(async () => {
            if (!videoRef.current || videoRef.current.readyState < 2) return;
            try {
              const codes = await detector.detect(videoRef.current);
              const rawVal = codes?.[0]?.rawValue;
              if (rawVal) {
                setBarcodeInput(rawVal);
                stopCamera();
                handleLookup(rawVal);
              }
            } catch {
              // Ignore single-frame decode errors
            }
          }, 450);
        } else {
          setCameraNote('Live scanning isn’t supported on this browser — read the digits on camera and enter them below.');
        }
      }, 100);
    } catch {
      setCameraNote('Camera permission was blocked — type the barcode digits or pick a quick food below.');
    }
  };

  if (!isOpen) return null;

  const quickResults = searchBuiltinBarcodes(barcodeInput).slice(0, 6);
  const scaled = foundItem ? scaleFoodPortion(foundItem, multiplier) : null;

  const modal = (
    <div
      onClick={() => {
        stopCamera();
        onClose?.();
      }}
      className="fixed inset-0 z-[95] bg-[#16151a]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white border border-[#efe8dc] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl max-h-[90dvh] overflow-y-auto space-y-4"
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#efe8dc]">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-[#ff5a1f]/12 flex items-center justify-center shrink-0">
              <Camera className="w-4 h-4 text-[#ff5a1f]" />
            </div>
            <div>
              <h3 className="font-condensed font-black uppercase tracking-wider text-[#16151a] text-lg leading-none">
                Barcode Food Scanner
              </h3>
              <p className="text-[11px] text-[#8a8578] mt-0.5">
                Scan a label or enter the digits to log macros fast.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close barcode scanner"
            onClick={() => {
              stopCamera();
              onClose?.();
            }}
            className="w-8 h-8 rounded-full bg-[#faf5ee] border border-[#efe8dc] text-[#8a8578] hover:text-[#16151a] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Camera Preview / Toggle */}
        {cameraActive ? (
          <div className="relative rounded-2xl overflow-hidden bg-black aspect-video border border-[#efe8dc]">
            <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
            <div className="absolute inset-x-10 top-1/2 -translate-y-1/2 h-16 border-2 border-[#ff5a1f] rounded-xl pointer-events-none" />
            <button
              type="button"
              onClick={stopCamera}
              className="absolute bottom-3 right-3 px-3 py-1.5 rounded-full bg-[#16151a]/85 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <StopCircle className="w-3.5 h-3.5 text-[#ff5a1f]" /> Stop Camera
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleStartCamera}
            className="w-full py-3 rounded-2xl bg-[#16151a] hover:bg-[#2a2832] text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Camera className="w-4 h-4 text-[#ffd23f]" />
            <span>Open Camera to Scan</span>
          </button>
        )}

        {cameraNote && (
          <div className="p-2.5 rounded-xl bg-amber-500/12 border border-amber-500/30 text-[11px] text-[#4a463d]">
            {cameraNote}
          </div>
        )}

        {/* Manual Barcode Search */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleLookup(barcodeInput);
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8a8578] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Enter barcode digits or food name..."
              aria-label="Barcode number or food name"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#faf5ee] border border-[#efe8dc] text-xs text-[#16151a] focus:border-[#ff5a1f] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={isLookingUp}
            className="px-4 py-2.5 rounded-xl bg-[#ff5a1f] hover:bg-[#e84b12] disabled:opacity-60 text-white text-xs font-bold shrink-0"
          >
            {isLookingUp ? 'Checking...' : 'Find'}
          </button>
        </form>

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-600 text-xs font-medium flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Scanned / Found Item Preview */}
        {scaled && (
          <div className="p-4 rounded-2xl bg-[#faf5ee] border border-[#0e9f8f]/40 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-mono font-bold uppercase text-[#0e9f8f]">
                  {scaled.source === 'builtin' ? 'Offline Pantry Match' : 'Public Nutrition Match'}
                </div>
                <div className="text-sm font-black text-[#16151a] mt-0.5">{scaled.name}</div>
                <div className="text-[11px] text-[#8a8578] font-mono">{scaled.serving}</div>
              </div>
              <div className="text-right font-mono">
                <div className="text-xl font-black text-[#ff5a1f]">{scaled.calories}</div>
                <div className="text-[10px] text-[#8a8578]">kcal</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
              <div className="p-2 rounded-xl bg-white border border-[#efe8dc]">
                <div className="font-bold text-[#ff5a1f]">{scaled.protein}g</div>
                <div className="text-[9px] text-[#8a8578] uppercase">Protein</div>
              </div>
              <div className="p-2 rounded-xl bg-white border border-[#efe8dc]">
                <div className="font-bold text-[#0e9f8f]">{scaled.carbs}g</div>
                <div className="text-[9px] text-[#8a8578] uppercase">Carbs</div>
              </div>
              <div className="p-2 rounded-xl bg-white border border-[#efe8dc]">
                <div className="font-bold text-[#16151a]">{scaled.fat}g</div>
                <div className="text-[9px] text-[#8a8578] uppercase">Fat</div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1">
                {[0.5, 1, 1.5, 2].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMultiplier(m)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                      multiplier === m
                        ? 'bg-[#ff5a1f] border-[#ff5a1f] text-white'
                        : 'bg-white border-[#efe8dc] text-[#4a463d]'
                    }`}
                  >
                    {m}×
                  </button>
                ))}
              </div>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                aria-label="Meal category"
                className="px-2.5 py-1 rounded-xl bg-white border border-[#efe8dc] text-xs font-bold text-[#16151a]"
              >
                <option value="Breakfast">Breakfast</option>
                <option value="Lunch">Lunch</option>
                <option value="Dinner">Dinner</option>
                <option value="Snacks">Snacks</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => {
                onAddFood?.({
                  id: `scan_${Date.now()}`,
                  name: scaled.name,
                  category,
                  calories: scaled.calories,
                  protein: scaled.protein,
                  carbs: scaled.carbs,
                  fat: scaled.fat
                });
                stopCamera();
                onClose?.();
              }}
              className="w-full py-2.5 rounded-xl bg-[#0e9f8f] hover:bg-[#0b8577] text-white text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Add to {category}</span>
            </button>
          </div>
        )}

        {/* Quick Offline Pantry Table */}
        <div className="space-y-1.5 pt-1">
          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8a8578]">
            Quick Packaged Foods (Works Offline)
          </div>
          <div className="grid grid-cols-1 gap-1.5 max-h-44 overflow-y-auto pr-0.5">
            {quickResults.map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => {
                  setBarcodeInput(item.code);
                  setFoundItem(item);
                  setMultiplier(1);
                  setErrorMsg('');
                }}
                className="p-2.5 rounded-xl bg-[#faf5ee] hover:bg-white border border-[#efe8dc] hover:border-[#ff5a1f]/40 flex items-center justify-between gap-2 text-left transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#16151a] truncate">{item.name}</div>
                  <div className="text-[10px] font-mono text-[#8a8578]">
                    {item.code} · {item.protein}g P · {item.carbs}g C · {item.fat}g F
                  </div>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-[#efe8dc] text-[10px] font-mono font-bold text-[#ff5a1f]">
                  <Plus className="w-3 h-3" /> {item.calories}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modal, document.body) : modal;
}
