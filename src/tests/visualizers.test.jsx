// @vitest-environment jsdom
import { webcrypto } from 'node:crypto';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { I18nextProvider } from 'react-i18next';
import i18n, { ensureLanguageLoaded } from '../i18n/index.js';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { PresenterProvider } from '../context/PresenterContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import { GameProgressProvider } from '../context/GameProgressContext.jsx';
import { getAlgorithmById } from '../data/algorithms.js';
import { cipher as playfairCipher, playfairSteps } from '../crypto/playfair.js';
import { cipher as railFenceCipher, railFenceSteps } from '../crypto/railFence.js';
import { cipher as monoCipher, monoalphabeticSteps } from '../crypto/monoalphabetic.js';
import { cipher as rowColCipher, rowColumnSteps } from '../crypto/rowColumn.js';
import { cipher as hillCipher, hillSteps } from '../crypto/hill.js';
import { cipher as otpCipher, otpSteps } from '../crypto/oneTimePad.js';
import { cipher as desCipher, desBlock, desBlockSteps } from '../crypto/des.js';
import { aes128BlockSteps, aesBlockFipsCheck } from '../crypto/aes.js';
import { calculateDiffieHellman, diffieHellmanSteps } from '../crypto/diffieHellman.js';
import { bytesToHex, hexToBytes } from '../crypto/helpers/bytes.js';
import { PlayfairVisualizer } from '../components/visualizers/PlayfairVisualizer.jsx';
import { RailFenceVisualizer } from '../components/visualizers/RailFenceVisualizer.jsx';
import { MonoalphabeticVisualizer } from '../components/visualizers/MonoalphabeticVisualizer.jsx';
import { RowColumnVisualizer } from '../components/visualizers/RowColumnVisualizer.jsx';
import { HillVisualizer } from '../components/visualizers/HillVisualizer.jsx';
import { OtpVisualizer } from '../components/visualizers/OtpVisualizer.jsx';
import { DesVisualizer } from '../components/visualizers/DesVisualizer.jsx';
import { AesVisualizer } from '../components/visualizers/AesVisualizer.jsx';
import { DiffieHellmanVisualizer } from '../components/visualizers/DiffieHellmanVisualizer.jsx';
import { VideoFacade, parseTimestampToSeconds } from '../components/ui/VideoFacade.jsx';
import videos from '../content/videos.json';

function withProviders(ui) {
  return render(
    <I18nextProvider i18n={i18n}>
      <ThemeProvider>
        <PresenterProvider>
          <ToastProvider>
            <GameProgressProvider>
              <MemoryRouter>{ui}</MemoryRouter>
            </GameProgressProvider>
          </ToastProvider>
        </PresenterProvider>
      </ThemeProvider>
    </I18nextProvider>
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
  if (!globalThis.crypto?.subtle && webcrypto?.subtle) {
    Object.defineProperty(globalThis, 'crypto', {
      value: webcrypto,
      configurable: true,
    });
  }
});

beforeEach(async () => {
  window.localStorage.clear();
  document.documentElement.dir = 'ltr';
  document.documentElement.lang = 'en';
  await i18n.changeLanguage('en');
});

afterEach(() => {
  cleanup();
});

describe('Algorithm registry flags for visualizers and classical techniques', () => {
  it('sets hasVisualizer=true for all approved visualizers and false for enigma, with accurate technique labels', () => {
    for (const id of [
      'monoalphabetic',
      'row-column',
      'playfair',
      'rail-fence',
      'hill',
      'one-time-pad',
      'des',
      'aes',
      'diffie-hellman',
    ]) {
      expect(getAlgorithmById(id)?.hasVisualizer).toBe(true);
    }
    expect(getAlgorithmById('enigma')?.hasVisualizer).toBe(false);

    for (const id of ['caesar', 'monoalphabetic', 'vigenere', 'playfair', 'hill', 'one-time-pad', 'enigma']) {
      expect(getAlgorithmById(id)?.technique).toBe('substitution');
    }
    for (const id of ['rail-fence', 'row-column']) {
      expect(getAlgorithmById(id)?.technique).toBe('transposition');
    }
  });
});

describe('Video catalog and clickable timestamp chapters', () => {
  it('stores Team Zero Day unlisted RSA URL, verified new algorithm videos, and parses timestamps accurately', () => {
    expect(videos.rsa.url).toBe('https://youtu.be/j8ziAyyRx1E');
    expect(videos.monoalphabetic.url).toBe('https://www.youtube.com/watch?v=Tu_f31Xb-pg');
    expect(videos['row-column'].url).toBe('https://www.youtube.com/watch?v=3S-dEoxW1kk');
    expect(parseTimestampToSeconds('0:00')).toBe(0);
    expect(parseTimestampToSeconds('9:00')).toBe(540);
    expect(parseTimestampToSeconds('13:12')).toBe(792);
    expect(parseTimestampToSeconds('1:02:03')).toBe(3723);
  });

  it('renders youtube-nocookie iframe immediately with lazy loading and jumps to exact chapter seconds on click', async () => {
    const user = userEvent.setup();
    withProviders(<VideoFacade video={videos.rsa} showChapters chaptersTitle="Chapters" />);
    const initialFrame = document.querySelector('iframe');
    expect(initialFrame).toBeTruthy();
    expect(initialFrame.getAttribute('loading')).toBe('lazy');
    expect(initialFrame.getAttribute('src')).toContain('https://www.youtube-nocookie.com/embed/j8ziAyyRx1E?');
    expect(initialFrame.getAttribute('src')).not.toContain('autoplay=1');

    const chBtn = screen.getByRole('button', { name: /9:00/i });
    await user.click(chBtn);
    const frame = document.querySelector('iframe');
    expect(frame).toBeTruthy();
    const src = frame.getAttribute('src');
    expect(src).toContain('https://www.youtube-nocookie.com/embed/j8ziAyyRx1E?');
    expect(src).toContain('autoplay=1');
    expect(src).toContain('start=540');
  });
});

describe('Real step generator correctness (final step matches real encrypt/decrypt)', () => {
  it('Playfair steps match real encrypt and decrypt known vector', async () => {
    const text = 'HIDE THE GOLD IN THE TREE STUMP';
    const key = 'PLAYFAIR EXAMPLE';
    const steps = playfairSteps(text, { key }, false);
    expect(steps.length).toBeGreaterThan(2);
    const enc = await playfairCipher.encrypt(text, { key });
    expect(enc.ok).toBe(true);
    expect(enc.output).toBe('BMODZBXDNABEKUDMUIXMMOUVIF');
    expect(steps[steps.length - 1].output).toBe(enc.output);

    const decSteps = playfairSteps(enc.output, { key }, true);
    const dec = await playfairCipher.decrypt(enc.output, { key });
    expect(dec.ok).toBe(true);
    expect(decSteps[decSteps.length - 1].output).toBe(dec.output);
  });

  it('Rail Fence steps match real encrypt and decrypt known vector (plus Unicode)', async () => {
    const text = 'WEAREDISCOVEREDFLEEATONCE';
    const steps = railFenceSteps(text, { rails: 3 }, false);
    expect(steps.length).toBeGreaterThan(0);
    const enc = await railFenceCipher.encrypt(text, { rails: 3 });
    expect(enc.output).toBe('WECRLTEERDSOEEFEAOCAIVDEN');
    expect(steps[steps.length - 1].output).toBe(enc.output);

    const decSteps = railFenceSteps(enc.output, { rails: 3 }, true);
    const dec = await railFenceCipher.decrypt(enc.output, { rails: 3 });
    expect(dec.output).toBe(text);
    expect(decSteps[decSteps.length - 1].output).toBe(dec.output);

    const ar = 'مرحبا بالعالم';
    const arEnc = await railFenceCipher.encrypt(ar, { rails: 3 });
    const arSteps = railFenceSteps(ar, { rails: 3 }, false);
    expect(arSteps[arSteps.length - 1].output).toBe(arEnc.output);
  });

  it('Hill steps match real 2x2 and 3x3 encrypt/decrypt known vectors', async () => {
    const mat2 = [[3, 3], [2, 5]];
    const enc2 = await hillCipher.encrypt('HELP', { size: '2', matrix: mat2 });
    const s2 = hillSteps('HELP', { size: '2', matrix: mat2 }, false);
    expect(s2.length).toBeGreaterThan(0);
    expect(enc2.output).toBe('HIAT');
    expect(s2[s2.length - 1].output).toBe('HIAT');

    const dec2 = await hillCipher.decrypt('HIAT', { size: '2', matrix: mat2 });
    const sd2 = hillSteps('HIAT', { size: '2', matrix: mat2 }, true);
    expect(dec2.output).toBe('HELP');
    expect(sd2[sd2.length - 1].output).toBe('HELP');

    const mat3 = [[6, 24, 1], [13, 16, 10], [20, 17, 15]];
    const enc3 = await hillCipher.encrypt('ACT', { size: '3', matrix: mat3 });
    const s3 = hillSteps('ACT', { size: '3', matrix: mat3 }, false);
    expect(s3[s3.length - 1].output).toBe(enc3.output);
  });

  it('One-Time Pad steps match real encrypt and decrypt known vector', async () => {
    const enc = await otpCipher.encrypt('HELLO', { key: 'XMCKL' });
    const steps = otpSteps('HELLO', { key: 'XMCKL' }, false);
    expect(steps.length).toBe(5);
    expect(enc.output).toBe('EQNVZ');
    expect(steps[steps.length - 1].output).toBe('EQNVZ');

    const dec = await otpCipher.decrypt('EQNVZ', { key: 'XMCKL' });
    const dSteps = otpSteps('EQNVZ', { key: 'XMCKL' }, true);
    expect(dec.output).toBe('HELLO');
    expect(dSteps[dSteps.length - 1].output).toBe('HELLO');
  });

  it('DES single-block steps match FIPS 46-3 vector and desBlock()', () => {
    const keyHex = '133457799BBCDFF1';
    const blockHex = '0123456789ABCDEF';
    const steps = desBlockSteps(blockHex, { key: keyHex }, false);
    expect(steps.length).toBe(21);
    const expected = bytesToHex(desBlock(hexToBytes(keyHex), hexToBytes(blockHex), false)).toUpperCase();
    expect(expected).toBe('85E813540F0AB405');
    expect(steps[steps.length - 1].output).toBe(expected);
    expect(desCipher.steps(blockHex, { key: keyHex }, false).length).toBe(21);

    const dSteps = desBlockSteps('85E813540F0AB405', { key: keyHex }, true);
    expect(dSteps[dSteps.length - 1].output).toBe(blockHex);
  });

  it('AES-128 single-block steps match FIPS-197 vector AND Web Crypto aesBlockFipsCheck()', async () => {
    const keyHex = '000102030405060708090a0b0c0d0e0f';
    const blockHex = '00112233445566778899aabbccddeeff';
    const steps = aes128BlockSteps(blockHex, { keyHex });
    expect(steps.length).toBe(41);
    const last = steps[steps.length - 1].output.toLowerCase();
    expect(last).toBe('69c4e0d86a7b0430d8cdb78070b4c55a');

    const webCryptoCt = await aesBlockFipsCheck(hexToBytes(keyHex), hexToBytes(blockHex));
    expect(bytesToHex(webCryptoCt).toLowerCase()).toBe(last);
  });

  it('Diffie-Hellman steps match calculateDiffieHellman() result', () => {
    const params = { p: 23, g: 5, a: 6, b: 15 };
    const steps = diffieHellmanSteps(params);
    expect(steps.length).toBe(7);
    const res = calculateDiffieHellman(params);
    expect(res.ok).toBe(true);
    expect(steps[steps.length - 1].A).toBe('8');
    expect(steps[steps.length - 1].B).toBe('19');
    expect(steps[steps.length - 1].output).toBe(res.output);
    expect(res.output).toBe('2');
  });

  it('Monoalphabetic and Row-Column steps match real encrypt/decrypt outputs', async () => {
    const monoEnc = await monoCipher.encrypt('HELLO WORLD', { keyword: 'ZEBRAS' });
    const monoSteps = monoalphabeticSteps('HELLO WORLD', { keyword: 'ZEBRAS' }, false);
    expect(monoSteps[monoSteps.length - 1].output).toBe(monoEnc.output);

    const rcEnc = await rowColCipher.encrypt('ATTACKATDAWN', { key: 'CADB' });
    const rcSteps = rowColumnSteps('ATTACKATDAWN', { key: 'CADB' }, false);
    expect(rcSteps[rcSteps.length - 1].output).toBe(rcEnc.output);
  });
});

describe('Visualizer component interactions (all 7)', () => {
  const cases = [
    {
      name: 'Playfair',
      Component: PlayfairVisualizer,
      inputId: 'viz-playfair-input',
      longText: 'HIDE THE GOLD IN THE TREE STUMP NOW',
      truncRegex: /Showing the first 16 characters/i,
    },
    {
      name: 'Rail Fence',
      Component: RailFenceVisualizer,
      inputId: 'viz-rail-input',
      longText: 'HELLO WORLD FROM ZERO DAY CRYPTOGRAPHY',
      truncRegex: /Showing the first 16 characters/i,
    },
    {
      name: 'Monoalphabetic',
      Component: MonoalphabeticVisualizer,
      inputId: 'viz-mono-input',
      longText: 'HELLO WORLD FROM ZERO DAY CRYPTOGRAPHY',
      truncRegex: /Showing the first 16 characters/i,
    },
    {
      name: 'Row-Column Transposition',
      Component: RowColumnVisualizer,
      inputId: 'viz-rowcol-input',
      longText: 'WEAREDISCOVEREDFLEEATONCEEXTRA',
      truncRegex: /Showing the first 25 characters/i,
    },
    {
      name: 'Hill',
      Component: HillVisualizer,
      inputId: 'viz-hill-input',
      longText: 'HELPTHEWORLDTODAY',
      truncRegex: /Showing the first 12 characters/i,
    },
    {
      name: 'One-Time Pad',
      Component: OtpVisualizer,
      inputId: 'viz-otp-input',
      longText: 'ABCDEFGHIJKLMNOPQRSTUV',
      truncRegex: /Showing the first 16 characters/i,
    },
    {
      name: 'DES',
      Component: DesVisualizer,
      inputId: 'viz-des-input',
      longText: 'Hello World Long Block',
      truncRegex: /Showing the first 8 bytes/i,
    },
    {
      name: 'AES',
      Component: AesVisualizer,
      inputId: 'viz-aes-input',
      longText: 'This plaintext is definitely longer than sixteen bytes!',
      truncRegex: /Showing the first 16 bytes/i,
    },
  ];

  for (const { name, Component, inputId, longText, truncRegex } of cases) {
    it(`${name} visualizer steps, plays/pauses, scrubs, resets on input change, handles empty & long input`, async () => {
      const user = userEvent.setup();
      withProviders(<Component />);

      // Initial step counter
      expect(screen.getByText(/^Step 1 of \d+$/i)).toBeTruthy();

      // Forward & Back
      await user.click(screen.getByRole('button', { name: 'Next' }));
      expect(screen.getByText(/^Step 2 of \d+$/i)).toBeTruthy();
      await user.click(screen.getByRole('button', { name: 'Back' }));
      expect(screen.getByText(/^Step 1 of \d+$/i)).toBeTruthy();

      // Play/Pause toggle
      await user.click(screen.getByRole('button', { name: 'Play' }));
      expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy();
      await user.click(screen.getByRole('button', { name: 'Pause' }));

      // Scrubber jump
      const slider = screen.getByRole('slider', { name: /step progress/i });
      const maxVal = Number(slider.getAttribute('max'));
      fireEvent.change(slider, { target: { value: String(maxVal) } });
      expect(screen.getByText(`Step ${maxVal + 1} of ${maxVal + 1}`)).toBeTruthy();

      // Input change resets to step 1 + long-input truncation note
      const input = document.getElementById(inputId);
      fireEvent.change(input, { target: { value: longText } });
      expect(screen.getByText(truncRegex)).toBeTruthy();
      if (name !== 'One-Time Pad') {
        expect(screen.getByText(/^Step 1 of \d+$/i)).toBeTruthy();
      }

      // Empty input state
      fireEvent.change(input, { target: { value: '' } });
      expect(screen.getByText(/Enter text above to start/i)).toBeTruthy();
    });
  }

  it('Diffie-Hellman visualizer steps, plays/pauses, scrubs, resets, and displays toy-numbers note', async () => {
    const user = userEvent.setup();
    withProviders(<DiffieHellmanVisualizer />);

    expect(screen.getByText(/Educational toy numbers only/i)).toBeTruthy();
    expect(screen.getByText('Step 1 of 7')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Step 2 of 7')).toBeTruthy();

    await user.click(screen.getByRole('button', { name: 'Play' }));
    expect(screen.getByRole('button', { name: 'Pause' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Pause' }));

    const slider = screen.getByRole('slider', { name: /step progress/i });
    fireEvent.change(slider, { target: { value: '6' } });
    expect(screen.getByText('Step 7 of 7')).toBeTruthy();

    // Change param resets to Step 1
    const aInput = document.getElementById('viz-dh-a');
    fireEvent.change(aInput, { target: { value: '7' } });
    await waitFor(() => {
      expect(screen.getByText('Step 1 of 7')).toBeTruthy();
    });
  });

  it('AES visualizer includes the exact honesty note and renders cleanly in Arabic RTL', async () => {
    withProviders(<AesVisualizer />);
    expect(
      screen.getByText(
        'This shows how ONE 16-byte block is processed by AES-128. The real encryption in the Try tab uses AES-GCM with a password-derived key.'
      )
    ).toBeTruthy();
    cleanup();

    await ensureLanguageLoaded('ar');
    await i18n.changeLanguage('ar');
    document.documentElement.dir = 'rtl';
    withProviders(<AesVisualizer />);
    expect(document.documentElement.dir).toBe('rtl');
    expect(screen.getAllByText(/AES-128/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/AES-GCM/)).toBeTruthy();
  });
});
