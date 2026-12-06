import { Component } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button, Logo } from '@/components/ui';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Intentionally omit stack traces from production UI
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 py-12 text-center">
          <div className="max-w-md rounded-[12px] border border-slate-200 bg-white p-8 shadow-xs">
            <div className="mb-4 flex justify-center">
              <Logo variant="mark" height={44} />
            </div>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
              <AlertTriangle className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h1 className="mt-4 text-xl font-bold text-ink">Something went wrong</h1>
            <p className="mt-2 text-sm text-ink-secondary">
              An unexpected error occurred while rendering this page. Please reload and try again.
            </p>
            <div className="mt-6 flex justify-center">
              <Button variant="primary" onClick={this.handleReload}>
                <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                Reload page
              </Button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
