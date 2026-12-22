import { describe, it, expect } from 'vitest';
import caesar from '../crypto/caesar.js';
import monoalphabetic, {
  deriveAlphabetFromKeyword,
  generateRandomAlphabet,
} from '../crypto/monoalphabetic.js';
import vigenere from '../crypto/vigenere.js';
import playfair, { normalizePlayfairText } from '../crypto/playfair.js';
import railFence from '../crypto/railFence.js';
import rowColumn, { computeColumnOrder } from '../crypto/rowColumn.js';
import hill, { normalizeHillText } from '../crypto/hill.js';
import oneTimePad, { generateOtpKey } from '../crypto/oneTimePad.js';
import enigma, { parsePlugboard } from '../crypto/enigma/enigma.js';
import des, { desBlock } from '../crypto/des.js';
import aes, { aesBlockFipsCheck, generateStrongPassword } from '../crypto/aes.js';
import rsa, {
  generateLearnKeys,
  generateRealRsaKeyPair,
  rsaLearnEncryptNumber,
  rsaLearnDecryptNumber,
} from '../crypto/rsa.js';
import { calculateDiffieHellman } from '../crypto/diffieHellman.js';
import sha256, { avalancheCompare } from '../crypto/sha256.js';
import { KNOWN_ANSWER_VECTORS, runAllKnownAnswerTests } from '../crypto/testVectors.js';
import { bytesToHex, hexToBytes } from '../crypto/helpers/bytes.js';
import { isPrime, modPow, modInverse } from '../crypto/helpers/math.js';
import { randomInt } from '../crypto/helpers/random.js';

const UNICODE_SAMPLES = [
  'Hello, World!',
  'مرحبا بالعالم! كيف حالك؟',
  'Mix: Hello مرحبا 🔐🚀✨ 12345 !@#$%',
  'Line 1\nLine 2\n\tTabbed line 3',
  'A'.repeat(10000),
];

describe('Known-answer test vectors (FRONTEND_IMPLEMENTATION.md section 16.1)', () => {
  for (const vec of KNOWN_ANSWER_VECTORS) {
    it(`matches vector: ${vec.name}`, async () => {
      const actual = await vec.run();
      expect(actual).toBe(vec.expected);
    });
  }

  it('runAllKnownAnswerTests reports 15/15 passing', async () => {
    const results = await runAllKnownAnswerTests();
    expect(results).toHaveLength(15);
    expect(results.every((r) => r.passed)).toBe(true);
  });
});

describe('Caesar cipher', () => {
  it('preserves case and passes Arabic, emoji, punctuation, newlines unchanged', async () => {
    for (const sample of UNICODE_SAMPLES) {
      const enc = await caesar.encrypt(sample, { shift: 13 });
      expect(enc.ok).toBe(true);
      const dec = await caesar.decrypt(enc.output, { shift: 13 });
      expect(dec.ok).toBe(true);
      expect(dec.output).toBe(sample);
    }
  });

  it('rejects invalid shifts and empty input', async () => {
    expect((await caesar.encrypt('', { shift: 3 })).ok).toBe(false);
    expect((await caesar.encrypt('abc', { shift: 0 })).ok).toBe(false);
    expect((await caesar.encrypt('abc', { shift: 26 })).ok).toBe(false);
    expect((await caesar.encrypt('abc', { shift: -1 })).ok).toBe(false);
    expect((await caesar.encrypt('abc', { shift: 2.5 })).ok).toBe(false);
  });

  it('generates real visualizer steps', () => {
    const steps = caesar.steps('Az!', { shift: 3 }, false);
    expect(steps).toHaveLength(3);
    expect(steps[0].result).toBe('D');
    expect(steps[1].result).toBe('c');
    expect(steps[1].wrapped).toBe(true);
    expect(steps[2].isLetter).toBe(false);
    expect(steps[2].result).toBe('!');
  });
});

describe('Monoalphabetic Substitution cipher', () => {
  it('derives alphabet from keyword and matches all required known-answer tests', async () => {
    expect(deriveAlphabetFromKeyword('ZEBRAS')).toBe('ZEBRASCDFGHIJKLMNOPQTUVWXY');

    const enc1 = await monoalphabetic.encrypt('flee at once. we are discovered!', { keyword: 'ZEBRAS' });
    expect(enc1.ok).toBe(true);
    expect(enc1.output).toBe('siaa zq lkba. va zoa rfpbluaoar!');
    const dec1 = await monoalphabetic.decrypt(enc1.output, { keyword: 'ZEBRAS' });
    expect(dec1.ok).toBe(true);
    expect(dec1.output).toBe('flee at once. we are discovered!');

    const qwerty = 'QWERTYUIOPASDFGHJKLZXCVBNM';
    const enc2 = await monoalphabetic.encrypt('HELLO', { customAlphabet: qwerty });
    expect(enc2.ok).toBe(true);
    expect(enc2.output).toBe('ITSSG');
    expect((await monoalphabetic.decrypt('ITSSG', { customAlphabet: qwerty })).output).toBe('HELLO');

    const enc3 = await monoalphabetic.encrypt('Hello World', { customAlphabet: qwerty });
    expect(enc3.ok).toBe(true);
    expect(enc3.output).toBe('Itssg Vgksr');
    expect((await monoalphabetic.decrypt('Itssg Vgksr', { customAlphabet: qwerty })).output).toBe('Hello World');
  });

  it('preserves Unicode, Arabic, emoji, punctuation, and case on round-trip', async () => {
    for (const sample of UNICODE_SAMPLES) {
      const enc = await monoalphabetic.encrypt(sample, { keyword: 'ZEBRAS' });
      expect(enc.ok).toBe(true);
      const dec = await monoalphabetic.decrypt(enc.output, { keyword: 'ZEBRAS' });
      expect(dec.ok).toBe(true);
      expect(dec.output).toBe(sample);
    }
  });

  it('generates unbiased 26-letter random permutations and validates inputs', async () => {
    const rand = generateRandomAlphabet();
    expect(rand).toMatch(/^[A-Z]{26}$/);
    expect(new Set(rand.split('')).size).toBe(26);

    expect((await monoalphabetic.encrypt('', { keyword: 'ZEBRAS' })).ok).toBe(false);
    expect((await monoalphabetic.encrypt('HELLO', { keyword: '' })).ok).toBe(false);
    expect((await monoalphabetic.encrypt('HELLO', { keyword: 'KEY1' })).ok).toBe(false);
    expect((await monoalphabetic.encrypt('HELLO', { keyword: 'A'.repeat(27) })).ok).toBe(false);
    expect((await monoalphabetic.encrypt('HELLO', { customAlphabet: 'ABC' })).ok).toBe(false);
    expect((await monoalphabetic.encrypt('HELLO', { customAlphabet: 'AACDEFGHIJKLMNOPQRSTUVWXYZ' })).ok).toBe(false);
  });

  it('produces steps matching real encrypt and decrypt output', async () => {
    const enc = await monoalphabetic.encrypt('Hello, World!', { keyword: 'ZEBRAS' });
    const encSteps = monoalphabetic.steps('Hello, World!', { keyword: 'ZEBRAS' }, false);
    expect(encSteps[encSteps.length - 1].output).toBe(enc.output);

    const decSteps = monoalphabetic.steps(enc.output, { keyword: 'ZEBRAS' }, true);
    expect(decSteps[decSteps.length - 1].output).toBe('Hello, World!');
  });
});

describe('Vigenere cipher', () => {
  it('round-trips Unicode samples exactly', async () => {
    for (const sample of UNICODE_SAMPLES) {
      const enc = await vigenere.encrypt(sample, { key: 'ZeroDay' });
      expect(enc.ok).toBe(true);
      const dec = await vigenere.decrypt(enc.output, { key: 'ZeroDay' });
      expect(dec.ok).toBe(true);
      expect(dec.output).toBe(sample);
    }
  });

  it('validates key rules', async () => {
    expect((await vigenere.encrypt('HELLO', { key: '' })).ok).toBe(false);
    expect((await vigenere.encrypt('HELLO', { key: 'KEY1' })).ok).toBe(false);
    expect((await vigenere.encrypt('HELLO', { key: 'A'.repeat(33) })).ok).toBe(false);
  });

  it('produces tableau steps matching encryption', () => {
    const steps = vigenere.steps('ATTACK!', { key: 'LEMON' });
    expect(steps.map((s) => s.result).join('')).toBe('LXFOPV!');
  });
});

describe('Playfair cipher', () => {
  it('decrypt(encrypt(x)) equals normalizePlayfairText(x)', async () => {
    const samples = ['BALLOON', 'HELLO WORLD', 'JAZZ MUSIC', 'HIDE THE GOLD IN THE TREE STUMP'];
    for (const sample of samples) {
      const enc = await playfair.encrypt(sample, { key: 'MONARCHY' });
      expect(enc.ok).toBe(true);
      const dec = await playfair.decrypt(enc.output, { key: 'MONARCHY' });
      expect(dec.ok).toBe(true);
      expect(dec.output).toBe(normalizePlayfairText(sample));
    }
  });

  it('rejects invalid keys and odd-length ciphertext on decrypt', async () => {
    expect((await playfair.encrypt('HELLO', { key: '' })).ok).toBe(false);
    expect((await playfair.encrypt('HELLO', { key: '1234' })).ok).toBe(false);
    expect((await playfair.decrypt('ABC', { key: 'KEY' })).ok).toBe(false);
  });
});

describe('Rail Fence cipher', () => {
  it('round-trips Unicode, Arabic, emoji, and 10,000-char text exactly', async () => {
    for (const sample of UNICODE_SAMPLES) {
      const enc = await railFence.encrypt(sample, { rails: 4 });
      expect(enc.ok).toBe(true);
      const dec = await railFence.decrypt(enc.output, { rails: 4 });
      expect(dec.ok).toBe(true);
      expect(dec.output).toBe(sample);
    }
  });

  it('rejects invalid rails or rails greater than text length', async () => {
    expect((await railFence.encrypt('HI', { rails: 3 })).ok).toBe(false);
    expect((await railFence.encrypt('HELLO', { rails: 1 })).ok).toBe(false);
    expect((await railFence.encrypt('HELLO', { rails: 11 })).ok).toBe(false);
  });
});

describe('Row-Column Transposition cipher', () => {
  it('computes column order with left-to-right tie-breaking for repeated letters', () => {
    expect(computeColumnOrder('CADB').ranks).toEqual([3, 1, 4, 2]);
    expect(computeColumnOrder('BALL').ranks).toEqual([2, 1, 3, 4]);
    expect(computeColumnOrder('ZEBRAS').ranks).toEqual([6, 3, 2, 4, 1, 5]);
  });

  it('matches all required known-answer tests and round-trips exactly', async () => {
    const vectors = [
      { key: 'CADB', plain: 'ATTACKATDAWN', cipher: 'TKAATNACDTAW' },
      { key: 'ZEBRAS', plain: 'WEAREDISCOVEREDFLEEATONCE', cipher: 'EVLNACDTESEAROFODEECWIREE' },
      { key: 'ZEBRAS', plain: 'WE ARE DISCOVERED', cipher: 'RCD IREDEASEEOW V' },
      { key: 'KEY', plain: 'Hello World', cipher: 'eoodHlWll r' },
    ];
    for (const v of vectors) {
      const enc = await rowColumn.encrypt(v.plain, { key: v.key });
      expect(enc.ok).toBe(true);
      expect(enc.output).toBe(v.cipher);
      const dec = await rowColumn.decrypt(enc.output, { key: v.key });
      expect(dec.ok).toBe(true);
      expect(dec.output).toBe(v.plain);
    }
  });

  it('round-trips Unicode, Arabic, emoji, and 10,000-char text with repeated key letters', async () => {
    for (const sample of UNICODE_SAMPLES) {
      const enc = await rowColumn.encrypt(sample, { key: 'BALLOON' });
      expect(enc.ok).toBe(true);
      const dec = await rowColumn.decrypt(enc.output, { key: 'BALLOON' });
      expect(dec.ok).toBe(true);
      expect(dec.output).toBe(sample);
    }
  });

  it('rejects empty text, one-letter text, key longer than text, and invalid keys', async () => {
    expect((await rowColumn.encrypt('', { key: 'CADB' })).ok).toBe(false);
    expect((await rowColumn.encrypt('A', { key: 'AB' })).ok).toBe(false);
    expect((await rowColumn.encrypt('HI', { key: 'CADB' })).ok).toBe(false);
    expect((await rowColumn.encrypt('HELLO', { key: 'A' })).ok).toBe(false);
    expect((await rowColumn.encrypt('HELLO', { key: 'KEY1' })).ok).toBe(false);
    expect((await rowColumn.encrypt('A'.repeat(30), { key: 'A'.repeat(21) })).ok).toBe(false);
  });

  it('produces steps matching real encrypt and decrypt output', async () => {
    const enc = await rowColumn.encrypt('WE ARE DISCOVERED', { key: 'ZEBRAS' });
    const encSteps = rowColumn.steps('WE ARE DISCOVERED', { key: 'ZEBRAS' }, false);
    expect(encSteps[encSteps.length - 1].output).toBe(enc.output);

    const decSteps = rowColumn.steps(enc.output, { key: 'ZEBRAS' }, true);
    expect(decSteps[decSteps.length - 1].output).toBe('WE ARE DISCOVERED');
  });
});

describe('Hill cipher', () => {
  it('supports 2x2 and 3x3 round trips returning normalized text', async () => {
    const enc2 = await hill.encrypt('Hello World', {
      size: '2',
      matrix: [
        [3, 3],
        [2, 5],
      ],
    });
    expect(enc2.ok).toBe(true);
    const dec2 = await hill.decrypt(enc2.output, {
      size: '2',
      matrix: [
        [3, 3],
        [2, 5],
      ],
    });
    expect(dec2.ok).toBe(true);
    expect(dec2.output).toBe(normalizeHillText('Hello World', 2));

    const m3 = [
      [6, 24, 1],
      [13, 16, 10],
      [20, 17, 15],
    ];
    const enc3 = await hill.encrypt('ACT!', { size: '3', matrix: m3 });
    expect(enc3.ok).toBe(true);
    expect(enc3.output).toBe('POH');
    const dec3 = await hill.decrypt(enc3.output, { size: '3', matrix: m3 });
    expect(dec3.ok).toBe(true);
    expect(dec3.output).toBe('ACT');
  });

  it('rejects non-invertible matrices mod 26', async () => {
    const res = await hill.encrypt('HELP', {
      size: '2',
      matrix: [
        [2, 4],
        [6, 8],
      ],
    });
    expect(res.ok).toBe(false);
    expect(res.errorKey).toBe('errors.hill.matrix');
  });
});

describe('One-Time Pad', () => {
  it('generates a random key on encrypt and round-trips cleanly', async () => {
    const enc = await oneTimePad.encrypt('Secret Message!', {});
    expect(enc.ok).toBe(true);
    expect(enc.meta.generated).toBe(true);
    expect(enc.meta.key).toHaveLength('SECRETMESSAGE'.length);
    const dec = await oneTimePad.decrypt(enc.output, { key: enc.meta.key });
    expect(dec.ok).toBe(true);
    expect(dec.output).toBe('SECRETMESSAGE');
  });

  it('validates key length mismatch', async () => {
    expect((await oneTimePad.encrypt('HELLO', { key: 'ABC' })).ok).toBe(false);
    expect((await oneTimePad.decrypt('EQNVZ', { key: 'ABC' })).ok).toBe(false);
    expect(generateOtpKey(12)).toMatch(/^[A-Z]{12}$/);
  });
});

describe('Enigma I machine', () => {
  it('is reciprocal and never maps a letter to itself', async () => {
    const text = 'THEQUICKBROWNFOXJUMPSOVERTHELAZYDOG';
    const settings = { rotors: ['II', 'I', 'III'], positions: 'KDO', plugboard: 'AB CD EF GH' };
    const enc = await enigma.encrypt(text, settings);
    expect(enc.ok).toBe(true);
    for (let i = 0; i < text.length; i += 1) {
      expect(enc.output[i]).not.toBe(text[i]);
    }
    const dec = await enigma.decrypt(enc.output, settings);
    expect(dec.ok).toBe(true);
    expect(dec.output).toBe(text);
  });

  it('implements the middle-rotor double-step anomaly (ADU -> ADV -> AEW -> BFX)', async () => {
    // Rotors I(Q), II(E), III(V): start at ADV (right at notch V)
    const res = await enigma.encrypt('AAA', {
      rotors: ['I', 'II', 'III'],
      positions: 'ADV',
      plugboard: '',
    });
    expect(res.ok).toBe(true);
    expect(res.meta.steps.map((s) => s.positions.join(''))).toEqual(['AEW', 'BFX', 'BFY']);
  });

  it('validates plugboard rules (duplicates, self-pairs, >10 pairs)', () => {
    expect(parsePlugboard('AA').errorKey).toBe('errors.enigma.plugboard');
    expect(parsePlugboard('AB BC').errorKey).toBe('errors.enigma.plugboard');
    expect(parsePlugboard('AB CD EF GH IJ KL MN OP QR ST UV').errorKey).toBe('errors.enigma.plugboard');
    expect(parsePlugboard('AB CD').pairs).toEqual(['AB', 'CD']);
  });
});

describe('DES (educational from scratch)', () => {
  it('matches inverse block decryption', () => {
    const key = hexToBytes('133457799BBCDFF1');
    const pt = hexToBytes('0123456789ABCDEF');
    const ct = desBlock(key, pt, false);
    expect(bytesToHex(ct).toUpperCase()).toBe('85E813540F0AB405');
    expect(bytesToHex(desBlock(key, ct, true)).toUpperCase()).toBe('0123456789ABCDEF');
  });

  it('round-trips CBC+PKCS#7 with Unicode, Arabic, emoji, and detects wrong key', async () => {
    const samples = ['Hello DES!', 'مرحبا 🔐', 'Line1\nLine2'];
    for (const s of samples) {
      const enc = await des.encrypt(s, { key: 'ZERODAY!' });
      expect(enc.ok).toBe(true);
      const dec = await des.decrypt(enc.output, { key: 'ZERODAY!' });
      expect(dec.ok).toBe(true);
      expect(dec.output).toBe(s);
    }
    const enc = await des.encrypt('Secret data', { key: '133457799BBCDFF1' });
    const bad = await des.decrypt(enc.output, { key: 'WRONGKEY' });
    expect(bad.ok).toBe(false);
    expect((await des.encrypt('abc', { key: 'short' })).ok).toBe(false);
  });
});

describe('AES (Web Crypto API)', () => {
  it('matches FIPS-197 single-block vector via CBC zero IV', async () => {
    const ct = await aesBlockFipsCheck(
      hexToBytes('000102030405060708090a0b0c0d0e0f'),
      hexToBytes('00112233445566778899aabbccddeeff')
    );
    expect(bytesToHex(ct)).toBe('69c4e0d86a7b0430d8cdb78070b4c55a');
  });

  it('round-trips GCM with random salt/IV uniqueness, wrong password & tamper detection', async () => {
    const message = 'Confidential: مرحبا 🔐\nLine 2';
    const enc1 = await aes.encrypt(message, { password: 'strong-password-1', keyBits: '256', aesMode: 'GCM' });
    const enc2 = await aes.encrypt(message, { password: 'strong-password-1', keyBits: '256', aesMode: 'GCM' });
    expect(enc1.ok).toBe(true);
    expect(enc2.ok).toBe(true);
    expect(enc1.output).not.toBe(enc2.output);

    const dec = await aes.decrypt(enc1.output, { password: 'strong-password-1', keyBits: '256', aesMode: 'GCM' });
    expect(dec.ok).toBe(true);
    expect(dec.output).toBe(message);

    const wrongPw = await aes.decrypt(enc1.output, { password: 'wrong-password', keyBits: '256', aesMode: 'GCM' });
    expect(wrongPw.ok).toBe(false);
    expect(wrongPw.errorKey).toBe('errors.aes.decryptFailed');

    // Flip last byte before Base64 encoding to simulate tampering
    const bytes = Buffer.from(enc1.output, 'base64');
    bytes[bytes.length - 1] ^= 0xff;
    const tampered = await aes.decrypt(bytes.toString('base64'), {
      password: 'strong-password-1',
      keyBits: '256',
      aesMode: 'GCM',
    });
    expect(tampered.ok).toBe(false);
    expect(tampered.errorKey).toBe('errors.aes.decryptFailed');
  }, 30000);

  it('generates strong passwords of requested length', () => {
    const pw = generateStrongPassword(24);
    expect(pw).toHaveLength(24);
  });
});

describe('RSA (learn and real modes)', () => {
  it('learn mode rejects non-primes, equal primes, and small n', async () => {
    expect(generateLearnKeys(4, 7, 5).ok).toBe(false);
    expect(generateLearnKeys(11, 11, 7).ok).toBe(false);
    expect(generateLearnKeys(61, 53, 17).meta.d).toBe('2753');
    expect(rsaLearnDecryptNumber(rsaLearnEncryptNumber(65, 17, 3233), 2753, 3233)).toBe(65n);
    expect((await rsa.encrypt('A', { rsaMode: 'learn', p: 3, q: 11, e: 7 })).errorKey).toBe('errors.rsa.nTooSmall');
  });

  it('learn mode round-trips text', async () => {
    const enc = await rsa.encrypt('Zero Day!', { rsaMode: 'learn', p: 61, q: 53, e: 17 });
    expect(enc.ok).toBe(true);
    const dec = await rsa.decrypt(enc.output, { rsaMode: 'learn', p: 61, q: 53, e: 17 });
    expect(dec.ok).toBe(true);
    expect(dec.output).toBe('Zero Day!');
  });

  it('real RSA-OAEP 2048-bit round-trips, enforces 190-byte limit, and rejects wrong key', async () => {
    const pairA = await generateRealRsaKeyPair();
    const pairB = await generateRealRsaKeyPair();
    expect(pairA.ok).toBe(true);

    const tooLong = 'x'.repeat(191);
    const errRes = await rsa.encrypt(tooLong, { rsaMode: 'real', publicKeyObj: pairA.meta.keyPair.publicKey });
    expect(errRes.ok).toBe(false);
    expect(errRes.errorKey).toBe('errors.rsa.tooLong');

    const msg = 'Hello RSA-OAEP 🔐';
    const enc = await rsa.encrypt(msg, { rsaMode: 'real', publicKeyObj: pairA.meta.keyPair.publicKey });
    expect(enc.ok).toBe(true);

    const dec = await rsa.decrypt(enc.output, { rsaMode: 'real', privateKeyObj: pairA.meta.keyPair.privateKey });
    expect(dec.ok).toBe(true);
    expect(dec.output).toBe(msg);

    const wrongKey = await rsa.decrypt(enc.output, { rsaMode: 'real', privateKeyObj: pairB.meta.keyPair.privateKey });
    expect(wrongKey.ok).toBe(false);
    expect(wrongKey.errorKey).toBe('errors.rsa.decryptFailed');
  }, 30000);
});

describe('Diffie-Hellman', () => {
  it('computes matching shared secrets and rejects invalid parameters', () => {
    const res = calculateDiffieHellman({ p: 23, g: 5, a: 6, b: 15 });
    expect(res.ok).toBe(true);
    expect(res.meta.match).toBe(true);
    expect(res.meta.sharedAlice).toBe('2');
    expect(calculateDiffieHellman({ p: 24, g: 5, a: 6, b: 15 }).ok).toBe(false);
    expect(calculateDiffieHellman({ p: 23, g: 1, a: 6, b: 15 }).ok).toBe(false);
  });
});

describe('SHA-256 and helpers', () => {
  it('computes avalanche bit differences', async () => {
    const h1 = await sha256.encrypt('hello');
    const h2 = await sha256.encrypt('hellp');
    const av = avalancheCompare(h1.output, h2.output);
    expect(av.totalBits).toBe(256);
    expect(av.diffBits).toBeGreaterThan(80);
  });

  it('math and random helpers behave properly', () => {
    expect(isPrime(61n)).toBe(true);
    expect(isPrime(60n)).toBe(false);
    expect(modPow(5n, 6n, 23n)).toBe(8n);
    expect(modInverse(17n, 3120n)).toBe(2753n);
    const val = randomInt(26);
    expect(val).toBeGreaterThanOrEqual(0);
    expect(val).toBeLessThan(26);
  });
});
