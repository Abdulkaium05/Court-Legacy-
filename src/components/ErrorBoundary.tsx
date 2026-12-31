import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { pickLang } from '../utils/lang';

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

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message:
        error instanceof Error
          ? error.message
          : pickLang('অপ্রত্যাশিত একটি সমস্যা হয়েছে।', 'An unexpected error occurred.'),
    };
  }

  componentDidCatch(error: unknown) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh flex items-center justify-center p-6 bg-[#07050D] text-[#F5F3FF]">
          <div className="max-w-md w-full rounded-3xl border border-rose-500/35 bg-[#120B21] p-7 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-rose-300" />
            </div>
            <h1 className="text-xl font-bold text-white">
              {pickLang('দুঃখিত, একটি সমস্যা হয়েছে', 'Sorry, something went wrong')}
            </h1>
            <p className="text-sm text-purple-200/80 break-words">
              {this.state.message ||
                pickLang('অ্যাপটি পুনরায় লোড করে চেষ্টা করুন।', 'Please reload the app and try again.')}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              {pickLang('রিলোড করুন', 'Reload')}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
