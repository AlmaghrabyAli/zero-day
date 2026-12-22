import { ok, fail } from './helpers/errors.js';
import {
  isAsciiLetter,
  isUpperAscii,
  isOnlyAsciiLetters,
  indexToLetter,
  letterToIndex,
  toCodePoints,
} from './helpers/text.js';
import { mod } from './helpers/math.js';
import { CRYPTO_CONFIG } from './config.js';

function validateKey(value) {
  const key = String(value ?? '').trim();
  if (!key || !isOnlyAsciiLetters(key) || key.length > 32) {
    return 'errors.vigenere.key';
  }
  return null;
}

function transform(text, rawKey, decrypt = false) {
  const key = rawKey.trim().toUpperCase();
  const chars = toCodePoints(text);
  const out = [];
  let keyIdx = 0;

  for (const ch of chars) {
    if (isAsciiLetter(ch)) {
      const upper = isUpperAscii(ch);
      const kChar = key[keyIdx % key.length];
      const shift = letterToIndex(kChar);
      const delta = decrypt ? -shift : shift;
      const next = mod(letterToIndex(ch) + delta, 26);
      out.push(indexToLetter(next, upper));
      keyIdx += 1;
    } else {
      out.push(ch);
    }
  }
  return out.join('');
}

export function vigenereSteps(text, params = {}, decrypt = false) {
  const rawKey = String(params.key ?? 'LEMON').trim().toUpperCase();
  if (!rawKey || !isOnlyAsciiLetters(rawKey)) return [];
  const chars = toCodePoints(text ?? '');
  const steps = [];
  let keyIdx = 0;
  let index = 0;

  for (const ch of chars) {
    if (isAsciiLetter(ch)) {
      const upper = isUpperAscii(ch);
      const keyChar = rawKey[keyIdx % rawKey.length];
      const shift = letterToIndex(keyChar);
      const fromIndex = letterToIndex(ch);
      const toIndex = mod(fromIndex + (decrypt ? -shift : shift), 26);
      steps.push({
        index,
        char: ch,
        isLetter: true,
        keyChar,
        keyPos: keyIdx % rawKey.length,
        shift,
        fromIndex,
        toIndex,
        result: indexToLetter(toIndex, upper),
      });
      keyIdx += 1;
    } else {
      steps.push({
        index,
        char: ch,
        isLetter: false,
        keyChar: null,
        keyPos: -1,
        shift: 0,
        fromIndex: -1,
        toIndex: -1,
        result: ch,
      });
    }
    index += 1;
  }
  return steps;
}

export const cipher = {
  id: 'vigenere',
  mode: 'crypt',
  fields: [
    {
      id: 'key',
      type: 'text',
      labelKey: 'fields.vigenere.key.label',
      helperKey: 'fields.vigenere.key.helper',
      default: 'LEMON',
      advanced: false,
      validate: validateKey,
    },
  ],
  examples: [
    { text: 'ATTACKATDAWN', params: { key: 'LEMON' } },
    { text: 'Meet me under the clock at 10 PM.', params: { key: 'SPY' } },
  ],
  steps(text, params = {}, decrypt = false) {
    return vigenereSteps(text, params, decrypt);
  },
  async encrypt(text, params = {}) {
    try {
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');
      if (input.length > CRYPTO_CONFIG.MAX_INPUT_LENGTH) {
        return fail('errors.common.maxLength', { max: CRYPTO_CONFIG.MAX_INPUT_LENGTH });
      }
      const err = validateKey(params.key);
      if (err) return fail(err);
      return ok(transform(input, params.key, false), { key: params.key.trim().toUpperCase() });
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
      const err = validateKey(params.key);
      if (err) return fail(err);
      return ok(transform(input, params.key, true), { key: params.key.trim().toUpperCase() });
    } catch {
      return fail('errors.unexpected');
    }
  },
};

export default cipher;
