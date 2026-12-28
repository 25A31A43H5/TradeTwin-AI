import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[TradeTwin UI ErrorBoundary]', error.message, info.componentStack);
  }

  handleReload = () => {
    window.location.href = '/';
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-navy-950 px-4 text-ink-primary">
        <div className="w-full max-w-md rounded-xl border border-navy-700 bg-navy-900 p-6 text-center shadow-panel">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/15 text-amber-300">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <h1 className="text-base font-semibold">Something went wrong</h1>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
            An unexpected display error interrupted this view. Your saved server data has not been
            altered. Reload to return safely to the dashboard.
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="mt-5 inline-flex items-center gap-2 rounded-lg border border-teal-400/50 bg-teal-500 px-4 py-2 text-xs font-semibold text-navy-950 hover:bg-teal-400"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Return to Overview
          </button>
        </div>
      </div>
    );
  }
}
