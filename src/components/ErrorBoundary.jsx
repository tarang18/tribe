import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    try {
      console.error('TRIBE runtime error caught by ErrorBoundary:', error, info?.componentStack || '');
    } catch {
      // Ignore logging errors
    }
  }

  handleReload = () => {
    window.location.reload();
  };

  handleResetState = () => {
    try {
      const preserved = ['gymtrack_account_session', 'gymtrack_theme', 'tribe_backend_url'];
      const snapshot = {};
      for (const k of preserved) {
        const v = localStorage.getItem(k);
        if (v !== null) snapshot[k] = v;
      }
      localStorage.removeItem('gymtrack_active_workout');
      localStorage.removeItem('gymtrack_spotify_state');
      for (const k of Object.keys(snapshot)) {
        localStorage.setItem(k, snapshot[k]);
      }
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const message = String(this.state.error?.message || 'An unexpected rendering issue occurred.');

    return (
      <div className="min-h-[100dvh] bg-[#faf5ee] dark:bg-[#0e1015] text-[#16151a] dark:text-[#f4f1ea] flex items-center justify-center p-5 font-['Archivo',sans-serif]">
        <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#161922] border border-[#efe8dc] dark:border-[#2a3040] p-6 shadow-xl space-y-4 text-center">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#ff5a1f]/15 border border-[#ff5a1f]/30 flex items-center justify-center text-[#ff5a1f]">
            <AlertTriangle className="w-6 h-6" />
          </div>

          <div className="space-y-1">
            <h1 className="text-xl font-black tracking-tight text-[#16151a] dark:text-[#f4f1ea]">
              Something went wrong
            </h1>
            <p className="text-xs text-[#8a8578] dark:text-[#9aa0ad] leading-relaxed">
              TRIBE protected your workout data. Reload to continue right where you left off.
            </p>
          </div>

          <details className="text-left rounded-2xl bg-[#faf5ee] dark:bg-[#1d212d] border border-[#efe8dc] dark:border-[#2a3040] px-3 py-2">
            <summary className="text-[11px] font-mono font-bold text-[#4a463d] dark:text-[#d0d5df] cursor-pointer">
              Technical details
            </summary>
            <p className="mt-1.5 text-[10.5px] font-mono text-[#8a8578] dark:text-[#9aa0ad] break-words">
              {message}
            </p>
          </details>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full py-3 rounded-2xl bg-[#ff5a1f] hover:bg-[#e84b12] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-md shadow-[#ff5a1f]/25"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reload TRIBE</span>
            </button>
            <button
              type="button"
              onClick={this.handleResetState}
              className="w-full py-2.5 rounded-2xl bg-[#faf5ee] dark:bg-[#1d212d] hover:bg-[#efe8dc] dark:hover:bg-[#262c3b] border border-[#efe8dc] dark:border-[#2a3040] text-[#4a463d] dark:text-[#d0d5df] font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Temporary State &amp; Reload</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
