import { ok, fail } from './helpers/errors.js';
import { indexToLetter, isOnlyAsciiLetters, letterToIndex, normalizeLetters } from './helpers/text.js';
import { mod } from './helpers/math.js';
import { randomInt } from './helpers/random.js';
import { CRYPTO_CONFIG } from './config.js';

/**
 * Generate a cryptographically random A-Z key of the given length.
 * @param {number} length
 * @returns {string}
 */
export function generateOtpKey(length) {
  const out = [];
  for (let i = 0; i < length; i += 1) {
    out.push(indexToLetter(randomInt(26), true));
  }
  return out.join('');
}

function validateKey(value, allValues = {}) {
  const key = String(value ?? '').trim();
  // On encrypt, empty key is allowed because a fresh secure key is generated automatically
  if (!key && allValues.operation !== 'decrypt') return null;
  if (!key || !isOnlyAsciiLetters(key)) return 'errors.otp.key';
  if (typeof allValues.text === 'string' && allValues.text.length > 0) {
    const textLen = normalizeLetters(allValues.text, false).length;
    if (textLen > 0 && key.length !== textLen) return 'errors.otp.key';
  }
  return null;
}

function applyOtp(cleanedText, key, decrypt = false) {
  const out = [];
  for (let i = 0; i < cleanedText.length; i += 1) {
    const p = letterToIndex(cleanedText[i]);
    const k = letterToIndex(key[i]);
    out.push(indexToLetter(mod(decrypt ? p - k : p + k, 26), true));
  }
  return out.join('');
}

export function otpSteps(text, params = {}, decrypt = false) {
  const input = String(text ?? '');
  if (!input.length) return [];
  const cleaned = normalizeLetters(input, false);
  if (!cleaned.length) return [];
  const key = String(params.key ?? '').trim().toUpperCase();
  if (!key || !isOnlyAsciiLetters(key) || key.length !== cleaned.length) return [];

  const steps = [];
  let outputSoFar = '';
  for (let i = 0; i < cleaned.length; i += 1) {
    const plainChar = cleaned[i];
    const keyChar = key[i];
    const pNum = letterToIndex(plainChar);
    const kNum = letterToIndex(keyChar);
    const rawSum = decrypt ? pNum - kNum : pNum + kNum;
    const modNum = mod(rawSum, 26);
    const resultChar = indexToLetter(modNum, true);
    outputSoFar += resultChar;
    steps.push({
      index: i,
      plainChar,
      pNum,
      keyChar,
      kNum,
      rawSum,
      modNum,
      resultChar,
      decrypt,
      outputSoFar,
      output: outputSoFar,
    });
  }
  return steps;
}

export const cipher = {
  id: 'one-time-pad',
  mode: 'crypt',
  fields: [
    {
      id: 'key',
      type: 'text',
      labelKey: 'fields.otp.key.label',
      helperKey: 'fields.otp.key.helper',
      default: '',
      advanced: false,
      validate: validateKey,
    },
  ],
  examples: [
    { text: 'HELLO', params: { key: 'XMCKL' } },
  ],
  steps(text, params = {}, decrypt = false) {
    return otpSteps(text, params, decrypt);
  },
  async encrypt(text, params = {}) {
    try {
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');
      if (input.length > CRYPTO_CONFIG.MAX_INPUT_LENGTH) {
        return fail('errors.common.maxLength', { max: CRYPTO_CONFIG.MAX_INPUT_LENGTH });
      }
      const cleaned = normalizeLetters(input, false);
      if (!cleaned.length) return fail('errors.otp.noLetters');

      let key = String(params.key ?? '').trim().toUpperCase();
      let generated = false;
      if (!key) {
        key = generateOtpKey(cleaned.length);
        generated = true;
      } else {
        if (!isOnlyAsciiLetters(key) || key.length !== cleaned.length) {
          return fail('errors.otp.key');
        }
      }

      const output = applyOtp(cleaned, key, false);
      return ok(output, {
        key,
        generated,
        noteKey: 'notices.otpNeverReuse',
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
      const cleaned = normalizeLetters(input, false);
      if (!cleaned.length) return fail('errors.otp.noLetters');

      const key = String(params.key ?? '').trim().toUpperCase();
      if (!key || !isOnlyAsciiLetters(key) || key.length !== cleaned.length) {
        return fail('errors.otp.key');
      }

      const output = applyOtp(cleaned, key, true);
      return ok(output, { key, noteKey: 'notices.otpNeverReuse' });
    } catch {
      return fail('errors.unexpected');
    }
  },
};

export default cipher;
