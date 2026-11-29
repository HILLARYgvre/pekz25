import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kendala saat memuat data.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Application ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendlyText = 'Terjadi kesalahan saat menyambung ke database.';
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed?.error) {
          friendlyText = parsed.error.includes('Missing or insufficient permissions')
            ? 'Akses database ditolak. Pastikan login Admin menggunakan akun Google yang sesuai atau refresh halaman.'
            : parsed.error;
        }
      } catch {
        friendlyText = this.state.errorMessage || friendlyText;
      }

      return (
        <div className="min-h-screen bg-[#131313] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#1e1e1e] border border-white/10 p-6 text-center shadow-2xl flex flex-col items-center gap-4">
            <span className="material-symbols-outlined text-[#E50914] text-[40px]">
              error_outline
            </span>
            <h1 className="font-headline-lg text-[24px] uppercase tracking-tight">
              Koneksi Terganggu
            </h1>
            <p className="text-[13px] text-white/70 leading-relaxed">{friendlyText}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-[#E50914] hover:bg-[#b80710] text-white text-[13px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
            >
              Muat Ulang Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
