import { Component } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';

/**
 * Prevents unexpected runtime rendering errors from leaving users with a blank page.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    console.error('[BriefReady] Unexpected UI error:', error);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-screen flex items-center justify-center bg-[var(--color-bg-app)] p-6">
          <div
            role="alert"
            className="br-card max-w-md rounded-2xl p-6 text-center"
          >
            <AlertCircle className="mx-auto h-8 w-8 text-rose-600 dark:text-rose-400" aria-hidden="true" />
            <h1 className="mt-3 text-lg font-semibold text-[var(--color-text-primary)]">
              Something went wrong
            </h1>
            <p className="mt-1.5 text-sm text-[var(--color-text-secondary)]">
              BriefReady hit an unexpected display error. Your request is not stored — reload the
              page to start fresh.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="br-btn-primary mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Reload BriefReady
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
