import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface AppErrorBoundaryProps {
  children: ReactNode;
  onResetView?: () => void;
}

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {
    // Handled gracefully by fallback screen without noisy console logs
  }

  handleReset = () => {
    this.setState({ hasError: false });
    this.props.onResetView?.();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        role="alert"
        className="flex min-h-dvh w-full flex-col items-center justify-center px-6 py-12 text-center"
        style={{ backgroundColor: 'var(--bg-canvas)' }}
      >
        <div className="mb-8">
          <BrandLogo tone="adaptive" size="header" />
        </div>

        <span
          className="inline-flex h-[68px] w-[68px] items-center justify-center rounded-full"
          style={{ backgroundColor: 'rgba(200, 138, 85, 0.08)' }}
          aria-hidden="true"
        >
          <span
            className="inline-flex h-[50px] w-[50px] items-center justify-center rounded-full"
            style={{
              backgroundColor: 'rgba(200, 138, 85, 0.16)',
              color: '#C88A55',
            }}
          >
            <AlertTriangle size={22} strokeWidth={1.9} />
          </span>
        </span>

        <h1
          className="mt-5 text-[22px] font-extrabold leading-[1.2] tracking-[-0.025em]"
          style={{ color: 'var(--text-primary)' }}
        >
          Something went wrong
        </h1>

        <p
          className="mt-2.5 max-w-[340px] text-[14px] leading-[1.6]"
          style={{ color: 'var(--text-secondary)' }}
        >
          Koma ran into an unexpected display error. Reload this view to get right back to your reading shelf.
        </p>

        <button
          type="button"
          onClick={this.handleReset}
          className="mt-6 inline-flex h-[46px] items-center justify-center gap-2 rounded-full border-none px-6 text-[13.5px] font-bold transition-colors hover:bg-[#B87A45] active:scale-[0.97]"
          style={{
            backgroundColor: '#C88A55',
            color: '#141413',
          }}
        >
          <RotateCcw size={15} strokeWidth={2.2} aria-hidden="true" />
          <span>Reload Koma</span>
        </button>
      </div>
    );
  }
}
