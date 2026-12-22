// @vitest-environment jsdom
import { describe, expect, it, vi, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import i18n from '../i18n/index.js';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { PresenterProvider } from '../context/PresenterContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { GameProgressProvider } from '../context/GameProgressContext.jsx';
import { VideoFacade } from '../components/ui/VideoFacade.jsx';
import { ErrorBoundary } from '../components/layout/ErrorBoundary.jsx';
import AlgorithmPage from '../pages/AlgorithmPage.jsx';
import NotFound from '../pages/NotFound.jsx';
import Settings from '../pages/Settings.jsx';
import Timeline from '../pages/Timeline.jsx';

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

function withProviders(node, initialEntries = ['/']) {
  return render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <PresenterProvider>
          <ToastProvider>
            <GameProgressProvider>
              <MemoryRouter initialEntries={initialEntries}>{node}</MemoryRouter>
            </GameProgressProvider>
          </ToastProvider>
        </PresenterProvider>
      </ThemeProvider>
    </I18nextProvider>
  );
}

describe('QA coverage: VideoFacade, ErrorBoundary, routing, Settings, Timeline, SelfTest failure', () => {
  it('VideoFacade shows coming-soon when url is null and renders lazy youtube-nocookie iframe immediately', () => {
    const { rerender } = withProviders(<VideoFacade video={{ title: 'Demo video', url: null }} />);
    expect(screen.getByText(/video coming soon/i)).toBeTruthy();

    rerender(
      <I18nextProvider i18n={i18n}>
        <ThemeProvider>
          <PresenterProvider>
            <ToastProvider>
              <GameProgressProvider>
                <MemoryRouter>
                  <VideoFacade
                    video={{
                      title: 'Demo video',
                      channel: 'Demo channel',
                      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
                    }}
                  />
                </MemoryRouter>
              </GameProgressProvider>
            </ToastProvider>
          </PresenterProvider>
        </ThemeProvider>
      </I18nextProvider>
    );

    const frame = document.querySelector('iframe');
    expect(frame).toBeTruthy();
    expect(frame.getAttribute('loading')).toBe('lazy');
    expect(frame.getAttribute('src')).toContain('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
    expect(frame.getAttribute('src')).not.toContain('autoplay=1');
  });

  it('ErrorBoundary catches thrown error and renders friendly recovery UI', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    function Boom() {
      throw new Error('Synthetic QA boom');
    }
    withProviders(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>
    );
    expect(screen.getByRole('heading', { name: /something went wrong/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /back to algorithms/i })).toBeTruthy();
  });

  it('Unknown route and unknown algorithm ID show NotFound state with a single h1', async () => {
    withProviders(
      <Routes>
        <Route path="/algorithms/:id" element={<AlgorithmPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>,
      ['/does-not-exist']
    );
    const h1 = await screen.findByRole('heading', { level: 1 });
    expect(h1.textContent).toMatch(/not found/i);

    cleanup();
    withProviders(
      <Routes>
        <Route path="/algorithms/:id" element={<AlgorithmPage />} />
      </Routes>,
      ['/algorithms/not-a-real-cipher']
    );
    const h1Algo = await screen.findByRole('heading', { level: 1 });
    expect(h1Algo.textContent).toMatch(/not found/i);
  });

  it('Settings persists theme, motion, and presenter mode in localStorage (only zd.* keys)', async () => {
    const user = userEvent.setup();
    withProviders(<Settings />, ['/settings']);

    await user.click(screen.getByRole('radio', { name: /light/i }));
    await user.click(screen.getByRole('radio', { name: /reduce/i }));
    await user.click(screen.getByRole('switch', { name: /presenter mode/i }));

    expect(localStorage.getItem('zd.theme')).toBe('light');
    expect(localStorage.getItem('zd.motion')).toBe('reduce');
    expect(localStorage.getItem('zd.presenter')).toBe('true');

    const keys = Object.keys(localStorage);
    const allowed = new Set(['zd.theme', 'zd.lang', 'zd.presenter', 'zd.motion', 'zd.progress']);
    expect(keys.every((k) => allowed.has(k))).toBe(true);
  });

  it('Timeline renders events in chronological order including 1976 DH before 1977 DES', async () => {
    const user = userEvent.setup();
    withProviders(<Timeline />, ['/timeline']);
    const html = document.body.innerHTML;
    expect(html.indexOf('Diffie-Hellman Key Exchange')).toBeGreaterThan(-1);
    expect(html.indexOf('Data Encryption Standard (DES)')).toBeGreaterThan(-1);
    expect(html.indexOf('Diffie-Hellman Key Exchange')).toBeLessThan(
      html.indexOf('Data Encryption Standard (DES)')
    );
    const dhBtn = screen.getByRole('button', { name: /Diffie-Hellman Key Exchange/i });
    await user.click(dhBtn);
    expect(screen.getByRole('link', { name: /open algorithm/i })).toBeTruthy();
  });

  it('SelfTest displays a failed vector cleanly when one vector is simulated to fail', async () => {
    vi.resetModules();
    vi.doMock('../crypto/testVectors.js', async (orig) => {
      const mod = await orig();
      return {
        ...mod,
        runAllKnownAnswerTests: async () => [
          {
            id: mod.KNOWN_ANSWER_VECTORS[0].id,
            algorithmId: mod.KNOWN_ANSWER_VECTORS[0].algorithmId,
            label: mod.KNOWN_ANSWER_VECTORS[0].label,
            expected: 'KHOOR',
            actual: 'WRONG',
            passed: false,
            durationMs: 1,
          },
        ],
      };
    });
    const { default: MockedSelfTest } = await import('../pages/SelfTest.jsx');
    const user = userEvent.setup();
    withProviders(<MockedSelfTest />, ['/self-test']);
    await user.click(screen.getByRole('button', { name: /run all tests/i }));
    expect(await screen.findByText(/0 of 15 vectors passed/i)).toBeTruthy();
    expect(screen.getByText(/^FAIL$/i)).toBeTruthy();
    vi.doUnmock('../crypto/testVectors.js');
    vi.resetModules();
  });
});
