import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#080A09] text-[#E9EFEA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#0E120F] border border-[#EF4444]/45 rounded-2xl p-6 shadow-xl">
            <div className="flex items-center gap-3 text-[#F87171] mb-3">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h2 className="text-lg font-semibold">Workspace Recovery</h2>
            </div>
            <p className="text-sm text-[#98A69B] mb-5">
              An unexpected rendering error occurred. No document data was transmitted or stored externally.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#35B420] hover:bg-[#2c991a] text-[#050805] font-semibold text-sm transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Restore Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
