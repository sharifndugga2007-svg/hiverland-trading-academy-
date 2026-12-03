import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends React.Component<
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
      message: error?.message || 'Unexpected workspace error.',
    };
  }

  handleRecover = () => {
    try {
      window.localStorage.removeItem('hiverland_academy_v1');
      window.localStorage.removeItem('hiverland_node_identity_v2');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#030407] text-white flex items-center justify-center p-6">
          <div className="liquid-glass max-w-md w-full rounded-2xl p-6 text-center space-y-4">
            <h1 className="font-display text-xl font-bold text-white">HIVERLAND</h1>
            <p className="text-xs text-neutral-300">{this.state.message}</p>
            <button
              type="button"
              onClick={this.handleRecover}
              className="liquid-btn-primary rounded-xl px-5 py-2.5 text-xs font-semibold"
            >
              Reset Cache & Open Hiverland
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <AppErrorBoundary>
    <App />
  </AppErrorBoundary>
);
