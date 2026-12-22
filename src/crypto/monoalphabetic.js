import { ok, fail } from './helpers/errors.js';
import {
  isAsciiLetter,
  isUpperAscii,
  letterToIndex,
  toCodePoints,
} from './helpers/text.js';
import { randomInt } from './helpers/random.js';
import { CRYPTO_CONFIG } from './config.js';

export const STANDARD_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Derive a 26-letter substitution alphabet from a keyword.
 * Removes duplicate letters preserving first occurrence, then appends remaining A-Z in order.
 * @param {string} keyword
 * @returns {string}
 */
export function deriveAlphabetFromKeyword(keyword) {
  const upper = String(keyword ?? '').trim().toUpperCase();
  const seen = new Set();
  const out = [];
  for (const ch of upper) {
    if (isAsciiLetter(ch) && !seen.has(ch)) {
      seen.add(ch);
      out.push(ch);
    }
  }
  for (const ch of STANDARD_ALPHABET) {
    if (!seen.has(ch)) {
      seen.add(ch);
      out.push(ch);
    }
  }
  return out.join('');
}

/**
 * Generate a cryptographically secure random permutation of A-Z using unbiased Fisher-Yates.
 * Uses Web Crypto API via randomInt (rejection sampling). Never uses Math.random.
 * @returns {string}
 */
export function generateRandomAlphabet() {
  const arr = STANDARD_ALPHABET.split('');
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr.join('');
}

export function validateCustomAlphabet(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return null; // optional override
  if (!/^[A-Za-z]{26}$/.test(raw)) {
    return 'errors.monoalphabetic.customAlphabet';
  }
  const unique = new Set(raw.toUpperCase().split(''));
  if (unique.size !== 26) {
    return 'errors.monoalphabetic.customAlphabet';
  }
  return null;
}

export function validateKeyword(value, allValues = {}) {
  const custom = String(allValues.customAlphabet ?? '').trim();
  if (custom.length > 0) return null; // custom alphabet overrides keyword
  const raw = String(value ?? '').trim();
  if (!/^[A-Za-z]{1,26}$/.test(raw)) {
    return 'errors.monoalphabetic.keyword';
  }
  return null;
}

/**
 * Resolve the active 26-letter substitution alphabet from params.
 * @param {{ keyword?: string, customAlphabet?: string }} params
 * @returns {{ ok: true, alphabet: string, source: 'custom' | 'keyword' } | { ok: false, errorKey: string }}
 */
export function resolveSubstitutionAlphabet(params = {}) {
  const customRaw = String(params.customAlphabet ?? '').trim();
  if (customRaw.length > 0) {
    const customErr = validateCustomAlphabet(customRaw);
    if (customErr) return fail(customErr);
    return { ok: true, alphabet: customRaw.toUpperCase(), source: 'custom' };
  }
  const keywordRaw = String(params.keyword ?? '').trim();
  const keyErr = validateKeyword(keywordRaw, params);
  if (keyErr) return fail(keyErr);
  return { ok: true, alphabet: deriveAlphabetFromKeyword(keywordRaw), source: 'keyword' };
}

function transformMonoalphabetic(text, subAlphabet, decrypt = false) {
  const chars = toCodePoints(text);
  const reverseMap = new Map();
  if (decrypt) {
    for (let i = 0; i < 26; i += 1) {
      reverseMap.set(subAlphabet[i], STANDARD_ALPHABET[i]);
    }
  }
  const out = new Array(chars.length);
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (!isAsciiLetter(ch)) {
      out[i] = ch;
      continue;
    }
    const upper = isUpperAscii(ch);
    const mapped = decrypt
      ? reverseMap.get(ch.toUpperCase())
      : subAlphabet[letterToIndex(ch)];
    out[i] = upper ? mapped : mapped.toLowerCase();
  }
  return out.join('');
}

/**
 * Generate real step-by-step data for Monoalphabetic Substitution.
 * The final step's outputSoFar strictly equals the real encrypt/decrypt output.
 */
export function monoalphabeticSteps(text, params = {}, decrypt = false) {
  const input = String(text ?? '');
  if (!input.length) return [];
  const resolved = resolveSubstitutionAlphabet(params);
  if (!resolved.ok) return [];

  const subAlphabet = resolved.alphabet;
  const fromAlphabet = decrypt ? subAlphabet : STANDARD_ALPHABET;
  const toAlphabet = decrypt ? STANDARD_ALPHABET : subAlphabet;
  const reverseIndex = new Map();
  for (let i = 0; i < 26; i += 1) {
    reverseIndex.set(fromAlphabet[i], i);
  }

  const chars = toCodePoints(input);
  const steps = [];
  let outputSoFar = '';

  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (!isAsciiLetter(ch)) {
      outputSoFar += ch;
      steps.push({
        index: i,
        char: ch,
        isLetter: false,
        upper: false,
        plainChar: ch,
        result: ch,
        resultUpper: ch,
        fromIndex: -1,
        toIndex: -1,
        alphabet: subAlphabet,
        source: resolved.source,
        decrypt,
        outputSoFar,
        output: outputSoFar,
      });
      continue;
    }

    const upper = isUpperAscii(ch);
    const upperCh = ch.toUpperCase();
    const mapPos = reverseIndex.get(upperCh);
    const mappedUpper = toAlphabet[mapPos];
    const result = upper ? mappedUpper : mappedUpper.toLowerCase();
    outputSoFar += result;

    steps.push({
      index: i,
      char: ch,
      isLetter: true,
      upper,
      plainChar: upperCh,
      result,
      resultUpper: mappedUpper,
      fromIndex: mapPos,
      toIndex: mapPos,
      alphabet: subAlphabet,
      source: resolved.source,
      decrypt,
      outputSoFar,
      output: outputSoFar,
    });
  }

  return steps;
}

export const cipher = {
  id: 'monoalphabetic',
  mode: 'crypt',
  fields: [
    {
      id: 'keyword',
      type: 'text',
      labelKey: 'fields.monoalphabetic.keyword.label',
      helperKey: 'fields.monoalphabetic.keyword.helper',
      default: 'ZEBRAS',
      advanced: false,
      validate: validateKeyword,
    },
    {
      id: 'customAlphabet',
      type: 'text',
      labelKey: 'fields.monoalphabetic.customAlphabet.label',
      helperKey: 'fields.monoalphabetic.customAlphabet.helper',
      default: '',
      advanced: true,
      validate: validateCustomAlphabet,
    },
  ],
  examples: [
    {
      text: 'flee at once. we are discovered!',
      params: { keyword: 'ZEBRAS', customAlphabet: '' },
    },
    {
      text: 'Hello World',
      params: { keyword: 'ZEBRAS', customAlphabet: 'QWERTYUIOPASDFGHJKLZXCVBNM' },
    },
  ],
  steps(text, params = {}, decrypt = false) {
    return monoalphabeticSteps(text, params, decrypt);
  },
  async encrypt(text, params = {}) {
    try {
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');
      if (input.length > CRYPTO_CONFIG.MAX_INPUT_LENGTH) {
        return fail('errors.common.maxLength', { max: CRYPTO_CONFIG.MAX_INPUT_LENGTH });
      }
      const resolved = resolveSubstitutionAlphabet(params);
      if (!resolved.ok) return resolved;
      return ok(transformMonoalphabetic(input, resolved.alphabet, false), {
        alphabet: resolved.alphabet,
        source: resolved.source,
      });
    } catch {
      return fail('errors.unexpected');
    }
  },
  async decrypt(text, params = {}) {
    try {
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');
      if (input.length > CRYPTO_CONFIG.MAX_INPUT_LENGTH) {
        return fail('errors.common.maxLength', { max: CRYPTO_CONFIG.MAX_INPUT_LENGTH });
      }
      const resolved = resolveSubstitutionAlphabet(params);
      if (!resolved.ok) return resolved;
      return ok(transformMonoalphabetic(input, resolved.alphabet, true), {
        alphabet: resolved.alphabet,
        source: resolved.source,
      });
    } catch {
      return fail('errors.unexpected');
    }
  },
};

export default cipher;
