/**
 * Cryptographically secure randomness utilities using Web Crypto API.
 * Math.random is strictly forbidden for anything security-related.
 */

function getCrypto() {
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.getRandomValues) {
    return globalThis.crypto;
  }
  throw new Error('Secure random generator is not available in this environment.');
}

/**
 * Return n cryptographically secure random bytes.
 * @param {number} n
 * @returns {Uint8Array}
 */
export function randomBytes(n) {
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError('Byte length must be a non-negative integer.');
  }
  const out = new Uint8Array(n);
  if (n > 0) {
    getCrypto().getRandomValues(out);
  }
  return out;
}

/**
 * Return a uniformly distributed cryptographically secure integer in [0, max).
 * Uses rejection sampling to eliminate modulo bias.
 * @param {number} max
 * @returns {number}
 */
export function randomInt(max) {
  if (!Number.isInteger(max) || max <= 0 || max > 0x100000000) {
    throw new RangeError('max must be an integer between 1 and 2^32.');
  }
  if (max === 1) return 0;
  const cryptoObj = getCrypto();
  const limit = 0x100000000 - (0x100000000 % max);
  const buf = new Uint32Array(1);
  let value;
  do {
    cryptoObj.getRandomValues(buf);
    value = buf[0];
  } while (value >= limit);
  return value % max;
}
