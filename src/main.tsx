import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { LanguageProvider } from './lib/i18n';
import './index.css';

interface ErrorBoundaryState {
  hasError: boolean;
}

class AppErrorBoundary extends React.Component<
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

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F6F7F5] dark:bg-[#0D1412] text-[#17211E] dark:text-[#ECF0EE] p-6">
          <div className="max-w-md text-center space-y-4">
            <h1 className="font-display text-3xl font-semibold">Something interrupted Deen Islam World Hub</h1>
            <p className="text-sm text-[#56635F] dark:text-[#98A6A1]">
              Please reload the page to return to your prayers, Quran, duas, and bayanat.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[42px] px-5 rounded-xl bg-[#0F5149] dark:bg-[#5FA89A] text-white dark:text-[#0D1412] text-sm font-semibold hover:bg-[#0B3F39] dark:hover:bg-[#74B8AB] transition-colors cursor-pointer"
            >
              Reload app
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
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </AppErrorBoundary>
);

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        const warmLoadedAssets = () => {
          const worker =
            registration.active || navigator.serviceWorker.controller;
          if (!worker || typeof performance === 'undefined') return;
          const urls = performance
            .getEntriesByType('resource')
            .map((entry) => entry.name)
            .filter((name) => name.startsWith(window.location.origin) && !name.includes('/api/'));
          if (urls.length > 0) {
            worker.postMessage({ type: 'WARM_ASSETS', urls });
          }
        };

        if (registration.active) {
          warmLoadedAssets();
        } else {
          navigator.serviceWorker.ready.then(() => warmLoadedAssets()).catch(() => undefined);
        }

        registration.addEventListener('updatefound', () => {
          const nextWorker = registration.installing;
          if (!nextWorker) return;
          nextWorker.addEventListener('statechange', () => {
            if (nextWorker.state === 'installed' && navigator.serviceWorker.controller) {
              nextWorker.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      })
      .catch(() => {
        // Ignore registration errors in restricted preview/sandbox environments
      });
  });
}

