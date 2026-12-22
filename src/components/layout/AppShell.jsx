import { Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { hasWebCrypto } from '../../crypto/helpers/errors.js';
import { Header } from './Header.jsx';
import { Footer } from './Footer.jsx';
import { MobileTabBar } from './MobileTabBar.jsx';
import { ErrorBoundary } from './ErrorBoundary.jsx';
import { ToastRegion } from '../ui/ToastRegion.jsx';
import { ErrorMessage } from '../ui/ErrorMessage.jsx';

export function AppShell() {
  const { t } = useTranslation();
  const webCryptoOk = hasWebCrypto();

  return (
    <div className="relative min-h-dvh flex flex-col bg-[var(--color-bg)] text-[var(--color-text)] overflow-x-clip">
      <div
        className="zd-ambient-bg fixed inset-0 z-0 pointer-events-none"
        aria-hidden="true"
      />
      <a href="#main-content" className="skip-link">
        {t('app.skipToContent')}
      </a>
      <Header />
      <main
        id="main-content"
        tabIndex={-1}
        className="relative z-10 flex-1 mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12"
      >
        {!webCryptoOk ? (
          <div className="mb-6">
            <ErrorMessage variant="warning" message={t('errors.common.noWebCrypto')} />
          </div>
        ) : null}
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
      <MobileTabBar />
      <ToastRegion />
    </div>
  );
}
