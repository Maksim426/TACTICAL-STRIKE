import React, { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex items-center justify-center bg-black text-white p-10 z-[200]">
          <div className="max-w-2xl bg-brand-surface border border-red-500/20 p-8 rounded-2xl shadow-2xl">
            <h1 className="text-2xl font-black mb-4 flex items-center gap-3 text-red-500">
              <span>SYSTEM FAILURE</span>
            </h1>
            <p className="text-zinc-400 text-sm mb-6 font-mono">
              The neural link has encountered a critical memory corruption.
            </p>
            <div className="bg-black/50 p-4 rounded-lg font-mono text-xs text-red-400/80 mb-6 overflow-auto max-h-40 border border-white/5">
              {this.state.error?.message}
            </div>
            <button
              onClick={() => window.location.reload()}
              className="bg-brand-accent text-black px-6 py-2 rounded-xl font-black uppercase italic tracking-tighter hover:bg-brand-accent-glow transition-all cursor-pointer"
            >
              Restart Simulation
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
