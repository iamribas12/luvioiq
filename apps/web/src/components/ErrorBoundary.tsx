import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ShowCraftLogo } from './ShowCraftLogo';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('LuvioIQ ErrorBoundary:', error, info);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0B] p-6 text-zinc-100">
        <div className="w-full max-w-md rounded-lg border border-[#27272A] bg-[#111113] p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShowCraftLogo className="h-4 w-4" />
            LuvioIQ
          </div>
          <h1 className="mt-5 text-base font-semibold text-white">Something went wrong</h1>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
            {this.state.message}
          </p>
          <div className="mt-6 flex gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-md bg-zinc-100 px-3.5 py-2 text-xs font-semibold text-zinc-950 hover:bg-white"
            >
              Reload Page
            </button>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="rounded-md border border-[#27272A] bg-[#0A0A0B] px-3.5 py-2 text-xs font-medium text-zinc-200 hover:border-zinc-500"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }
}
