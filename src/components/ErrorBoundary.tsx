import React from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        readable = `Database access error (${parsed.operationType || 'operation'}): ${parsed.error}`;
      }
    } catch {
      // plain error string
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error) {
    console.error('K Labs Tracker boundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#050505] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#0C0F0D] gold-border rounded-2xl p-6 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-[#D4A017]/15 flex items-center justify-center text-[#D4A017]">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h1 className="font-display text-2xl font-semibold text-[#FFF3E6]">
              Something went wrong
            </h1>
            <p className="text-sm text-[#FFF3E6]/70 leading-relaxed">
              {this.state.message}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl emerald-cta text-sm font-medium cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload K Labs Tracker
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
