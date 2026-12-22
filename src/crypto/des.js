import { ok, fail } from './helpers/errors.js';
import {
  bytesToBase64,
  bytesToHex,
  concatBytes,
  decodeCipherBytes,
  utf8Decode,
  utf8Encode,
} from './helpers/bytes.js';
import { randomBytes } from './helpers/random.js';
import { CRYPTO_CONFIG } from './config.js';

// Standard FIPS 46-3 DES permutation tables (1-indexed)
const IP = [
  58, 50, 42, 34, 26, 18, 10, 2,
  60, 52, 44, 36, 28, 20, 12, 4,
  62, 54, 46, 38, 30, 22, 14, 6,
  64, 56, 48, 40, 32, 24, 16, 8,
  57, 49, 41, 33, 25, 17, 9, 1,
  59, 51, 43, 35, 27, 19, 11, 3,
  61, 53, 45, 37, 29, 21, 13, 5,
  63, 55, 47, 39, 31, 23, 15, 7,
];

const FP = [
  40, 8, 48, 16, 56, 24, 64, 32,
  39, 7, 47, 15, 55, 23, 63, 31,
  38, 6, 46, 14, 54, 22, 62, 30,
  37, 5, 45, 13, 53, 21, 61, 29,
  36, 4, 44, 12, 52, 20, 60, 28,
  35, 3, 43, 11, 51, 19, 59, 27,
  34, 2, 42, 10, 50, 18, 58, 26,
  33, 1, 41, 9, 49, 17, 57, 25,
];

const E = [
  32, 1, 2, 3, 4, 5,
  4, 5, 6, 7, 8, 9,
  8, 9, 10, 11, 12, 13,
  12, 13, 14, 15, 16, 17,
  16, 17, 18, 19, 20, 21,
  20, 21, 22, 23, 24, 25,
  24, 25, 26, 27, 28, 29,
  28, 29, 30, 31, 32, 1,
];

const P = [
  16, 7, 20, 21,
  29, 12, 28, 17,
  1, 15, 23, 26,
  5, 18, 31, 10,
  2, 8, 24, 14,
  32, 27, 3, 9,
  19, 13, 30, 6,
  22, 11, 4, 25,
];

const PC1 = [
  57, 49, 41, 33, 25, 17, 9,
  1, 58, 50, 42, 34, 26, 18,
  10, 2, 59, 51, 43, 35, 27,
  19, 11, 3, 60, 52, 44, 36,
  63, 55, 47, 39, 31, 23, 15,
  7, 62, 54, 46, 38, 30, 22,
  14, 6, 61, 53, 45, 37, 29,
  21, 13, 5, 28, 20, 12, 4,
];

const PC2 = [
  14, 17, 11, 24, 1, 5,
  3, 28, 15, 6, 21, 10,
  23, 19, 12, 4, 26, 8,
  16, 7, 27, 20, 13, 2,
  41, 52, 31, 37, 47, 55,
  30, 40, 51, 45, 33, 48,
  44, 49, 39, 56, 34, 53,
  46, 42, 50, 36, 29, 32,
];

const SHIFTS = [1, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1];

const SBOX = [
  // S1
  [
    14, 4, 13, 1, 2, 15, 11, 8, 3, 10, 6, 12, 5, 9, 0, 7,
    0, 15, 7, 4, 14, 2, 13, 1, 10, 6, 12, 11, 9, 5, 3, 8,
    4, 1, 14, 8, 13, 6, 2, 11, 15, 12, 9, 7, 3, 10, 5, 0,
    15, 12, 8, 2, 4, 9, 1, 7, 5, 11, 3, 14, 10, 0, 6, 13,
  ],
  // S2
  [
    15, 1, 8, 14, 6, 11, 3, 4, 9, 7, 2, 13, 12, 0, 5, 10,
    3, 13, 4, 7, 15, 2, 8, 14, 12, 0, 1, 10, 6, 9, 11, 5,
    0, 14, 7, 11, 10, 4, 13, 1, 5, 8, 12, 6, 9, 3, 2, 15,
    13, 8, 10, 1, 3, 15, 4, 2, 11, 6, 7, 12, 0, 5, 14, 9,
  ],
  // S3
  [
    10, 0, 9, 14, 6, 3, 15, 5, 1, 13, 12, 7, 11, 4, 2, 8,
    13, 7, 0, 9, 3, 4, 6, 10, 2, 8, 5, 14, 12, 11, 15, 1,
    13, 6, 4, 9, 8, 15, 3, 0, 11, 1, 2, 12, 5, 10, 14, 7,
    1, 10, 13, 0, 6, 9, 8, 7, 4, 15, 14, 3, 11, 5, 2, 12,
  ],
  // S4
  [
    7, 13, 14, 3, 0, 6, 9, 10, 1, 2, 8, 5, 11, 12, 4, 15,
    13, 8, 11, 5, 6, 15, 0, 3, 4, 7, 2, 12, 1, 10, 14, 9,
    10, 6, 9, 0, 12, 11, 7, 13, 15, 1, 3, 14, 5, 2, 8, 4,
    3, 15, 0, 6, 10, 1, 13, 8, 9, 4, 5, 11, 12, 7, 2, 14,
  ],
  // S5
  [
    2, 12, 4, 1, 7, 10, 11, 6, 8, 5, 3, 15, 13, 0, 14, 9,
    14, 11, 2, 12, 4, 7, 13, 1, 5, 0, 15, 10, 3, 9, 8, 6,
    4, 2, 1, 11, 10, 13, 7, 8, 15, 9, 12, 5, 6, 3, 0, 14,
    11, 8, 12, 7, 1, 14, 2, 13, 6, 15, 0, 9, 10, 4, 5, 3,
  ],
  // S6
  [
    12, 1, 10, 15, 9, 2, 6, 8, 0, 13, 3, 4, 14, 7, 5, 11,
    10, 15, 4, 2, 7, 12, 9, 5, 6, 1, 13, 14, 0, 11, 3, 8,
    9, 14, 15, 5, 2, 8, 12, 3, 7, 0, 4, 10, 1, 13, 11, 6,
    4, 3, 2, 12, 9, 5, 15, 10, 11, 14, 1, 7, 6, 0, 8, 13,
  ],
  // S7
  [
    4, 11, 2, 14, 15, 0, 8, 13, 3, 12, 9, 7, 5, 10, 6, 1,
    13, 0, 11, 7, 4, 9, 1, 10, 14, 3, 5, 12, 2, 15, 8, 6,
    1, 4, 11, 13, 12, 3, 7, 14, 10, 15, 6, 8, 0, 5, 9, 2,
    6, 11, 13, 8, 1, 4, 10, 7, 9, 5, 0, 15, 14, 2, 3, 12,
  ],
  // S8
  [
    13, 2, 8, 4, 6, 15, 11, 1, 10, 9, 3, 14, 5, 0, 12, 7,
    1, 15, 13, 8, 10, 3, 7, 4, 12, 5, 6, 11, 0, 14, 9, 2,
    7, 11, 4, 1, 9, 12, 14, 2, 0, 6, 10, 13, 15, 3, 5, 8,
    2, 1, 14, 7, 4, 10, 8, 13, 15, 12, 9, 0, 3, 5, 6, 11,
  ],
];

function bytesToBigInt(bytes) {
  let n = 0n;
  for (let i = 0; i < bytes.length; i += 1) {
    n = (n << 8n) | BigInt(bytes[i]);
  }
  return n;
}

function bigIntToBytes(n, len) {
  const out = new Uint8Array(len);
  let val = n;
  for (let i = len - 1; i >= 0; i -= 1) {
    out[i] = Number(val & 0xffn);
    val >>= 8n;
  }
  return out;
}

function permute(value, table, inBits) {
  let out = 0n;
  const inShiftBase = BigInt(inBits);
  for (let i = 0; i < table.length; i += 1) {
    const bitPos = inShiftBase - BigInt(table[i]);
    out = (out << 1n) | ((value >> bitPos) & 1n);
  }
  return out;
}

function rotateLeft28(value, shift) {
  const mask = 0xfffffffn;
  const s = BigInt(shift);
  return ((value << s) | (value >> (28n - s))) & mask;
}

function generateSubkeys(keyBytes) {
  const key64 = bytesToBigInt(keyBytes);
  const key56 = permute(key64, PC1, 64);
  let c = (key56 >> 28n) & 0xfffffffn;
  let d = key56 & 0xfffffffn;
  const subkeys = [];

  for (let i = 0; i < 16; i += 1) {
    c = rotateLeft28(c, SHIFTS[i]);
    d = rotateLeft28(d, SHIFTS[i]);
    const cd = (c << 28n) | d;
    subkeys.push(permute(cd, PC2, 56));
  }
  return subkeys;
}

function feistel(r32, subkey48) {
  const expanded = permute(r32, E, 32);
  const xored = expanded ^ subkey48;
  let sOut = 0n;

  for (let i = 0; i < 8; i += 1) {
    const chunk = Number((xored >> BigInt(42 - i * 6)) & 0x3fn);
    const row = ((chunk & 0x20) >> 4) | (chunk & 0x01);
    const col = (chunk >> 1) & 0x0f;
    const val = SBOX[i][row * 16 + col];
    sOut = (sOut << 4n) | BigInt(val);
  }

  return permute(sOut, P, 32);
}

/**
 * Encrypt or decrypt a single 8-byte DES block (no padding).
 * Exported for FIPS known-answer tests and Self-Test.
 * @param {Uint8Array} keyBytes 8 bytes
 * @param {Uint8Array} blockBytes 8 bytes
 * @param {boolean} [decrypt=false]
 * @returns {Uint8Array} 8 bytes
 */
export function desBlock(keyBytes, blockBytes, decrypt = false) {
  if (!(keyBytes instanceof Uint8Array) || keyBytes.length !== 8) {
    throw new Error('DES key must be 8 bytes');
  }
  if (!(blockBytes instanceof Uint8Array) || blockBytes.length !== 8) {
    throw new Error('DES block must be 8 bytes');
  }

  const subkeys = generateSubkeys(keyBytes);
  const block64 = bytesToBigInt(blockBytes);
  const permuted = permute(block64, IP, 64);

  let left = (permuted >> 32n) & 0xffffffffn;
  let right = permuted & 0xffffffffn;

  for (let round = 0; round < 16; round += 1) {
    const k = decrypt ? subkeys[15 - round] : subkeys[round];
    const nextLeft = right;
    const nextRight = left ^ feistel(right, k);
    left = nextLeft;
    right = nextRight;
  }

  // Final 32-bit swap before FP
  const preOutput = (right << 32n) | left;
  const finalBlock = permute(preOutput, FP, 64);
  return bigIntToBytes(finalBlock, 8);
}

function toHexFixed(n, hexLen) {
  return n.toString(16).toUpperCase().padStart(hexLen, '0');
}

function toBinFixed(n, bitLen) {
  return n.toString(2).padStart(bitLen, '0');
}

export function parseDesKey(rawKey) {
  const str = String(rawKey ?? '').trim();
  // Exact 16 hex digits option
  if (/^[0-9a-fA-F]{16}$/.test(str)) {
    const bytes = new Uint8Array(8);
    for (let i = 0; i < 8; i += 1) {
      bytes[i] = parseInt(str.slice(i * 2, i * 2 + 2), 16);
    }
    return bytes;
  }
  // Exact 8 UTF-8 bytes option
  const utf8 = utf8Encode(str);
  if (utf8.length === 8) return utf8;
  return null;
}

/**
 * Parse a single 8-byte DES plaintext/ciphertext block from 16 hex digits or UTF-8 text (truncated/zero-padded to 8 bytes).
 */
export function parseDesBlock(input) {
  const str = String(input ?? '');
  const trimmed = str.trim();
  if (/^[0-9a-fA-F]{16}$/.test(trimmed)) {
    const bytes = new Uint8Array(8);
    for (let i = 0; i < 8; i += 1) {
      bytes[i] = parseInt(trimmed.slice(i * 2, i * 2 + 2), 16);
    }
    return { bytes, isHex: true, truncated: false };
  }
  const utf8 = utf8Encode(str);
  const truncated = utf8.length > 8;
  const bytes = new Uint8Array(8);
  bytes.set(utf8.subarray(0, 8), 0);
  return { bytes, isHex: false, truncated };
}

/**
 * Generate real step-by-step trace for ONE 8-byte DES block.
 * Output hex of the final step equals bytesToHex(desBlock(...)).toUpperCase().
 */
export function desBlockSteps(blockInput, params = {}, decrypt = false) {
  const keyBytes = parseDesKey(params.key);
  if (!keyBytes) return [];
  const rawStr = typeof blockInput === 'string' ? blockInput : '';
  let blockBytes;
  let truncated = false;
  if (blockInput instanceof Uint8Array) {
    if (blockInput.length !== 8) return [];
    blockBytes = blockInput;
  } else {
    if (!rawStr.length) return [];
    const parsed = parseDesBlock(rawStr);
    blockBytes = parsed.bytes;
    truncated = parsed.truncated;
  }

  const subkeys = generateSubkeys(keyBytes);
  const block64 = bytesToBigInt(blockBytes);
  const permuted = permute(block64, IP, 64);
  let left = (permuted >> 32n) & 0xffffffffn;
  let right = permuted & 0xffffffffn;
  const keyHex = bytesToHex(keyBytes).toUpperCase();

  const steps = [];
  steps.push({
    type: 'input',
    round: 0,
    decrypt,
    truncated,
    inputHex: toHexFixed(block64, 16),
    inputBin: toBinFixed(block64, 64),
    keyHex,
    leftHex: null,
    rightHex: null,
    output: '',
  });

  steps.push({
    type: 'ip',
    round: 0,
    decrypt,
    truncated,
    inputHex: toHexFixed(block64, 16),
    ipHex: toHexFixed(permuted, 16),
    ipBin: toBinFixed(permuted, 64),
    leftHex: toHexFixed(left, 8),
    rightHex: toHexFixed(right, 8),
    keyHex,
    output: '',
  });

  steps.push({
    type: 'split',
    round: 0,
    decrypt,
    leftHex: toHexFixed(left, 8),
    rightHex: toHexFixed(right, 8),
    keyHex,
    output: '',
  });

  for (let round = 0; round < 16; round += 1) {
    const kIdx = decrypt ? 15 - round : round;
    const subkey48 = subkeys[kIdx];
    const expanded48 = permute(right, E, 32);
    const xored48 = expanded48 ^ subkey48;
    let sOut32 = 0n;
    const sBoxDetails = [];
    for (let i = 0; i < 8; i += 1) {
      const chunk = Number((xored48 >> BigInt(42 - i * 6)) & 0x3fn);
      const row = ((chunk & 0x20) >> 4) | (chunk & 0x01);
      const col = (chunk >> 1) & 0x0f;
      const val = SBOX[i][row * 16 + col];
      sOut32 = (sOut32 << 4n) | BigInt(val);
      sBoxDetails.push({ box: i + 1, in6: chunk.toString(2).padStart(6, '0'), row, col, out4: val.toString(16).toUpperCase() });
    }
    const pOut32 = permute(sOut32, P, 32);
    const prevLeft = left;
    const prevRight = right;
    const nextLeft = right;
    const nextRight = left ^ pOut32;
    left = nextLeft;
    right = nextRight;

    steps.push({
      type: 'round',
      round: round + 1,
      totalRounds: 16,
      subkeyNumber: kIdx + 1,
      decrypt,
      prevLeftHex: toHexFixed(prevLeft, 8),
      prevRightHex: toHexFixed(prevRight, 8),
      expandedHex: toHexFixed(expanded48, 12),
      expandedBin: toBinFixed(expanded48, 48),
      subkeyHex: toHexFixed(subkey48, 12),
      xorHex: toHexFixed(xored48, 12),
      sOutHex: toHexFixed(sOut32, 8),
      pOutHex: toHexFixed(pOut32, 8),
      sBoxDetails,
      leftHex: toHexFixed(left, 8),
      rightHex: toHexFixed(right, 8),
      output: '',
    });
  }

  const preOutput = (right << 32n) | left;
  steps.push({
    type: 'swap',
    round: 16,
    decrypt,
    leftHex: toHexFixed(right, 8),
    rightHex: toHexFixed(left, 8),
    preOutputHex: toHexFixed(preOutput, 16),
    output: '',
  });

  const finalBlock = permute(preOutput, FP, 64);
  const outputHex = toHexFixed(finalBlock, 16);
  steps.push({
    type: 'fp',
    round: 16,
    decrypt,
    preOutputHex: toHexFixed(preOutput, 16),
    outputHex,
    outputBin: toBinFixed(finalBlock, 64),
    output: outputHex,
  });

  return steps;
}

function validateDesKey(value) {
  return parseDesKey(value) ? null : 'errors.des.key';
}

function pkcs7Pad(bytes, blockSize = 8) {
  const padLen = blockSize - (bytes.length % blockSize);
  const out = new Uint8Array(bytes.length + padLen);
  out.set(bytes, 0);
  out.fill(padLen, bytes.length);
  return out;
}

function pkcs7Unpad(bytes, blockSize = 8) {
  if (bytes.length === 0 || bytes.length % blockSize !== 0) return null;
  const padLen = bytes[bytes.length - 1];
  if (padLen < 1 || padLen > blockSize || padLen > bytes.length) return null;
  for (let i = bytes.length - padLen; i < bytes.length; i += 1) {
    if (bytes[i] !== padLen) return null;
  }
  return bytes.subarray(0, bytes.length - padLen);
}

function xorBlock(a, b) {
  const out = new Uint8Array(8);
  for (let i = 0; i < 8; i += 1) out[i] = a[i] ^ b[i];
  return out;
}

export const cipher = {
  id: 'des',
  mode: 'crypt',
  fields: [
    {
      id: 'key',
      type: 'text',
      labelKey: 'fields.des.key.label',
      helperKey: 'fields.des.key.helper',
      default: '133457799BBCDFF1',
      advanced: false,
      validate: validateDesKey,
    },
    {
      id: 'outputFormat',
      type: 'select',
      labelKey: 'fields.common.outputFormat.label',
      helperKey: 'fields.common.outputFormat.helper',
      default: 'base64',
      options: [
        { value: 'base64', labelKey: 'formats.base64' },
        { value: 'hex', labelKey: 'formats.hex' },
      ],
      advanced: true,
      validate: () => null,
    },
  ],
  examples: [
    { text: 'Hello, DES!', params: { key: '133457799BBCDFF1', outputFormat: 'base64' } },
    { text: 'Secret message 🔐', params: { key: 'ZERODAY!', outputFormat: 'base64' } },
  ],
  steps(text, params = {}, decrypt = false) {
    return desBlockSteps(text, params, decrypt);
  },
  async encrypt(text, params = {}) {
    try {
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');
      if (input.length > CRYPTO_CONFIG.MAX_INPUT_LENGTH) {
        return fail('errors.common.maxLength', { max: CRYPTO_CONFIG.MAX_INPUT_LENGTH });
      }
      const keyBytes = parseDesKey(params.key);
      if (!keyBytes) return fail('errors.des.key');

      const iv = randomBytes(CRYPTO_CONFIG.DES_BLOCK_BYTES);
      const padded = pkcs7Pad(utf8Encode(input), 8);
      const ct = new Uint8Array(padded.length);
      let prev = iv;

      for (let offset = 0; offset < padded.length; offset += 8) {
        const block = xorBlock(padded.subarray(offset, offset + 8), prev);
        const enc = desBlock(keyBytes, block, false);
        ct.set(enc, offset);
        prev = enc;
      }

      const packed = concatBytes(iv, ct);
      const format = params.outputFormat === 'hex' ? 'hex' : 'base64';
      const output = format === 'hex' ? bytesToHex(packed) : bytesToBase64(packed);
      return ok(output, {
        format,
        rawBytes: packed,
        ivHex: bytesToHex(iv),
        formats: {
          base64: bytesToBase64(packed),
          hex: bytesToHex(packed),
        },
        noteKey: 'notices.desLegacy',
      });
    } catch {
      return fail('errors.unexpected');
    }
  },
  async decrypt(text, params = {}) {
    try {
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');
      const keyBytes = parseDesKey(params.key);
      if (!keyBytes) return fail('errors.des.key');

      let packed;
      try {
        const format = params.outputFormat === 'hex' ? 'hex' : 'auto';
        packed = decodeCipherBytes(input, format);
      } catch {
        return fail('errors.common.invalidCiphertext');
      }

      if (packed.length < 16 || packed.length % 8 !== 0) {
        return fail('errors.common.invalidCiphertext');
      }

      const iv = packed.subarray(0, 8);
      const ct = packed.subarray(8);
      const plainPadded = new Uint8Array(ct.length);
      let prev = iv;

      for (let offset = 0; offset < ct.length; offset += 8) {
        const block = ct.subarray(offset, offset + 8);
        const dec = desBlock(keyBytes, block, true);
        plainPadded.set(xorBlock(dec, prev), offset);
        prev = block;
      }

      const unpadded = pkcs7Unpad(plainPadded, 8);
      if (!unpadded) return fail('errors.des.decryptFailed');

      try {
        const output = utf8Decode(unpadded);
        return ok(output, { noteKey: 'notices.desLegacy' });
      } catch {
        return fail('errors.des.decryptFailed');
      }
    } catch {
      return fail('errors.unexpected');
    }
  },
};

export default cipher;
