import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected workspace error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Workspace ErrorBoundary caught error:', error, info);
  }

  handleReload = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendly = 'Something interrupted your workspace session. Your saved data remains protected.';
    try {
      const parsed = JSON.parse(this.state.message) as { error?: string };
      if (parsed.error && parsed.error.toLowerCase().includes('permission')) {
        friendly = 'Access was denied by workspace security rules. Please verify you are signed in with a verified account.';
      }
    } catch {
      // plain error text
    }

    return (
      <div className="cs-canvas flex min-h-screen items-center justify-center p-6">
        <div className="cs-glass w-full max-w-md rounded-2xl border border-[#FB7185]/40 p-7 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FB7185]/15 text-[#FB7185]">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Workspace Recovery
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {friendly}
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="cs-btn-primary mt-6 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Return to Workspace
          </button>
        </div>
      </div>
    );
  }
}
