import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Terjadi kesalahan tak terduga saat memuat data.'
    };
  }

  componentDidCatch(error: Error): void {
    console.error('ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendlyText = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendlyText = `Akses database dibatasi (${parsed.operationType ?? 'operasi'} pada ${parsed.path ?? 'koleksi'}): ${parsed.error}`;
        }
      } catch {
        // Non-JSON message
      }

      return (
        <div className="mx-auto my-12 max-w-lg rounded-lg border border-red-200 bg-white p-6 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md bg-red-50 text-[#dc2626]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h2 className="mt-3 font-display text-base font-bold text-[#0f172a]">
            Terjadi Kendala Koneksi / Izin Akses
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{friendlyText}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              window.location.reload();
            }}
            className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Muat Ulang Aplikasi</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
