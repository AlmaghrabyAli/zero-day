// @vitest-environment jsdom
import '@testing-library/react';
import { webcrypto } from 'node:crypto';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import i18n, { ensureLanguageLoaded } from '../i18n/index.js';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { PresenterProvider } from '../context/PresenterContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { GameProgressProvider } from '../context/GameProgressContext.jsx';
import { getAlgorithmById } from '../data/algorithms.js';
import { TryPanel } from '../components/cipher/TryPanel.jsx';
import { Tabs } from '../components/ui/Tabs.jsx';
import { SegmentedControl } from '../components/ui/SegmentedControl.jsx';
import { ResultBlock } from '../components/cipher/ResultBlock.jsx';
import { StepPlayer } from '../components/visualizers/StepPlayer.jsx';
import { QuizPlayer } from '../components/learn/QuizPlayer.jsx';
import { Header } from '../components/layout/Header.jsx';
import Algorithms from '../pages/Algorithms.jsx';
import SelfTest from '../pages/SelfTest.jsx';
import SecretChat from '../pages/SecretChat.jsx';
import CaesarBruteForce from '../pages/CaesarBruteForce.jsx';
import RsaFactoring from '../pages/RsaFactoring.jsx';
import Game from '../pages/Game.jsx';

function renderWithProviders(ui, { route = '/' } = {}) {
  return render(
    <ThemeProvider>
      <PresenterProvider>
        <ToastProvider>
          <GameProgressProvider>
            <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
          </GameProgressProvider>
        </ToastProvider>
      </PresenterProvider>
    </ThemeProvider>
  );
}

beforeAll(() => {
  if (!window.matchMedia) {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: vi.fn().mockImplementation((query) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  }

  // Ensure real Web Crypto API is available inside jsdom tests
  if (!globalThis.crypto?.subtle && webcrypto?.subtle) {
    Object.defineProperty(globalThis, 'crypto', {
      value: webcrypto,
      configurable: true,
    });
  }

  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
    configurable: true,
  });
});

beforeEach(async () => {
  window.localStorage.clear();
  await i18n.changeLanguage('en');
});

afterEach(() => {
  cleanup();
});

describe('UI primitives and reusable components (§16.2)', () => {
  it('Tabs supports click and ArrowRight keyboard navigation', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Tabs
        ariaLabel="Cipher tabs"
        activeId="try"
        onChange={onChange}
        tabs={[
          { id: 'try', label: 'Try' },
          { id: 'visualize', label: 'Visualize' },
          { id: 'learn', label: 'Learn' },
        ]}
      />
    );

    const tryTab = screen.getByRole('tab', { name: 'Try' });
    tryTab.focus();
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalledWith('visualize');

    await user.click(screen.getByRole('tab', { name: 'Learn' }));
    expect(onChange).toHaveBeenCalledWith('learn');
  });

  it('SegmentedControl switches options cleanly', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <SegmentedControl
        ariaLabel="Operation"
        value="encrypt"
        onChange={onChange}
        options={[
          { value: 'encrypt', label: 'Encrypt' },
          { value: 'decrypt', label: 'Decrypt' },
        ]}
      />
    );

    await user.click(screen.getByRole('radio', { name: 'Decrypt' }));
    expect(onChange).toHaveBeenCalledWith('decrypt');
  });

  it('ResultBlock copies output and switches Text/Hex/Base64 format', async () => {
    const user = userEvent.setup();
    const copySpy = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);
    renderWithProviders(<ResultBlock output="Hello" showFormatSwitch />);

    await user.click(screen.getByRole('button', { name: 'Copy' }));
    expect(copySpy).toHaveBeenCalledWith('Hello');

    await user.click(screen.getByRole('radio', { name: 'Hex' }));
    expect(screen.getByText('48656c6c6f')).toBeTruthy();

    await user.click(screen.getByRole('radio', { name: 'Base64' }));
    expect(screen.getByText('SGVsbG8=')).toBeTruthy();
  });

  it('StepPlayer advances, goes back, and toggles speed', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <StepPlayer
        steps={[
          { explanation: 'Step one detail' },
          { explanation: 'Step two detail' },
          { explanation: 'Step three detail' },
        ]}
        renderStage={(step) => <div data-testid="stage">{step.explanation}</div>}
      />
    );

    expect(screen.getByTestId('stage').textContent).toBe('Step one detail');
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByTestId('stage').textContent).toBe('Step two detail');
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByTestId('stage').textContent).toBe('Step one detail');

    const speed2x = screen.getByRole('button', { name: '2x' });
    await user.click(speed2x);
    expect(speed2x.getAttribute('aria-pressed')).toBe('true');
  });

  it('QuizPlayer answers a question, shows feedback, and finishes the quiz', async () => {
    const user = userEvent.setup();
    renderWithProviders(<QuizPlayer algorithmId="caesar" />);

    await waitFor(() => {
      expect(screen.getByText('Question 1 of 4')).toBeTruthy();
    });

    // Answer all 4 questions quickly
    for (let i = 0; i < 4; i += 1) {
      const options = screen
        .getAllByRole('button')
        .filter((b) => !/Next question|See score/.test(b.textContent || ''));
      await user.click(options[0]);
      const nextBtn =
        screen.queryByRole('button', { name: 'Next question' }) ||
        screen.queryByRole('button', { name: 'See score' });
      expect(nextBtn).toBeTruthy();
      await user.click(nextBtn);
    }

    expect(screen.getByText('Quiz complete')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Try quiz again' })).toBeTruthy();
  });

  it('Header toggles MoreMenu, theme, and language (with RTL attribute)', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Header />);

    await user.click(screen.getByRole('button', { name: /More/i }));
    expect(screen.getByRole('menu')).toBeTruthy();

    const themeBtn = screen.getByRole('button', { name: /Switch theme/i });
    const initialTheme = document.documentElement.dataset.theme;
    await user.click(themeBtn);
    expect(document.documentElement.dataset.theme).not.toBe(initialTheme);

    await ensureLanguageLoaded('ar');
    await user.click(screen.getByRole('button', { name: 'Switch language' }));
    await waitFor(() => {
      expect(document.documentElement.dir).toBe('rtl');
      expect(document.documentElement.lang).toBe('ar');
    });
  });
});

describe('TryPanel, Algorithms, Self-Test (§16.2)', () => {
  it('TryPanel fills Caesar example, encrypts HELLO -> KHOOR, swaps, decrypts back to HELLO, and clears', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TryPanel algorithm={getAlgorithmById('caesar')} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Try an example' })).toBeTruthy();
    });

    await user.click(screen.getByRole('button', { name: 'Try an example' }));
    await user.click(screen.getByRole('button', { name: 'Encrypt' }));

    await waitFor(() => {
      expect(screen.getByText('KHOOR')).toBeTruthy();
    });

    await user.click(screen.getByRole('button', { name: 'Use as input' }));
    await user.click(screen.getByRole('button', { name: 'Decrypt' }));

    await waitFor(() => {
      expect(screen.getByText('HELLO')).toBeTruthy();
    });

    const clearButtons = screen.getAllByRole('button', { name: 'Clear' });
    await user.click(clearButtons[clearButtons.length - 1]);
    expect(screen.getByLabelText('Encrypted text').value).toBe('');
  });

  it('TryPanel shows AES Advanced options with only 128/256 and GCM/CBC warning', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TryPanel algorithm={getAlgorithmById('aes')} />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Advanced' })).toBeTruthy();
    });

    await user.click(screen.getByRole('button', { name: 'Advanced' }));
    expect(screen.getByRole('option', { name: '256-bit (recommended)' })).toBeTruthy();
    expect(screen.getByRole('option', { name: '128-bit' })).toBeTruthy();
    expect(screen.queryByRole('option', { name: /192/ })).toBeNull();

    const modeSelect = screen.getByLabelText('Cipher mode');
    await user.selectOptions(modeSelect, 'CBC');
    expect(screen.getByText(/AES-CBC has no tamper detection/i)).toBeTruthy();
  });

  it('Algorithms page searches, filters categories, and shows empty state', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Algorithms />);

    expect(screen.getAllByRole('heading', { level: 2 }).length).toBe(14);
    expect(screen.getAllByText('Classical · Substitution').length).toBe(7);
    expect(screen.getAllByText('Classical · Transposition').length).toBe(2);

    await user.click(screen.getByRole('button', { name: 'Classical' }));
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBe(9);
    await user.click(screen.getByRole('button', { name: 'All' }));

    const search = screen.getByRole('searchbox', { name: 'Search algorithms' });
    await user.type(search, 'enigma');
    expect(screen.getByRole('heading', { level: 2, name: 'Enigma' })).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 2, name: 'AES' })).toBeNull();

    await user.clear(search);
    await user.type(search, 'zigzag');
    expect(screen.getByText('No algorithm found.')).toBeTruthy();

    await user.clear(search);
    await user.type(search, 'zzzz-no-match');
    expect(screen.getByText('No algorithm found.')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getAllByRole('heading', { level: 2 }).length).toBe(14);
  });

  it('SelfTest executes all 15 known-answer vectors and passes', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SelfTest />);

    await user.click(screen.getByRole('button', { name: 'Run all tests' }));
    await waitFor(
      () => {
        expect(screen.getByText('15 of 15 vectors passed')).toBeTruthy();
      },
      { timeout: 10000 }
    );
  });

  it('TryPanel runs Monoalphabetic live mapping, encrypt/decrypt, and Random alphabet button', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TryPanel algorithm={getAlgorithmById('monoalphabetic')} />);

    await waitFor(() => {
      expect(screen.getByText('Live substitution mapping (A to Z)')).toBeTruthy();
    });

    await user.click(screen.getByRole('button', { name: 'Try an example' }));
    await user.click(screen.getByRole('button', { name: 'Encrypt' }));
    await waitFor(() => {
      expect(screen.getByText('siaa zq lkba. va zoa rfpbluaoar!')).toBeTruthy();
    });

    await user.click(screen.getByRole('button', { name: 'Advanced' }));
    await user.click(screen.getByRole('button', { name: 'Random alphabet' }));
    const customInput = screen.getByLabelText('Custom alphabet');
    expect(customInput.value).toMatch(/^[A-Z]{26}$/);
    expect(new Set(customInput.value.split('')).size).toBe(26);
  });

  it('TryPanel runs Row-Column Transposition encrypt and validates key longer than text', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TryPanel algorithm={getAlgorithmById('row-column')} />);

    await waitFor(() => {
      expect(screen.getByLabelText('Key')).toBeTruthy();
    });

    await user.click(screen.getByRole('button', { name: 'Try an example' }));
    await user.click(screen.getByRole('button', { name: 'Encrypt' }));
    await waitFor(() => {
      expect(screen.getByText('TKAATNACDTAW')).toBeTruthy();
    });

    const input = screen.getByLabelText('Input text');
    await user.clear(input);
    await user.type(input, 'HI');
    await user.click(screen.getByRole('button', { name: 'Encrypt' }));
    expect(await screen.findByText(/cannot be longer than the text/i)).toBeTruthy();
  });
});

describe('Round C features: Secret Chat, Attack Lab, Game (§16.2)', () => {
  it('Secret Chat runs plaintext clean, encrypted clean, and encrypted tamper rejection', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SecretChat />);

    // Step 1: Plaintext readable by Eve
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    await waitFor(() => {
      expect(screen.getByText(/Eve can read Alice's message clearly/i)).toBeTruthy();
    });

    // Step 2: Encrypted (AES-GCM)
    await user.click(screen.getByRole('button', { name: 'Step 2: Encrypted' }));
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    await waitFor(() => {
      expect(screen.getByText(/Eve sees only scrambled ciphertext/i)).toBeTruthy();
    });

    // Step 3: Encrypted + Tampered -> Bob rejects
    await user.click(screen.getByRole('button', { name: 'Step 3: Tampered' }));
    await user.click(screen.getByRole('button', { name: 'Send message' }));
    await waitFor(() => {
      expect(
        screen.getByText('Message was changed on the way. Bob rejected it.')
      ).toBeTruthy();
    });
  });

  it('Attack Lab tools crack Caesar and factor small RSA', async () => {
    const user = userEvent.setup();

    // Caesar Brute-Force
    const { unmount: u1 } = renderWithProviders(<CaesarBruteForce />);
    await user.click(screen.getByRole('button', { name: 'Try an example' }));
    await user.click(screen.getByRole('button', { name: 'Crack' }));
    await waitFor(() => {
      expect(screen.getByText(/Best guess \(shift 3\)/i)).toBeTruthy();
      expect(screen.getAllByText('MEET ME AT THE OLD LIBRARY').length).toBeGreaterThanOrEqual(1);
    });
    u1();

    // Small RSA Factoring
    renderWithProviders(<RsaFactoring />);
    await user.click(screen.getByRole('button', { name: 'Factor' }));
    await waitFor(() => {
      expect(screen.getByText('53')).toBeTruthy();
      expect(screen.getByText('61')).toBeTruthy();
      expect(screen.getByText('3120')).toBeTruthy();
      expect(screen.getByText('2753')).toBeTruthy();
    });
  });

  it('Game mission flow shows 3D vault, Eve taunt on wrong guess, clears 3 rounds, and saves progress', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route path="/game" element={<Game />} />
        <Route path="/game/:missionId" element={<Game />} />
      </Routes>,
      { route: '/game/m1' }
    );

    await user.click(screen.getByRole('button', { name: 'Skip' }));

    for (let roundNum = 1; roundNum <= 3; roundNum += 1) {
      await waitFor(() => {
        expect(screen.getByText(`Round ${roundNum} of 3`)).toBeTruthy();
      });

      if (roundNum === 1) {
        // Trigger a wrong answer first and verify Eve pops up laughing!
        const answerBox = screen.getByLabelText('Decoded plaintext');
        await user.type(answerBox, 'DEFINITELY WRONG');
        await user.click(screen.getByRole('button', { name: 'Submit answer' }));
        await waitFor(() => {
          expect(screen.getByRole('alert')).toBeTruthy();
          expect(screen.getByText('Eve laughs!')).toBeTruthy();
        });
        await user.click(screen.getByRole('button', { name: 'Retry!' }));
      }

      // Reveal all 3 hints on round 1 so stars become 2 (proves hint penalty works)
      await user.click(screen.getByRole('button', { name: /Hint \(0\/3\)/i }));
      await user.click(screen.getByRole('button', { name: /Hint \(1\/3\)/i }));
      await user.click(screen.getByRole('button', { name: /Hint \(2\/3\)/i }));

      // Extract the real shift number from the 3rd hint ("Try shift X...")
      const hintEl = screen.getByText(/Try shift \d+/i);
      const match = hintEl.textContent.match(/Try shift (\d+)/i);
      expect(match).toBeTruthy();
      const shiftVal = match[1];

      const shiftInput = screen.getByLabelText('Try Caesar shift');
      await user.clear(shiftInput);
      await user.type(shiftInput, shiftVal);
      await user.click(screen.getByRole('button', { name: 'Decode with key' }));

      await waitFor(() => {
        expect(screen.getByText('Vault unlocked!')).toBeTruthy();
      });

      const nextBtn =
        roundNum < 3
          ? screen.getByRole('button', { name: 'Next round' })
          : screen.getByRole('button', { name: 'Awesome, continue!' });
      await user.click(nextBtn);
    }

    await waitFor(() => {
      expect(screen.getByText('Mission complete!')).toBeTruthy();
      expect(screen.getByText('You earned 2 out of 3 stars.')).toBeTruthy();
    });

    // Navigate back to 6-level mission hub and verify progress saved out of 18
    await user.click(screen.getByRole('button', { name: 'Back to missions' }));
    const hubProgress = await screen.findByText('2 / 18');
    expect(within(hubProgress.parentElement).getByText(/Stars earned: 2 \/ 18/)).toBeTruthy();
  });
});
