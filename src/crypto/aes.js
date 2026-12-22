import { ok, fail, hasWebCrypto } from './helpers/errors.js';
import {
  bytesToBase64,
  bytesToHex,
  concatBytes,
  decodeCipherBytes,
  utf8Decode,
  utf8Encode,
} from './helpers/bytes.js';
import { randomBytes, randomInt } from './helpers/random.js';
import { CRYPTO_CONFIG } from './config.js';

const PASSWORD_LOWER = 'abcdefghijkmnpqrstuvwxyz';
const PASSWORD_UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const PASSWORD_DIGITS = '23456789';
const PASSWORD_SYMBOLS = '!@#$%^&*-_+=';
const PASSWORD_ALL = PASSWORD_LOWER + PASSWORD_UPPER + PASSWORD_DIGITS + PASSWORD_SYMBOLS;

/**
 * Generate a strong random password using crypto.getRandomValues (never Math.random).
 * @param {number} [length=20]
 * @returns {string}
 */
export function generateStrongPassword(length = 20) {
  const len = Math.max(12, Math.min(64, Number(length) || 20));
  const chars = [
    PASSWORD_LOWER[randomInt(PASSWORD_LOWER.length)],
    PASSWORD_UPPER[randomInt(PASSWORD_UPPER.length)],
    PASSWORD_DIGITS[randomInt(PASSWORD_DIGITS.length)],
    PASSWORD_SYMBOLS[randomInt(PASSWORD_SYMBOLS.length)],
  ];
  while (chars.length < len) {
    chars.push(PASSWORD_ALL[randomInt(PASSWORD_ALL.length)]);
  }
  // Fisher-Yates shuffle with secure randomInt
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

/**
 * Derive an AES CryptoKey from a password and salt via PBKDF2-SHA-256.
 * @param {string} password
 * @param {Uint8Array} salt
 * @param {128|256} bits
 * @param {'AES-GCM'|'AES-CBC'} algorithm
 * @returns {Promise<CryptoKey>}
 */
export async function deriveKey(password, salt, bits = 256, algorithm = 'AES-GCM') {
  const keyLen = Number(bits) === 128 ? 128 : 256;
  const baseKey = await globalThis.crypto.subtle.importKey(
    'raw',
    utf8Encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: CRYPTO_CONFIG.PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    { name: algorithm, length: keyLen },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Raw AES-CBC single-block encrypt helper for FIPS-197 known-answer verification.
 * Uses a zero IV and returns the first 16 bytes (equal to one AES-ECB block).
 */
export async function aesBlockFipsCheck(keyBytes, plaintextBytes) {
  if (!hasWebCrypto()) throw new Error('Web Crypto unavailable');
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    keyBytes,
    { name: 'AES-CBC' },
    false,
    ['encrypt']
  );
  const zeroIv = new Uint8Array(16);
  const ct = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-CBC', iv: zeroIv },
    key,
    plaintextBytes
  );
  return new Uint8Array(ct).slice(0, 16);
}

function validatePassword(value) {
  if (!String(value ?? '').length) return 'errors.aes.password';
  return null;
}

export const cipher = {
  id: 'aes',
  mode: 'crypt',
  fields: [
    {
      id: 'password',
      type: 'password',
      labelKey: 'fields.aes.password.label',
      helperKey: 'fields.aes.password.helper',
      default: '',
      advanced: false,
      validate: validatePassword,
    },
    {
      id: 'keyBits',
      type: 'select',
      labelKey: 'fields.aes.keyBits.label',
      helperKey: 'fields.aes.keyBits.helper',
      default: '256',
      options: [
        { value: '256', labelKey: 'fields.aes.keyBits.b256' },
        { value: '128', labelKey: 'fields.aes.keyBits.b128' },
      ],
      advanced: true,
      validate: (v) => (['128', '256'].includes(String(v)) ? null : 'errors.unexpected'),
    },
    {
      id: 'aesMode',
      type: 'select',
      labelKey: 'fields.aes.mode.label',
      helperKey: 'fields.aes.mode.helper',
      default: 'GCM',
      options: [
        { value: 'GCM', labelKey: 'fields.aes.mode.gcm' },
        { value: 'CBC', labelKey: 'fields.aes.mode.cbc' },
      ],
      advanced: true,
      validate: (v) => (['GCM', 'CBC'].includes(String(v)) ? null : 'errors.unexpected'),
    },
  ],
  examples: [
    {
      text: 'This message is protected with AES-256-GCM!',
      params: { password: 'correct-horse-battery-staple', keyBits: '256', aesMode: 'GCM' },
    },
  ],
  async encrypt(text, params = {}) {
    try {
      if (!hasWebCrypto()) return fail('errors.common.noWebCrypto');
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');
      if (input.length > CRYPTO_CONFIG.MAX_INPUT_LENGTH) {
        return fail('errors.common.maxLength', { max: CRYPTO_CONFIG.MAX_INPUT_LENGTH });
      }
      const pwErr = validatePassword(params.password);
      if (pwErr) return fail(pwErr);

      const bits = Number(params.keyBits) === 128 ? 128 : 256;
      const mode = params.aesMode === 'CBC' ? 'CBC' : 'GCM';
      const webAlg = mode === 'CBC' ? 'AES-CBC' : 'AES-GCM';
      const ivLen = mode === 'CBC' ? CRYPTO_CONFIG.AES_CBC_IV_BYTES : CRYPTO_CONFIG.AES_GCM_IV_BYTES;

      const salt = randomBytes(CRYPTO_CONFIG.AES_SALT_BYTES);
      const iv = randomBytes(ivLen);
      const key = await deriveKey(params.password, salt, bits, webAlg);

      const encryptedBuffer = await globalThis.crypto.subtle.encrypt(
        { name: webAlg, iv },
        key,
        utf8Encode(input)
      );
      const packed = concatBytes(salt, iv, new Uint8Array(encryptedBuffer));
      const base64 = bytesToBase64(packed);
      const hex = bytesToHex(packed);

      return ok(base64, {
        mode,
        bits,
        saltLength: salt.length,
        ivLength: iv.length,
        iterations: CRYPTO_CONFIG.PBKDF2_ITERATIONS,
        formats: { base64, hex },
        noteKey: mode === 'CBC' ? 'notices.aesCbcWarning' : undefined,
      });
    } catch {
      return fail('errors.unexpected');
    }
  },
  async decrypt(text, params = {}) {
    try {
      if (!hasWebCrypto()) return fail('errors.common.noWebCrypto');
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');
      const pwErr = validatePassword(params.password);
      if (pwErr) return fail(pwErr);

      const bits = Number(params.keyBits) === 128 ? 128 : 256;
      const mode = params.aesMode === 'CBC' ? 'CBC' : 'GCM';
      const webAlg = mode === 'CBC' ? 'AES-CBC' : 'AES-GCM';
      const saltLen = CRYPTO_CONFIG.AES_SALT_BYTES;
      const ivLen = mode === 'CBC' ? CRYPTO_CONFIG.AES_CBC_IV_BYTES : CRYPTO_CONFIG.AES_GCM_IV_BYTES;

      let packed;
      try {
        packed = decodeCipherBytes(input, 'auto');
      } catch {
        return fail('errors.common.invalidCiphertext');
      }

      if (packed.length <= saltLen + ivLen) {
        return fail('errors.common.invalidCiphertext');
      }

      const salt = packed.subarray(0, saltLen);
      const iv = packed.subarray(saltLen, saltLen + ivLen);
      const ct = packed.subarray(saltLen + ivLen);

      const key = await deriveKey(params.password, salt, bits, webAlg);
      let plainBuffer;
      try {
        plainBuffer = await globalThis.crypto.subtle.decrypt(
          { name: webAlg, iv },
          key,
          ct
        );
      } catch {
        return fail('errors.aes.decryptFailed');
      }

      try {
        const output = utf8Decode(new Uint8Array(plainBuffer));
        return ok(output, {
          mode,
          bits,
          noteKey: mode === 'CBC' ? 'notices.aesCbcWarning' : undefined,
        });
      } catch {
        return fail('errors.aes.decryptFailed');
      }
    } catch {
      return fail('errors.unexpected');
    }
  },
};

export default cipher;

// Educational single-block AES-128 (FIPS-197) stepper for the Visualize tab only.
// Try tab encrypt/decrypt strictly uses the browser Web Crypto API above.
const AES_SBOX = [
  0x63,0x7c,0x77,0x7b,0xf2,0x6b,0x6f,0xc5,0x30,0x01,0x67,0x2b,0xfe,0xd7,0xab,0x76,
  0xca,0x82,0xc9,0x7d,0xfa,0x59,0x47,0xf0,0xad,0xd4,0xa2,0xaf,0x9c,0xa4,0x72,0xc0,
  0xb7,0xfd,0x93,0x26,0x36,0x3f,0xf7,0xcc,0x34,0xa5,0xe5,0xf1,0x71,0xd8,0x31,0x15,
  0x04,0xc7,0x23,0xc3,0x18,0x96,0x05,0x9a,0x07,0x12,0x80,0xe2,0xeb,0x27,0xb2,0x75,
  0x09,0x83,0x2c,0x1a,0x1b,0x6e,0x5a,0xa0,0x52,0x3b,0xd6,0xb3,0x29,0xe3,0x2f,0x84,
  0x53,0xd1,0x00,0xed,0x20,0xfc,0xb1,0x5b,0x6a,0xcb,0xbe,0x39,0x4a,0x4c,0x58,0xcf,
  0xd0,0xef,0xaa,0xfb,0x43,0x4d,0x33,0x85,0x45,0xf9,0x02,0x7f,0x50,0x3c,0x9f,0xa8,
  0x51,0xa3,0x40,0x8f,0x92,0x9d,0x38,0xf5,0xbc,0xb6,0xda,0x21,0x10,0xff,0xf3,0xd2,
  0xcd,0x0c,0x13,0xec,0x5f,0x97,0x44,0x17,0xc4,0xa7,0x7e,0x3d,0x64,0x5d,0x19,0x73,
  0x60,0x81,0x4f,0xdc,0x22,0x2a,0x90,0x88,0x46,0xee,0xb8,0x14,0xde,0x5e,0x0b,0xdb,
  0xe0,0x32,0x3a,0x0a,0x49,0x06,0x24,0x5c,0xc2,0xd3,0xac,0x62,0x91,0x95,0xe4,0x79,
  0xe7,0xc8,0x37,0x6d,0x8d,0xd5,0x4e,0xa9,0x6c,0x56,0xf4,0xea,0x65,0x7a,0xae,0x08,
  0xba,0x78,0x25,0x2e,0x1c,0xa6,0xb4,0xc6,0xe8,0xdd,0x74,0x1f,0x4b,0xbd,0x8b,0x8a,
  0x70,0x3e,0xb5,0x66,0x48,0x03,0xf6,0x0e,0x61,0x35,0x57,0xb9,0x86,0xc1,0x1d,0x9e,
  0xe1,0xf8,0x98,0x11,0x69,0xd9,0x8e,0x94,0x9b,0x1e,0x87,0xe9,0xce,0x55,0x28,0xdf,
  0x8c,0xa1,0x89,0x0d,0xbf,0xe6,0x42,0x68,0x41,0x99,0x2d,0x0f,0xb0,0x54,0xbb,0x16,
];

const AES_RCON = [0x01,0x02,0x04,0x08,0x10,0x20,0x40,0x80,0x1b,0x36];

function xtime(a) {
  return ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 0xff;
}

function aesKeyExpansion128(keyBytes) {
  const w = new Uint8Array(176); // 11 round keys * 16 bytes
  w.set(keyBytes, 0);
  for (let i = 16; i < 176; i += 4) {
    let t0 = w[i - 4];
    let t1 = w[i - 3];
    let t2 = w[i - 2];
    let t3 = w[i - 1];
    if (i % 16 === 0) {
      // RotWord + SubWord + Rcon
      const tmp = t0;
      t0 = AES_SBOX[t1] ^ AES_RCON[i / 16 - 1];
      t1 = AES_SBOX[t2];
      t2 = AES_SBOX[t3];
      t3 = AES_SBOX[tmp];
    }
    w[i] = w[i - 16] ^ t0;
    w[i + 1] = w[i - 15] ^ t1;
    w[i + 2] = w[i - 14] ^ t2;
    w[i + 3] = w[i - 13] ^ t3;
  }
  const roundKeys = [];
  for (let r = 0; r <= 10; r += 1) {
    roundKeys.push(w.slice(r * 16, r * 16 + 16));
  }
  return roundKeys;
}

function toMatrixHex(bytes) {
  // AES state is column-major: state[row][col] = bytes[col * 4 + row]
  const matrix = [[], [], [], []];
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      matrix[r][c] = bytes[c * 4 + r].toString(16).padStart(2, '0');
    }
  }
  return matrix;
}

function diffCells(prev, next) {
  const changed = [];
  for (let r = 0; r < 4; r += 1) {
    for (let c = 0; c < 4; c += 1) {
      const idx = c * 4 + r;
      if (!prev || prev[idx] !== next[idx]) changed.push(`${r}-${c}`);
    }
  }
  return changed;
}

function parseHex32OrText16(raw, fallbackBytes = null) {
  const str = String(raw ?? '');
  const trimmed = str.replace(/\s+/g, '');
  if (/^[0-9a-fA-F]{32}$/.test(trimmed)) {
    const out = new Uint8Array(16);
    for (let i = 0; i < 16; i += 1) out[i] = parseInt(trimmed.slice(i * 2, i * 2 + 2), 16);
    return { bytes: out, truncated: false, isHex: true };
  }
  if (fallbackBytes) return { bytes: fallbackBytes, truncated: false, isHex: false };
  const utf8 = utf8Encode(str);
  const out = new Uint8Array(16);
  out.set(utf8.subarray(0, 16), 0);
  return { bytes: out, truncated: utf8.length > 16, isHex: false };
}

/**
 * Generate every operation step for one AES-128 block (FIPS-197).
 * Accepts 32 hex digits or UTF-8 text (padded/truncated to 16 bytes).
 */
export function aes128BlockSteps(blockInput, params = {}) {
  const rawKey = params.keyHex ?? params.key ?? '000102030405060708090a0b0c0d0e0f';
  let keyBytes;
  if (rawKey instanceof Uint8Array) {
    if (rawKey.length !== 16) return [];
    keyBytes = rawKey;
  } else {
    const cleanKey = String(rawKey).replace(/\s+/g, '');
    if (/^[0-9a-fA-F]{32}$/.test(cleanKey)) {
      keyBytes = new Uint8Array(16);
      for (let i = 0; i < 16; i += 1) keyBytes[i] = parseInt(cleanKey.slice(i * 2, i * 2 + 2), 16);
    } else {
      const kUtf8 = utf8Encode(String(rawKey));
      if (kUtf8.length !== 16) return [];
      keyBytes = kUtf8;
    }
  }

  let state;
  let truncated = false;
  if (blockInput instanceof Uint8Array) {
    if (blockInput.length !== 16) return [];
    state = new Uint8Array(blockInput);
  } else {
    if (!String(blockInput ?? '').length) return [];
    const parsed = parseHex32OrText16(blockInput);
    state = new Uint8Array(parsed.bytes);
    truncated = parsed.truncated;
  }

  const roundKeys = aesKeyExpansion128(keyBytes);
  const steps = [];
  const pushStep = (op, round, prevState, nextState, roundKey) => {
    steps.push({
      op,
      round,
      totalRounds: 10,
      truncated,
      stateHex: bytesToHex(nextState),
      stateMatrix: toMatrixHex(nextState),
      roundKeyHex: bytesToHex(roundKey),
      roundKeyMatrix: toMatrixHex(roundKey),
      changedCells: diffCells(prevState, nextState),
      output: bytesToHex(nextState),
    });
  };

  // Input state
  pushStep('input', 0, null, state, roundKeys[0]);

  // Initial AddRoundKey (Round 0)
  const afterInit = new Uint8Array(16);
  for (let i = 0; i < 16; i += 1) afterInit[i] = state[i] ^ roundKeys[0][i];
  pushStep('addRoundKey', 0, state, afterInit, roundKeys[0]);
  state = afterInit;

  // Rounds 1..10
  for (let round = 1; round <= 10; round += 1) {
    // SubBytes
    const afterSub = new Uint8Array(16);
    for (let i = 0; i < 16; i += 1) afterSub[i] = AES_SBOX[state[i]];
    pushStep('subBytes', round, state, afterSub, roundKeys[round]);
    state = afterSub;

    // ShiftRows (column-major indexing)
    const afterShift = new Uint8Array(16);
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 4; c += 1) {
        afterShift[c * 4 + r] = state[((c + r) % 4) * 4 + r];
      }
    }
    pushStep('shiftRows', round, state, afterShift, roundKeys[round]);
    state = afterShift;

    // MixColumns (rounds 1..9 only)
    if (round < 10) {
      const afterMix = new Uint8Array(16);
      for (let c = 0; c < 4; c += 1) {
        const i = c * 4;
        const a0 = state[i];
        const a1 = state[i + 1];
        const a2 = state[i + 2];
        const a3 = state[i + 3];
        const t = a0 ^ a1 ^ a2 ^ a3;
        afterMix[i] = a0 ^ t ^ xtime(a0 ^ a1);
        afterMix[i + 1] = a1 ^ t ^ xtime(a1 ^ a2);
        afterMix[i + 2] = a2 ^ t ^ xtime(a2 ^ a3);
        afterMix[i + 3] = a3 ^ t ^ xtime(a3 ^ a0);
      }
      pushStep('mixColumns', round, state, afterMix, roundKeys[round]);
      state = afterMix;
    }

    // AddRoundKey
    const afterArk = new Uint8Array(16);
    for (let i = 0; i < 16; i += 1) afterArk[i] = state[i] ^ roundKeys[round][i];
    pushStep('addRoundKey', round, state, afterArk, roundKeys[round]);
    state = afterArk;
  }

  return steps;
}

cipher.steps = (blockInput, params = {}) => aes128BlockSteps(blockInput, params);
