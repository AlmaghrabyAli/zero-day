/**
 * BigInt modular arithmetic and primality testing utilities.
 * Used by Hill, RSA (learn mode), Diffie-Hellman, and Attack Lab RSA factoring.
 */

/**
 * Compute (base ^ exp) mod mod for BigInt values (non-negative exp, mod > 0n).
 * @param {bigint} base
 * @param {bigint} exp
 * @param {bigint} mod
 * @returns {bigint}
 */
export function modPow(base, exp, mod) {
  if (mod <= 0n) throw new RangeError('Modulus must be positive.');
  if (mod === 1n) return 0n;
  let result = 1n;
  let b = ((base % mod) + mod) % mod;
  let e = exp;
  while (e > 0n) {
    if (e & 1n) result = (result * b) % mod;
    e >>= 1n;
    b = (b * b) % mod;
  }
  return result;
}

/**
 * Greatest common divisor for BigInt values.
 * @param {bigint} a
 * @param {bigint} b
 * @returns {bigint}
 */
export function gcd(a, b) {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

/**
 * Extended Euclidean algorithm returning { g, x, y } with a*x + b*y = g.
 * @param {bigint} a
 * @param {bigint} b
 * @returns {{ g: bigint, x: bigint, y: bigint }}
 */
export function egcd(a, b) {
  let oldR = a;
  let r = b;
  let oldS = 1n;
  let s = 0n;
  let oldT = 0n;
  let t = 1n;

  while (r !== 0n) {
    const q = oldR / r;
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
    [oldT, t] = [t, oldT - q * t];
  }
  return { g: oldR, x: oldS, y: oldT };
}

/**
 * Modular multiplicative inverse of a modulo m, or null if none exists.
 * Works for BigInt values.
 * @param {bigint} a
 * @param {bigint} m
 * @returns {bigint | null}
 */
export function modInverse(a, m) {
  if (m <= 0n) return null;
  const normalizedA = ((a % m) + m) % m;
  const { g, x } = egcd(normalizedA, m);
  if (g !== 1n) return null;
  return ((x % m) + m) % m;
}

/**
 * Integer square root for non-negative BigInt values.
 * @param {bigint} n
 * @returns {bigint}
 */
export function bigIntSqrt(n) {
  if (n < 0n) throw new RangeError('Square root of negative BigInt.');
  if (n < 2n) return n;
  let x0 = n >> 1n;
  let x1 = (x0 + n / x0) >> 1n;
  while (x1 < x0) {
    x0 = x1;
    x1 = (x0 + n / x0) >> 1n;
  }
  return x0;
}

const SMALL_PRIMES = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];

/**
 * Deterministic primality check for educational BigInt sizes:
 * trial division for small values, deterministic Miller-Rabin bases up to 3.3*10^24.
 * @param {bigint} n
 * @returns {boolean}
 */
export function isPrime(n) {
  if (typeof n !== 'bigint') {
    try {
      n = BigInt(n);
    } catch {
      return false;
    }
  }
  if (n < 2n) return false;
  for (const p of SMALL_PRIMES) {
    if (n === p) return true;
    if (n % p === 0n) return false;
  }

  // Trial division for modest numbers (< 1,000,000)
  if (n < 1000000n) {
    for (let d = 41n; d * d <= n; d += 6n) {
      if (n % d === 0n || n % (d + 2n) === 0n) return false;
    }
    return true;
  }

  // Miller-Rabin with bases deterministic for all n < 3,317,044,064,679,887,385,961,981
  let d = n - 1n;
  let s = 0n;
  while ((d & 1n) === 0n) {
    d >>= 1n;
    s += 1n;
  }

  for (const a of SMALL_PRIMES) {
    if (a >= n) continue;
    let x = modPow(a, d, n);
    if (x === 1n || x === n - 1n) continue;
    let composite = true;
    for (let r = 1n; r < s; r += 1n) {
      x = (x * x) % n;
      if (x === n - 1n) {
        composite = false;
        break;
      }
    }
    if (composite) return false;
  }
  return true;
}

/**
 * Parse a strict integer string (optional leading minus) to BigInt.
 * Returns null if invalid.
 * @param {string|number|bigint} value
 * @returns {bigint | null}
 */
export function parseBigIntStrict(value) {
  if (typeof value === 'bigint') return value;
  const s = String(value ?? '').trim();
  if (!/^-?\d+$/.test(s)) return null;
  try {
    return BigInt(s);
  } catch {
    return null;
  }
}

/**
 * Number modulo helper for regular JS integers.
 * @param {number} n
 * @param {number} m
 * @returns {number}
 */
export function mod(n, m) {
  return ((n % m) + m) % m;
}
