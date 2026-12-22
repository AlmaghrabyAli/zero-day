import { ok, fail } from './helpers/errors.js';
import { isAsciiLetter, isUpperAscii, indexToLetter, letterToIndex, toCodePoints } from './helpers/text.js';
import { mod } from './helpers/math.js';
import { CRYPTO_CONFIG } from './config.js';

function validateShift(value) {
  const str = String(value ?? '').trim();
  if (!/^-?\d+$/.test(str)) return 'errors.caesar.shift';
  const n = Number(str);
  if (!Number.isInteger(n) || n < 1 || n > 25) return 'errors.caesar.shift';
  return null;
}

function transform(text, shift, decrypt = false) {
  const delta = decrypt ? -shift : shift;
  const chars = toCodePoints(text);
  const out = [];
  for (const ch of chars) {
    if (isAsciiLetter(ch)) {
      const upper = isUpperAscii(ch);
      const next = mod(letterToIndex(ch) + delta, 26);
      out.push(indexToLetter(next, upper));
    } else {
      out.push(ch);
    }
  }
  return out.join('');
}

export function caesarSteps(text, params = {}, decrypt = false) {
  const shift = Number(params.shift ?? 3);
  const delta = decrypt ? -shift : shift;
  const chars = toCodePoints(text ?? '');
  const steps = [];
  let index = 0;

  for (const ch of chars) {
    if (isAsciiLetter(ch)) {
      const upper = isUpperAscii(ch);
      const fromIndex = letterToIndex(ch);
      const toIndex = mod(fromIndex + delta, 26);
      const result = indexToLetter(toIndex, upper);
      steps.push({
        index,
        char: ch,
        isLetter: true,
        fromIndex,
        toIndex,
        shift: decrypt ? -shift : shift,
        result,
        wrapped: decrypt ? fromIndex - shift < 0 : fromIndex + shift >= 26,
      });
    } else {
      steps.push({
        index,
        char: ch,
        isLetter: false,
        fromIndex: -1,
        toIndex: -1,
        shift: 0,
        result: ch,
        wrapped: false,
      });
    }
    index += 1;
  }
  return steps;
}

export const cipher = {
  id: 'caesar',
  mode: 'crypt',
  fields: [
    {
      id: 'shift',
      type: 'number',
      labelKey: 'fields.caesar.shift.label',
      helperKey: 'fields.caesar.shift.helper',
      default: 3,
      min: 1,
      max: 25,
      advanced: false,
      validate: validateShift,
    },
  ],
  examples: [
    { text: 'HELLO', params: { shift: 3 } },
    { text: 'Attack at dawn! Meet at 09:00.', params: { shift: 7 } },
    { text: 'Hello مرحبا World!', params: { shift: 5 } },
  ],
  steps(text, params = {}, decrypt = false) {
    return caesarSteps(text, params, decrypt);
  },
  async encrypt(text, params = {}) {
    try {
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');
      if (input.length > CRYPTO_CONFIG.MAX_INPUT_LENGTH) {
        return fail('errors.common.maxLength', { max: CRYPTO_CONFIG.MAX_INPUT_LENGTH });
      }
      const err = validateShift(params.shift ?? 3);
      if (err) return fail(err);
      const shift = Number(params.shift ?? 3);
      return ok(transform(input, shift, false), { shift });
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
      const err = validateShift(params.shift ?? 3);
      if (err) return fail(err);
      const shift = Number(params.shift ?? 3);
      return ok(transform(input, shift, true), { shift });
    } catch {
      return fail('errors.unexpected');
    }
  },
};

export default cipher;
