import { cipher as caesarCipher } from './caesar.js';
import { bigIntSqrt, gcd, isPrime, modInverse, parseBigIntStrict } from './helpers/math.js';
import { isAsciiLetter, letterToIndex } from './helpers/text.js';

/**
 * Typical English letter frequencies (percent), per FRONTEND_IMPLEMENTATION.md §9.10.
 */
export const ENGLISH_FREQ = {
  A: 8.2, B: 1.5, C: 2.8, D: 4.3, E: 12.7, F: 2.2, G: 2.0, H: 6.1, I: 7.0,
  J: 0.15, K: 0.8, L: 4.0, M: 2.4, N: 6.7, O: 7.5, P: 1.9, Q: 0.1, R: 6.0,
  S: 6.3, T: 9.1, U: 2.8, V: 1.0, W: 2.4, X: 0.15, Y: 2.0, Z: 0.07,
};

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const COMMON_WORDS = [
  'THE', 'BE', 'TO', 'OF', 'AND', 'IN', 'THAT', 'HAVE', 'IT', 'FOR',
  'NOT', 'ON', 'WITH', 'AS', 'YOU', 'AT', 'THIS', 'BUT', 'HIS', 'FROM',
  'HELLO', 'MEET', 'SECRET', 'MESSAGE', 'LIBRARY', 'KEY', 'ATTACK', 'WORLD',
];

export const MAX_FACTOR_N = 1000000000000n; // 10^12

function computeCounts(text) {
  const counts = new Array(26).fill(0);
  let total = 0;
  for (const ch of String(text ?? '')) {
    if (isAsciiLetter(ch)) {
      counts[letterToIndex(ch)] += 1;
      total += 1;
    }
  }
  return { counts, total };
}

function chiSquareScore(counts, total) {
  if (total === 0) return Number.POSITIVE_INFINITY;
  let score = 0;
  for (let i = 0; i < 26; i += 1) {
    const letter = ALPHABET[i];
    const expected = (ENGLISH_FREQ[letter] / 100) * total;
    const diff = counts[i] - expected;
    score += (diff * diff) / expected;
  }
  return score;
}

function countCommonWords(text) {
  const upper = String(text ?? '').toUpperCase();
  const words = upper.match(/[A-Z]+/g) || [];
  let hits = 0;
  for (const w of words) {
    if (COMMON_WORDS.includes(w)) hits += 1;
  }
  return hits;
}

/**
 * Brute-force all 25 Caesar shifts using the real Caesar decrypt function.
 * Lower chi-square (boosted slightly by common English word hits) ranks higher.
 * @param {string} ciphertext
 * @returns {Promise<{ ok: true, candidates: Array<{ shift: number, text: string, chiSquare: number, wordHits: number, isBest: boolean }> } | { ok: false, errorKey: string }>}
 */
export async function caesarBruteForce(ciphertext) {
  const raw = String(ciphertext ?? '');
  if (!raw.trim()) {
    return { ok: false, errorKey: 'errors.text.empty' };
  }

  const candidates = [];
  for (let shift = 1; shift <= 25; shift += 1) {
    const res = await caesarCipher.decrypt(raw, { shift });
    if (!res.ok) continue;
    const { counts, total } = computeCounts(res.output);
    const chi = chiSquareScore(counts, total);
    const wordHits = countCommonWords(res.output);
    // Combine chi-square distance with a bonus for recognized common English words
    const rankScore = Number.isFinite(chi) ? chi - wordHits * 15 : Number.POSITIVE_INFINITY;
    candidates.push({
      shift,
      text: res.output,
      chiSquare: Number.isFinite(chi) ? Number(chi.toFixed(1)) : 0,
      wordHits,
      rankScore,
      isBest: false,
    });
  }

  if (candidates.length === 0) {
    return { ok: false, errorKey: 'errors.text.empty' };
  }

  let bestIdx = 0;
  for (let i = 1; i < candidates.length; i += 1) {
    if (candidates[i].rankScore < candidates[bestIdx].rankScore) {
      bestIdx = i;
    }
  }
  candidates[bestIdx].isBest = true;

  return {
    ok: true,
    bestShift: candidates[bestIdx].shift,
    candidates: candidates.map(({ rankScore: _rank, ...rest }) => rest),
  };
}

/**
 * Factor a small RSA modulus n (< 10^12) via BigInt trial division.
 * Optionally computes phi(n) and private exponent d when e is supplied.
 * @param {string|number|bigint} nInput
 * @param {string|number|bigint} [eInput='']
 */
export function factorRsaSmall(nInput, eInput = '') {
  const n = parseBigIntStrict(nInput);
  if (n === null || n < 4n) {
    return { ok: false, errorKey: 'errors.attackLab.rsaInvalidN' };
  }
  if (n >= MAX_FACTOR_N) {
    return { ok: false, errorKey: 'errors.attackLab.rsaTooLarge' };
  }

  const startedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let p = null;
  let q = null;

  if (n % 2n === 0n) {
    p = 2n;
    q = n / 2n;
  } else {
    const limit = bigIntSqrt(n);
    for (let d = 3n; d <= limit; d += 2n) {
      if (n % d === 0n) {
        p = d;
        q = n / d;
        break;
      }
    }
  }

  const elapsedMs = Number(
    ((typeof performance !== 'undefined' ? performance.now() : Date.now()) - startedAt).toFixed(2)
  );

  if (p === null || q === null) {
    return { ok: false, errorKey: 'errors.attackLab.rsaIsPrime' };
  }

  const isSemiprime = isPrime(p) && isPrime(q);
  const phi = (p - 1n) * (q - 1n);

  let e = null;
  let d = null;
  let eWarning = null;
  const trimmedE = String(eInput ?? '').trim();
  if (trimmedE) {
    const parsedE = parseBigIntStrict(trimmedE);
    if (parsedE === null || parsedE <= 1n || parsedE >= phi || gcd(parsedE, phi) !== 1n) {
      eWarning = 'errors.rsa.exponent';
    } else {
      e = parsedE;
      d = modInverse(e, phi);
    }
  }

  return {
    ok: true,
    n: n.toString(),
    p: p.toString(),
    q: q.toString(),
    phi: phi.toString(),
    e: e !== null ? e.toString() : null,
    d: d !== null ? d.toString() : null,
    isSemiprime,
    eWarning,
    elapsedMs,
  };
}
