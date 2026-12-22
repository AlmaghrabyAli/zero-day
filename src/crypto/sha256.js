import { ok, fail, hasWebCrypto } from './helpers/errors.js';
import { bytesToHex, hexToBytes, utf8Encode } from './helpers/bytes.js';
import { CRYPTO_CONFIG } from './config.js';

/**
 * Compare two SHA-256 hex digests and count differing bits out of 256.
 * @param {string} hexA
 * @param {string} hexB
 * @returns {{ diffBits: number, totalBits: number, diffPercent: number, charDiffs: boolean[] }}
 */
export function avalancheCompare(hexA, hexB) {
  const a = String(hexA ?? '').toLowerCase();
  const b = String(hexB ?? '').toLowerCase();
  const bytesA = hexToBytes(a);
  const bytesB = hexToBytes(b);
  const len = Math.min(bytesA.length, bytesB.length);

  let diffBits = 0;
  for (let i = 0; i < len; i += 1) {
    let x = bytesA[i] ^ bytesB[i];
    while (x !== 0) {
      diffBits += x & 1;
      x >>= 1;
    }
  }

  const totalBits = len * 8;
  const maxChars = Math.max(a.length, b.length);
  const charDiffs = new Array(maxChars);
  for (let i = 0; i < maxChars; i += 1) {
    charDiffs[i] = a[i] !== b[i];
  }

  return {
    diffBits,
    totalBits,
    diffPercent: totalBits > 0 ? Math.round((diffBits / totalBits) * 1000) / 10 : 0,
    charDiffs,
  };
}

export async function sha256Hex(text) {
  const digest = await globalThis.crypto.subtle.digest('SHA-256', utf8Encode(String(text ?? '')));
  return bytesToHex(new Uint8Array(digest));
}

export const cipher = {
  id: 'sha256',
  mode: 'hash',
  fields: [],
  examples: [
    { text: 'abc', params: {} },
    { text: 'Hello, Zero Day!', params: {} },
  ],
  async encrypt(text) {
    try {
      if (!hasWebCrypto()) return fail('errors.common.noWebCrypto');
      const input = String(text ?? '');
      if (input.length > CRYPTO_CONFIG.MAX_INPUT_LENGTH) {
        return fail('errors.common.maxLength', { max: CRYPTO_CONFIG.MAX_INPUT_LENGTH });
      }
      const hex = await sha256Hex(input);
      return ok(hex, {
        lengthBits: 256,
        lengthHex: 64,
        noteKey: 'notices.sha256OneWay',
      });
    } catch {
      return fail('errors.unexpected');
    }
  },
};

export default cipher;
