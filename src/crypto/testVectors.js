import caesar from './caesar.js';
import monoalphabetic from './monoalphabetic.js';
import vigenere from './vigenere.js';
import playfair from './playfair.js';
import railFence from './railFence.js';
import rowColumn from './rowColumn.js';
import hill from './hill.js';
import oneTimePad from './oneTimePad.js';
import enigma from './enigma/enigma.js';
import { desBlock } from './des.js';
import { aesBlockFipsCheck } from './aes.js';
import { generateLearnKeys, rsaLearnEncryptNumber, rsaLearnDecryptNumber } from './rsa.js';
import { calculateDiffieHellman } from './diffieHellman.js';
import sha256 from './sha256.js';
import { bytesToHex, hexToBytes } from './helpers/bytes.js';

/**
 * Shared known-answer test vectors from FRONTEND_IMPLEMENTATION.md section 16.1.
 * Used identically by both Vitest tests and the Self-Test page.
 */
export const KNOWN_ANSWER_VECTORS = Object.freeze([
  {
    id: 'caesar',
    algorithmId: 'caesar',
    name: 'Caesar',
    inputSummary: '"HELLO", shift = 3',
    expected: 'KHOOR',
    async run() {
      const res = await caesar.encrypt('HELLO', { shift: 3 });
      return res.ok ? res.output : `ERROR:${res.errorKey}`;
    },
  },
  {
    id: 'monoalphabetic',
    algorithmId: 'monoalphabetic',
    name: 'Monoalphabetic',
    inputSummary: '"flee at once. we are discovered!", keyword = "ZEBRAS"',
    expected: 'siaa zq lkba. va zoa rfpbluaoar!',
    async run() {
      const res = await monoalphabetic.encrypt('flee at once. we are discovered!', { keyword: 'ZEBRAS' });
      return res.ok ? res.output : `ERROR:${res.errorKey}`;
    },
  },
  {
    id: 'vigenere',
    algorithmId: 'vigenere',
    name: 'Vigenere',
    inputSummary: '"ATTACKATDAWN", key = "LEMON"',
    expected: 'LXFOPVEFRNHR',
    async run() {
      const res = await vigenere.encrypt('ATTACKATDAWN', { key: 'LEMON' });
      return res.ok ? res.output : `ERROR:${res.errorKey}`;
    },
  },
  {
    id: 'playfair',
    algorithmId: 'playfair',
    name: 'Playfair',
    inputSummary: '"HIDE THE GOLD IN THE TREE STUMP", key = "PLAYFAIR EXAMPLE"',
    expected: 'BMODZBXDNABEKUDMUIXMMOUVIF',
    async run() {
      const res = await playfair.encrypt('HIDE THE GOLD IN THE TREE STUMP', { key: 'PLAYFAIR EXAMPLE' });
      return res.ok ? res.output : `ERROR:${res.errorKey}`;
    },
  },
  {
    id: 'rail-fence',
    algorithmId: 'rail-fence',
    name: 'Rail Fence',
    inputSummary: '"WEAREDISCOVEREDFLEEATONCE", rails = 3',
    expected: 'WECRLTEERDSOEEFEAOCAIVDEN',
    async run() {
      const res = await railFence.encrypt('WEAREDISCOVEREDFLEEATONCE', { rails: 3 });
      return res.ok ? res.output : `ERROR:${res.errorKey}`;
    },
  },
  {
    id: 'row-column',
    algorithmId: 'row-column',
    name: 'Row-Column Transposition',
    inputSummary: '"ATTACKATDAWN", key = "CADB"',
    expected: 'TKAATNACDTAW',
    async run() {
      const res = await rowColumn.encrypt('ATTACKATDAWN', { key: 'CADB' });
      return res.ok ? res.output : `ERROR:${res.errorKey}`;
    },
  },
  {
    id: 'hill',
    algorithmId: 'hill',
    name: 'Hill',
    inputSummary: '"HELP", 2x2 [[3,3],[2,5]]',
    expected: 'HIAT',
    async run() {
      const res = await hill.encrypt('HELP', {
        size: '2',
        matrix: [
          [3, 3],
          [2, 5],
        ],
      });
      return res.ok ? res.output : `ERROR:${res.errorKey}`;
    },
  },
  {
    id: 'one-time-pad',
    algorithmId: 'one-time-pad',
    name: 'One-Time Pad',
    inputSummary: '"HELLO", key = "XMCKL"',
    expected: 'EQNVZ',
    async run() {
      const res = await oneTimePad.encrypt('HELLO', { key: 'XMCKL' });
      return res.ok ? res.output : `ERROR:${res.errorKey}`;
    },
  },
  {
    id: 'enigma',
    algorithmId: 'enigma',
    name: 'Enigma',
    inputSummary: '"AAAAA", rotors I-II-III, Reflector B, pos AAA',
    expected: 'BDZGO',
    async run() {
      const res = await enigma.encrypt('AAAAA', {
        rotors: ['I', 'II', 'III'],
        positions: 'AAA',
        plugboard: '',
      });
      return res.ok ? res.output : `ERROR:${res.errorKey}`;
    },
  },
  {
    id: 'des',
    algorithmId: 'des',
    name: 'DES (single block)',
    inputSummary: 'key 133457799BBCDFF1, block 0123456789ABCDEF',
    expected: '85E813540F0AB405',
    async run() {
      const ct = desBlock(hexToBytes('133457799BBCDFF1'), hexToBytes('0123456789ABCDEF'), false);
      return bytesToHex(ct).toUpperCase();
    },
  },
  {
    id: 'aes-128',
    algorithmId: 'aes',
    name: 'AES-128 (FIPS-197 block)',
    inputSummary: 'key 0001..0f, block 0011..ff (CBC zero-IV first block)',
    expected: '69c4e0d86a7b0430d8cdb78070b4c55a',
    async run() {
      const ct = await aesBlockFipsCheck(
        hexToBytes('000102030405060708090a0b0c0d0e0f'),
        hexToBytes('00112233445566778899aabbccddeeff')
      );
      return bytesToHex(ct);
    },
  },
  {
    id: 'rsa-learn',
    algorithmId: 'rsa',
    name: 'RSA (learn mode)',
    inputSummary: 'p=61, q=53, e=17, m=65',
    expected: 'n=3233, d=2753, c=2790, m=65',
    async run() {
      const keys = generateLearnKeys(61, 53, 17);
      if (!keys.ok) return `ERROR:${keys.errorKey}`;
      const c = rsaLearnEncryptNumber(65, keys.meta.e, keys.meta.n);
      const m = rsaLearnDecryptNumber(c, keys.meta.d, keys.meta.n);
      return `n=${keys.meta.n}, d=${keys.meta.d}, c=${c}, m=${m}`;
    },
  },
  {
    id: 'diffie-hellman',
    algorithmId: 'diffie-hellman',
    name: 'Diffie-Hellman',
    inputSummary: 'p=23, g=5, a=6, b=15',
    expected: 'A=8, B=19, shared=2',
    async run() {
      const res = calculateDiffieHellman({ p: 23, g: 5, a: 6, b: 15 });
      if (!res.ok) return `ERROR:${res.errorKey}`;
      return `A=${res.meta.A}, B=${res.meta.B}, shared=${res.meta.sharedAlice}`;
    },
  },
  {
    id: 'sha256-abc',
    algorithmId: 'sha256',
    name: 'SHA-256 ("abc")',
    inputSummary: '"abc"',
    expected: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    async run() {
      const res = await sha256.encrypt('abc');
      return res.ok ? res.output : `ERROR:${res.errorKey}`;
    },
  },
  {
    id: 'sha256-empty',
    algorithmId: 'sha256',
    name: 'SHA-256 ("")',
    inputSummary: '"" (empty string)',
    expected: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    async run() {
      const res = await sha256.encrypt('');
      return res.ok ? res.output : `ERROR:${res.errorKey}`;
    },
  },
]);

/**
 * Run all known-answer tests and return structured pass/fail results.
 */
export async function runAllKnownAnswerTests() {
  const results = [];
  for (const vec of KNOWN_ANSWER_VECTORS) {
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
    try {
      const actual = await vec.run();
      const durationMs = Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - start) * 100) / 100;
      results.push({
        id: vec.id,
        algorithmId: vec.algorithmId,
        name: vec.name,
        inputSummary: vec.inputSummary,
        expected: vec.expected,
        actual,
        passed: actual === vec.expected,
        durationMs,
      });
    } catch {
      results.push({
        id: vec.id,
        algorithmId: vec.algorithmId,
        name: vec.name,
        inputSummary: vec.inputSummary,
        expected: vec.expected,
        actual: 'EXCEPTION',
        passed: false,
        durationMs: 0,
      });
    }
  }
  return results;
}
