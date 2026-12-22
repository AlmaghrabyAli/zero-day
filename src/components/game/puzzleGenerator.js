import { cipher as caesarCipher } from '../../crypto/caesar.js';
import { cipher as railFenceCipher } from '../../crypto/railFence.js';
import { cipher as vigenereCipher } from '../../crypto/vigenere.js';
import { cipher as playfairCipher, normalizePlayfairText } from '../../crypto/playfair.js';
import { cipher as hillCipher, normalizeHillText } from '../../crypto/hill.js';
import { generateLearnKeys, rsaLearnEncryptNumber, rsaLearnDecryptNumber } from '../../crypto/rsa.js';
import { normalizeLetters } from '../../crypto/helpers/text.js';

const CAESAR_POOL = [
  'MEET AT THE OLD LIBRARY',
  'AGENT ZERO IS READY NOW',
  'CHECK THE NORTH BRIDGE',
  'CODE BLUE AT MIDNIGHT',
  'OPEN THE STEEL CABINET',
  'FOLLOW THE BLUE SIGNAL',
  'DROP THE FILE BY TOWER',
  'GUARD WATCHES EAST GATE',
  'MOVE TO SAFE HOUSE TWO',
  'LOOK BEHIND THE MIRROR',
  'SAVE THE SECRET REPORT',
  'SEND BACKUP TO HARBOR',
];

const RAIL_POOL = [
  'THE VAULT OPENS TONIGHT',
  'MEET ME NEAR GATE FOUR',
  'DO NOT TRUST THE PROXY',
  'ZERO DAY IS ACTIVATED',
  'CHANGE YOUR SECRET KEY',
  'WATCH THE ROOFTOP CAM',
  'LOCKDOWN STARTS AT TEN',
  'COPY THE BACKUP DRIVE',
  'SIGNAL LOST IN SECTOR',
  'ENTER VIA BASEMENT NOW',
];

const VIGENERE_POOL = [
  'THE KEY IS UNDER CLOCK',
  'MEET AT STATION ALPHA',
  'DECODE THE RADIO WAVE',
  'EVE WATCHES THIS LINE',
  'HIDE THE DATA PACKET',
  'VERIFY THE HASH FIRST',
  'NEVER REUSE OTP KEYS',
  'RESET THE CIPHER LOCK',
  'TRACE THE HIDDEN NODE',
  'SECURE THE MAIN VAULT',
];

const VIGENERE_KEYS = {
  1: ['SPY', 'KEY', 'CAT', 'RED', 'SUN', 'ICE', 'BAT', 'MAP'],
  2: ['CODE', 'LOCK', 'ZERO', 'NODE', 'SAFE', 'WAVE', 'MASK', 'BITS'],
  3: ['AGENT', 'CYBER', 'PULSE', 'TRACE', 'GUARD', 'BLOCK', 'LOGIC', 'SHIFT'],
};

const PLAYFAIR_POOL = [
  'MEETATDAWN',
  'SECRETGATE',
  'ZERODAYWIN',
  'STOPTHEEVE',
  'OPENBRIDGE',
  'HIDETHISKY',
  'SAFEHOUSEX',
  'LOCKVAULTS',
  'CODERUNNER',
  'NORTHTOWER',
];

const PLAYFAIR_KEYS = {
  1: ['KEY', 'LOCK', 'SAFE', 'ZERO', 'CODE', 'MASK'],
  2: ['AGENT', 'CIPHER', 'SHIELD', 'MATRIX', 'SIGNAL'],
  3: ['NETWORK', 'CRYPTO', 'DECRYPT', 'BREACH', 'SECURE'],
};

const HILL_POOL = [
  'HELP',
  'CODE',
  'SAFE',
  'ZERO',
  'LOCK',
  'KEYS',
  'NODE',
  'BYTE',
  'GATE',
  'DATA',
  'MASK',
  'VAULTX',
  'SECRET',
  'CIPHER',
];

// All verified invertible mod 26 (gcd(det, 26) === 1)
const HILL_MATRICES = [
  { matrix: [[3, 3], [2, 5]], text: '3,3,2,5' },       // det = 9
  { matrix: [[5, 8], [17, 3]], text: '5,8,17,3' },     // det = 9
  { matrix: [[9, 4], [5, 7]], text: '9,4,5,7' },       // det = 17
  { matrix: [[7, 8], [11, 11]], text: '7,8,11,11' },   // det = 15
  { matrix: [[1, 2], [3, 5]], text: '1,2,3,5' },       // det = 25
  { matrix: [[3, 2], [5, 7]], text: '3,2,5,7' },       // det = 11
  { matrix: [[11, 8], [3, 7]], text: '11,8,3,7' },     // det = 1
  { matrix: [[5, 17], [8, 3]], text: '5,17,8,3' },     // det = 9
];

const RSA_WORDS = [
  'SAFE',
  'ZERO',
  'OPEN',
  'CODE',
  'GATE',
  'PASS',
  'LOCK',
  'KEYS',
  'NODE',
  'DATA',
  'HERO',
  'BLUE',
];

const RSA_PRIME_PAIRS = [
  { p: 11, q: 13, e: 7 },   // n = 143, phi = 120
  { p: 11, q: 17, e: 3 },   // n = 187, phi = 160
  { p: 13, q: 17, e: 5 },   // n = 221, phi = 192
  { p: 17, q: 19, e: 5 },   // n = 323, phi = 288
  { p: 13, q: 23, e: 7 },   // n = 299, phi = 264
  { p: 11, q: 23, e: 3 },   // n = 253, phi = 220
  { p: 19, q: 23, e: 7 },   // n = 437, phi = 396
  { p: 23, q: 29, e: 3 },   // n = 667, phi = 616
];

function pickRandom(list, excludeValues = []) {
  const candidates = list.filter((item) => !excludeValues.includes(item));
  const pool = candidates.length > 0 ? candidates : list;
  return pool[Math.floor(Math.random() * pool.length)];
}

function randomInt(min, max, excludeValues = []) {
  const all = [];
  for (let i = min; i <= max; i += 1) {
    if (!excludeValues.includes(i)) all.push(i);
  }
  const pool = all.length > 0 ? all : [min];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function normalizeAnswer(str) {
  return String(str ?? '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function computeMissionStars(hintsUsed, wrongAttempts) {
  let stars = 3;
  if (hintsUsed > 0) stars -= 1;
  if (wrongAttempts >= 3) stars -= 1;
  return Math.max(1, stars);
}

export function computeRoundPoints({
  basePoints = 100,
  timeLeft = 0,
  timerEnabled = true,
  streak = 1,
  hintsUsed = 0,
  wrongAttempts = 0,
}) {
  const speedBonus = timerEnabled ? Math.max(0, Math.round(timeLeft * 1.5)) : 0;
  const streakBonus = streak >= 2 ? (streak - 1) * 35 : 0;
  const penalty = hintsUsed * 25 + wrongAttempts * 15;
  const total = Math.max(40, basePoints + speedBonus + streakBonus - penalty);
  return { basePoints, speedBonus, streakBonus, penalty, total };
}

export function computeRankKey(bestScore = 0, totalStars = 0) {
  if (totalStars >= 16 || bestScore >= 2400) return 'legend';
  if (totalStars >= 12 || bestScore >= 1600) return 'hunter';
  if (totalStars >= 8 || bestScore >= 950) return 'analyst';
  if (totalStars >= 3 || bestScore >= 350) return 'agent';
  return 'rookie';
}

export function formatMatrixString(matrix) {
  if (!Array.isArray(matrix) || matrix.length !== 2) return '';
  return `${matrix[0][0]},${matrix[0][1]},${matrix[1][0]},${matrix[1][1]}`;
}

export function parseHillMatrixInput(raw) {
  const parts = String(raw ?? '')
    .replace(/[[\]()]/g, ' ')
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map((x) => Number(x));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n))) return null;
  return [
    [parts[0], parts[1]],
    [parts[2], parts[3]],
  ];
}

/**
 * Generates a fresh randomized round for any of the 6 game ciphers
 * using the real Zero Day cryptographic implementations.
 */
export async function generateGameRound(cipherId, roundNumber = 1, usedPlaintexts = []) {
  const clampedRound = Math.max(1, Math.min(3, roundNumber));

  if (cipherId === 'caesar') {
    const plaintext = pickRandom(CAESAR_POOL, usedPlaintexts);
    const shift = clampedRound === 1 ? randomInt(2, 9) : randomInt(3, 23);
    const res = await caesarCipher.encrypt(plaintext, { shift });
    return {
      cipherId,
      roundNumber: clampedRound,
      plaintext,
      expectedAnswer: plaintext,
      ciphertext: res.ok ? res.output : plaintext,
      params: { shift },
      hintVars: { shift },
      clue: { en: 'Shift between 1 and 25', ar: 'إزاحة بين 1 و25' },
    };
  }

  if (cipherId === 'rail-fence') {
    const plaintext = pickRandom(RAIL_POOL, usedPlaintexts);
    const rails = clampedRound === 1 ? randomInt(2, 3) : clampedRound === 2 ? randomInt(3, 4) : randomInt(3, 5);
    const res = await railFenceCipher.encrypt(plaintext, { rails });
    return {
      cipherId,
      roundNumber: clampedRound,
      plaintext,
      expectedAnswer: plaintext,
      ciphertext: res.ok ? res.output : plaintext,
      params: { rails },
      hintVars: { rails },
      clue: { en: 'Between 2 and 5 rails', ar: 'بين 2 و5 قضبان' },
    };
  }

  if (cipherId === 'vigenere') {
    const plaintext = pickRandom(VIGENERE_POOL, usedPlaintexts);
    const key = pickRandom(VIGENERE_KEYS[clampedRound] || VIGENERE_KEYS[1]);
    const res = await vigenereCipher.encrypt(plaintext, { key });
    return {
      cipherId,
      roundNumber: clampedRound,
      plaintext,
      expectedAnswer: plaintext,
      ciphertext: res.ok ? res.output : plaintext,
      params: { key },
      hintVars: { key, keyLength: key.length, keyFirst: key[0] },
      clue: {
        en: `${key.length}-letter keyword`,
        ar: `كلمة مفتاحية من ${key.length} حروف`,
      },
    };
  }

  if (cipherId === 'playfair') {
    const rawPlain = pickRandom(PLAYFAIR_POOL, usedPlaintexts);
    const key = pickRandom(PLAYFAIR_KEYS[clampedRound] || PLAYFAIR_KEYS[1]);
    const normalized = normalizePlayfairText(rawPlain);
    const res = await playfairCipher.encrypt(rawPlain, { key });
    return {
      cipherId,
      roundNumber: clampedRound,
      plaintext: normalized,
      expectedAnswer: normalized,
      ciphertext: res.ok ? res.output : normalized,
      params: { key },
      hintVars: {
        key,
        keyLength: key.length,
        keyFirst: key[0],
        keyLast: key[key.length - 1],
      },
      clue: {
        en: `${key.length}-letter keyword (J → I)`,
        ar: `كلمة من ${key.length} حروف (J ← I)`,
      },
    };
  }

  if (cipherId === 'hill') {
    const rawPlain = pickRandom(HILL_POOL, usedPlaintexts);
    const picked = pickRandom(HILL_MATRICES);
    const cleaned = normalizeLetters(rawPlain, false);
    const normalized = normalizeHillText(cleaned, 2);
    const res = await hillCipher.encrypt(normalized, { size: '2', matrix: picked.matrix });
    return {
      cipherId,
      roundNumber: clampedRound,
      plaintext: normalized,
      expectedAnswer: normalized,
      ciphertext: res.ok ? res.output : normalized,
      params: { size: '2', matrix: picked.matrix },
      hintVars: {
        matrixText: picked.text,
        row1: `${picked.matrix[0][0]},${picked.matrix[0][1]}`,
      },
      clue: {
        en: '2×2 matrix (a,b,c,d mod 26)',
        ar: 'مصفوفة 2×2 (a,b,c,d mod 26)',
      },
    };
  }

  // Level 6: Real Small RSA Factoring & Decryption Boss
  const word = pickRandom(RSA_WORDS, usedPlaintexts);
  const picked = pickRandom(RSA_PRIME_PAIRS);
  const keyRes = generateLearnKeys(picked.p, picked.q, picked.e);
  if (!keyRes.ok) {
    throw new Error(`Failed to generate RSA game round: ${keyRes.errorKey}`);
  }
  const meta = keyRes.meta;
  const n = BigInt(meta.n);
  const e = BigInt(meta.e);
  const d = BigInt(meta.d);
  const phi = BigInt(meta.phi);
  const blocks = [...word].map((ch) => rsaLearnEncryptNumber(BigInt(ch.charCodeAt(0)), e, n).toString());

  return {
    cipherId: 'rsa',
    roundNumber: clampedRound,
    plaintext: word,
    expectedAnswer: word,
    ciphertext: blocks.join(' '),
    blocks,
    params: {
      p: picked.p,
      q: picked.q,
      n: meta.n,
      phi: meta.phi,
      e: meta.e,
      d: meta.d,
    },
    hintVars: {
      n: meta.n,
      p: picked.p,
      q: picked.q,
      phi: phi.toString(),
      e: meta.e,
      d: d.toString(),
    },
    clue: {
      en: `ASCII blocks · n = ${meta.n}, e = ${meta.e}`,
      ar: `أرقام ASCII · n = ${meta.n} ، e = ${meta.e}`,
    },
  };
}

/**
 * Decrypt space-separated RSA integer blocks with candidate private exponent d and modulus n.
 */
export function decryptRsaBlocks(blocks, dInput, nInput) {
  try {
    const dStr = String(dInput ?? '').trim();
    if (!/^\d+$/.test(dStr)) return { ok: false, errorKey: 'errors.rsa.exponent' };
    const d = BigInt(dStr);
    const n = BigInt(nInput);
    if (d <= 0n || d >= n) return { ok: false, errorKey: 'errors.rsa.exponent' };
    const chars = blocks.map((b) => {
      const m = Number(rsaLearnDecryptNumber(BigInt(b), d, n));
      if (m < 32 || m > 126) return '?';
      return String.fromCharCode(m);
    });
    return { ok: true, output: chars.join('') };
  } catch {
    return { ok: false, errorKey: 'errors.unexpected' };
  }
}

export async function decryptGameCandidate(round, candidateParams) {
  if (!round) return { ok: false, errorKey: 'errors.unexpected' };

  if (round.cipherId === 'caesar') {
    return caesarCipher.decrypt(round.ciphertext, { shift: candidateParams.shift });
  }
  if (round.cipherId === 'rail-fence') {
    return railFenceCipher.decrypt(round.ciphertext, { rails: candidateParams.rails });
  }
  if (round.cipherId === 'vigenere') {
    return vigenereCipher.decrypt(round.ciphertext, { key: String(candidateParams.key ?? '').trim() });
  }
  if (round.cipherId === 'playfair') {
    return playfairCipher.decrypt(round.ciphertext, { key: String(candidateParams.key ?? '').trim() });
  }
  if (round.cipherId === 'hill') {
    const matrix = parseHillMatrixInput(candidateParams.matrixText);
    if (!matrix) return { ok: false, errorKey: 'errors.hill.matrix' };
    return hillCipher.decrypt(round.ciphertext, { size: '2', matrix });
  }
  if (round.cipherId === 'rsa') {
    return decryptRsaBlocks(round.blocks, candidateParams.rsaD, round.params.n);
  }
  return { ok: false, errorKey: 'errors.unexpected' };
}
