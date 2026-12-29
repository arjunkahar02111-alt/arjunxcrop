import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, Home, RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Keep production UI clean without exposing internal stack traces
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.assign('/');
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0a0000] px-5 text-zinc-100">
        <div className="blaze-backdrop pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
        <div className="blaze-grid pointer-events-none fixed inset-0 z-0 opacity-60" aria-hidden="true" />

        <div className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-white/[0.11] bg-[#0e0305]/92 p-8 text-center shadow-[0_32px_90px_-24px_rgba(0,0,0,0.95)] backdrop-blur-2xl">
          <div className="corp-laser-line absolute inset-x-0 top-0 h-[1.5px]" aria-hidden="true" />
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/35 bg-red-500/12 text-red-400 shadow-[0_0_28px_-8px_rgba(239,68,68,0.8)]">
            <AlertTriangle className="h-6 w-6" />
          </span>
          <h1 className="font-display mt-5 text-2xl font-extrabold tracking-tight text-white">
            Something interrupted this view
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-zinc-400">
            An unexpected rendering error occurred. Reload the page or head back home — your account
            and data are safe.
          </p>
          <div className="mt-7 flex flex-col justify-center gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-crimson btn-shimmer inline-flex items-center justify-center gap-2 rounded-full px-6 py-2.5 text-xs font-bold text-white"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reload Page
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="inline-flex items-center justify-center gap-2 rounded-full border border-white/14 bg-white/[0.04] px-6 py-2.5 text-xs font-semibold text-zinc-200 transition hover:border-red-500/45 hover:text-white"
            >
              <Home className="h-3.5 w-3.5" />
              Back Home
            </button>
          </div>
        </div>
      </div>
    );
  }
}
