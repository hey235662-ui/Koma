import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  onResetView?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

function readSafeThemeMode(): 'light' | 'dark' {
  try {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
    const stored = window.localStorage.getItem('koma:theme');
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Ignore storage read issues
  }
  return 'dark';
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Koma ErrorBoundary caught an error:', error, info);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetView = () => {
    try {
      if (window.location.pathname !== '/' || window.location.search) {
        window.history.replaceState(null, '', '/');
      }
    } catch {
      // Ignore history restrictions
    }
    this.props.onResetView?.();
    this.setState({ hasError: false });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const theme = readSafeThemeMode();
    const isLight = theme === 'light';
    const canvasBg = isLight ? '#F7F4EF' : '#0E0E0D';
    const textPrimary = isLight ? '#141413' : '#F7F6F3';
    const textSecondary = isLight ? '#625E58' : '#A4A19B';
    const subtleBg = isLight ? '#EFEAE1' : '#212120';

    return (
      <div
        role="alert"
        className="flex min-h-dvh w-full flex-col items-center justify-center px-6 py-16 text-center"
        style={{ backgroundColor: canvasBg, color: textPrimary }}
      >
        <span
          className="inline-flex h-[56px] w-[56px] items-center justify-center rounded-full"
          style={{
            backgroundColor: 'rgba(200, 138, 85, 0.14)',
            color: '#C88A55',
          }}
          aria-hidden="true"
        >
          <AlertTriangle size={24} strokeWidth={1.9} />
        </span>

        <h1
          className="mt-5 text-[26px] sm:text-[30px] font-extrabold leading-[1.18] tracking-[-0.025em]"
          style={{ color: textPrimary }}
        >
          Something went wrong
        </h1>

        <p
          className="mt-2.5 max-w-[40ch] text-[14.5px] leading-[1.6]"
          style={{ color: textSecondary }}
        >
          An unexpected error interrupted this screen. Your saved series, shelves, and history are still intact.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={this.handleReload}
            className="inline-flex h-[42px] items-center gap-2 rounded-full border-none px-6 text-[13.5px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.97]"
            style={{
              backgroundColor: '#C88A55',
              color: '#141413',
            }}
          >
            <RefreshCw size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>Reload App</span>
          </button>

          <button
            type="button"
            onClick={this.handleResetView}
            className="inline-flex h-[42px] items-center gap-2 rounded-full border-none px-5 text-[13.5px] font-semibold transition-colors hover:opacity-85 active:scale-[0.97]"
            style={{
              backgroundColor: subtleBg,
              color: textPrimary,
            }}
          >
            <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
            <span>Reset View</span>
          </button>
        </div>
      </div>
    );
  }
}
