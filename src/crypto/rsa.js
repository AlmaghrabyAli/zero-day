import { ok, fail, hasWebCrypto } from './helpers/errors.js';
import {
  bytesToBase64,
  bytesToHex,
  decodeCipherBytes,
  utf8Decode,
  utf8Encode,
} from './helpers/bytes.js';
import { gcd, isPrime, modInverse, modPow, parseBigIntStrict } from './helpers/math.js';
import { CRYPTO_CONFIG } from './config.js';

/**
 * Generate educational RSA key parameters with step-by-step calculation details.
 */
export function generateLearnKeys(pInput, qInput, eInput) {
  const p = parseBigIntStrict(pInput);
  const q = parseBigIntStrict(qInput);
  const e = parseBigIntStrict(eInput);

  if (p === null || q === null || !isPrime(p) || !isPrime(q) || p === q) {
    return fail('errors.rsa.primes');
  }
  const n = p * q;
  const phi = (p - 1n) * (q - 1n);

  if (e === null || e <= 1n || e >= phi || gcd(e, phi) !== 1n) {
    return fail('errors.rsa.exponent');
  }

  const d = modInverse(e, phi);
  if (d === null) return fail('errors.rsa.exponent');

  const steps = [
    { id: 'n', labelKey: 'rsaSteps.computeN', formula: `n = p × q = ${p} × ${q} = ${n}`, value: n.toString() },
    {
      id: 'phi',
      labelKey: 'rsaSteps.computePhi',
      formula: `φ(n) = (p - 1)(q - 1) = ${p - 1n} × ${q - 1n} = ${phi}`,
      value: phi.toString(),
    },
    {
      id: 'e',
      labelKey: 'rsaSteps.checkE',
      formula: `gcd(e, φ(n)) = gcd(${e}, ${phi}) = 1`,
      value: e.toString(),
    },
    {
      id: 'd',
      labelKey: 'rsaSteps.computeD',
      formula: `d ≡ e⁻¹ (mod φ(n)) ⇒ ${e} × ${d} mod ${phi} = 1`,
      value: d.toString(),
    },
  ];

  return ok(`${n}`, {
    p: p.toString(),
    q: q.toString(),
    n: n.toString(),
    phi: phi.toString(),
    e: e.toString(),
    d: d.toString(),
    steps,
  });
}

/**
 * Encrypt a single integer message m < n in RSA learn mode.
 */
export function rsaLearnEncryptNumber(m, e, n) {
  return modPow(BigInt(m), BigInt(e), BigInt(n));
}

/**
 * Decrypt a single integer ciphertext c < n in RSA learn mode.
 */
export function rsaLearnDecryptNumber(c, d, n) {
  return modPow(BigInt(c), BigInt(d), BigInt(n));
}

/**
 * Generate a real 2048-bit RSA-OAEP SHA-256 key pair in memory (JWK exportable for display).
 */
export async function generateRealRsaKeyPair() {
  if (!hasWebCrypto()) return fail('errors.common.noWebCrypto');
  try {
    const keyPair = await globalThis.crypto.subtle.generateKey(
      {
        name: 'RSA-OAEP',
        modulusLength: CRYPTO_CONFIG.RSA_OAEP_MODULUS_LENGTH,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256',
      },
      true,
      ['encrypt', 'decrypt']
    );

    const publicJwk = await globalThis.crypto.subtle.exportKey('jwk', keyPair.publicKey);
    const privateJwk = await globalThis.crypto.subtle.exportKey('jwk', keyPair.privateKey);
    return ok('generated', { keyPair, publicJwk, privateJwk });
  } catch {
    return fail('errors.unexpected');
  }
}

async function importRsaJwk(jwkOrString, usage) {
  const jwk = typeof jwkOrString === 'string' ? JSON.parse(jwkOrString) : jwkOrString;
  return globalThis.crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSA-OAEP', hash: 'SHA-256' },
    false,
    [usage]
  );
}

function validatePrimes(_, allValues = {}) {
  const p = parseBigIntStrict(allValues.p);
  const q = parseBigIntStrict(allValues.q);
  if (p === null || q === null || !isPrime(p) || !isPrime(q) || p === q) {
    return 'errors.rsa.primes';
  }
  return null;
}

export const cipher = {
  id: 'rsa',
  mode: 'crypt',
  fields: [
    {
      id: 'rsaMode',
      type: 'select',
      labelKey: 'fields.rsa.mode.label',
      helperKey: 'fields.rsa.mode.helper',
      default: 'learn',
      options: [
        { value: 'learn', labelKey: 'fields.rsa.mode.learn' },
        { value: 'real', labelKey: 'fields.rsa.mode.real' },
      ],
      advanced: false,
      validate: () => null,
    },
    {
      id: 'p',
      type: 'number',
      labelKey: 'fields.rsa.p.label',
      helperKey: 'fields.rsa.p.helper',
      default: 61,
      min: 2,
      max: 999999,
      advanced: false,
      validate: validatePrimes,
    },
    {
      id: 'q',
      type: 'number',
      labelKey: 'fields.rsa.q.label',
      helperKey: 'fields.rsa.q.helper',
      default: 53,
      min: 2,
      max: 999999,
      advanced: false,
      validate: validatePrimes,
    },
    {
      id: 'e',
      type: 'number',
      labelKey: 'fields.rsa.e.label',
      helperKey: 'fields.rsa.e.helper',
      default: 17,
      min: 3,
      max: 999999,
      advanced: false,
      validate: (value, allValues = {}) => {
        const res = generateLearnKeys(allValues.p, allValues.q, value);
        return res.ok ? null : res.errorKey;
      },
    },
  ],
  examples: [
    { text: 'Hi', params: { rsaMode: 'learn', p: 61, q: 53, e: 17 } },
    { text: 'A', params: { rsaMode: 'learn', p: 61, q: 53, e: 17 } },
  ],
  steps(text, params = {}) {
    const keyRes = generateLearnKeys(params.p ?? 61, params.q ?? 53, params.e ?? 17);
    if (!keyRes.ok) return [];
    const { n, e, d, steps } = keyRes.meta;
    const nBig = BigInt(n);
    const eBig = BigInt(e);
    const dBig = BigInt(d);
    const chars = Array.from(String(text ?? '')).slice(0, 8);
    const charSteps = chars
      .filter((ch) => BigInt(ch.codePointAt(0)) < nBig)
      .map((ch, idx) => {
        const m = BigInt(ch.codePointAt(0));
        const c = modPow(m, eBig, nBig);
        const recovered = modPow(c, dBig, nBig);
        return {
          id: `char-${idx}`,
          labelKey: 'rsaSteps.charEncrypt',
          char: ch,
          m: m.toString(),
          c: c.toString(),
          formula: `c = ${m}^${eBig} mod ${nBig} = ${c}  →  m = ${c}^${dBig} mod ${nBig} = ${recovered}`,
          value: c.toString(),
        };
      });
    return [...steps, ...charSteps];
  },
  async encrypt(text, params = {}) {
    try {
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');

      if (params.rsaMode === 'real') {
        if (!hasWebCrypto()) return fail('errors.common.noWebCrypto');
        const bytes = utf8Encode(input);
        if (bytes.length > CRYPTO_CONFIG.RSA_OAEP_MAX_BYTES) {
          return fail('errors.rsa.tooLong', {
            max: CRYPTO_CONFIG.RSA_OAEP_MAX_BYTES,
            actual: bytes.length,
          });
        }
        let publicKey;
        try {
          if (params.publicKeyObj) {
            publicKey = params.publicKeyObj;
          } else if (params.publicKeyJwk) {
            publicKey = await importRsaJwk(params.publicKeyJwk, 'encrypt');
          } else {
            return fail('errors.rsa.missingKey');
          }
        } catch {
          return fail('errors.rsa.invalidKey');
        }
        const encrypted = new Uint8Array(
          await globalThis.crypto.subtle.encrypt({ name: 'RSA-OAEP' }, publicKey, bytes)
        );
        const base64 = bytesToBase64(encrypted);
        const hex = bytesToHex(encrypted);
        return ok(base64, {
          mode: 'real',
          formats: { base64, hex },
        });
      }

      // Learn mode (BigInt per code point)
      if (input.length > CRYPTO_CONFIG.MAX_INPUT_LENGTH) {
        return fail('errors.common.maxLength', { max: CRYPTO_CONFIG.MAX_INPUT_LENGTH });
      }
      const keyRes = generateLearnKeys(params.p ?? 61, params.q ?? 53, params.e ?? 17);
      if (!keyRes.ok) return keyRes;

      const n = BigInt(keyRes.meta.n);
      const e = BigInt(keyRes.meta.e);
      const codePoints = Array.from(input).map((ch) => BigInt(ch.codePointAt(0)));
      for (const m of codePoints) {
        if (m >= n) return fail('errors.rsa.nTooSmall', { n: n.toString(), code: m.toString() });
      }

      const cipherNums = codePoints.map((m) => modPow(m, e, n).toString());
      return ok(cipherNums.join(' '), {
        mode: 'learn',
        ...keyRes.meta,
      });
    } catch {
      return fail('errors.unexpected');
    }
  },
  async decrypt(text, params = {}) {
    try {
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');

      if (params.rsaMode === 'real') {
        if (!hasWebCrypto()) return fail('errors.common.noWebCrypto');
        let privateKey;
        try {
          if (params.privateKeyObj) {
            privateKey = params.privateKeyObj;
          } else if (params.privateKeyJwk) {
            privateKey = await importRsaJwk(params.privateKeyJwk, 'decrypt');
          } else {
            return fail('errors.rsa.missingKey');
          }
        } catch {
          return fail('errors.rsa.invalidKey');
        }

        let ctBytes;
        try {
          ctBytes = decodeCipherBytes(input, 'auto');
        } catch {
          return fail('errors.common.invalidCiphertext');
        }

        let decrypted;
        try {
          decrypted = await globalThis.crypto.subtle.decrypt(
            { name: 'RSA-OAEP' },
            privateKey,
            ctBytes
          );
        } catch {
          return fail('errors.rsa.decryptFailed');
        }

        try {
          return ok(utf8Decode(new Uint8Array(decrypted)), { mode: 'real' });
        } catch {
          return fail('errors.rsa.decryptFailed');
        }
      }

      // Learn mode
      const keyRes = generateLearnKeys(params.p ?? 61, params.q ?? 53, params.e ?? 17);
      if (!keyRes.ok) return keyRes;

      const n = BigInt(keyRes.meta.n);
      const d = BigInt(keyRes.meta.d);
      const tokens = input.trim().split(/[\s,]+/).filter(Boolean);
      if (!tokens.length) return fail('errors.common.invalidCiphertext');

      const chars = [];
      for (const token of tokens) {
        const c = parseBigIntStrict(token);
        if (c === null || c < 0n || c >= n) {
          return fail('errors.common.invalidCiphertext');
        }
        const m = Number(modPow(c, d, n));
        if (!Number.isInteger(m) || m < 0 || m > 0x10ffff) {
          return fail('errors.common.invalidCiphertext');
        }
        chars.push(String.fromCodePoint(m));
      }
      return ok(chars.join(''), {
        mode: 'learn',
        ...keyRes.meta,
      });
    } catch {
      return fail('errors.unexpected');
    }
  },
};

export default cipher;
