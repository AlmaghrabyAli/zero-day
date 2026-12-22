import { ok, fail } from './helpers/errors.js';
import { indexToLetter, letterToIndex, normalizeLetters } from './helpers/text.js';
import { mod, modInverse } from './helpers/math.js';
import { CRYPTO_CONFIG } from './config.js';

function determinant(m) {
  const n = m.length;
  if (n === 2) {
    return mod(m[0][0] * m[1][1] - m[0][1] * m[1][0], 26);
  }
  const [a, b, c] = m[0];
  const [d, e, f] = m[1];
  const [g, h, i] = m[2];
  return mod(a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g), 26);
}

function invertMatrixMod26(m) {
  const det = determinant(m);
  const detInvBig = modInverse(BigInt(det), 26n);
  if (detInvBig === null) return null;
  const detInv = Number(detInvBig);
  const n = m.length;

  if (n === 2) {
    return [
      [mod(m[1][1] * detInv, 26), mod(-m[0][1] * detInv, 26)],
      [mod(-m[1][0] * detInv, 26), mod(m[0][0] * detInv, 26)],
    ];
  }

  const [a, b, c] = m[0];
  const [d, e, f] = m[1];
  const [g, h, i] = m[2];
  const cofactors = [
    [e * i - f * h, -(d * i - f * g), d * h - e * g],
    [-(b * i - c * h), a * i - c * g, -(a * h - b * g)],
    [b * f - c * e, -(a * f - c * d), a * e - b * d],
  ];

  // Transpose of cofactor matrix (adjugate) * detInv mod 26
  const inv = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let r = 0; r < 3; r += 1) {
    for (let col = 0; col < 3; col += 1) {
      inv[r][col] = mod(cofactors[col][r] * detInv, 26);
    }
  }
  return inv;
}

function parseMatrix(raw, size) {
  if (Array.isArray(raw) && raw.length === size && raw.every((row) => Array.isArray(row) && row.length === size)) {
    const m = raw.map((row) => row.map((v) => Number(v)));
    if (m.some((row) => row.some((v) => !Number.isFinite(v) || !Number.isInteger(v)))) return null;
    return m;
  }
  if (typeof raw === 'string') {
    const nums = raw
      .trim()
      .split(/[\s,;]+/)
      .filter(Boolean)
      .map(Number);
    if (nums.length !== size * size || nums.some((v) => !Number.isInteger(v))) return null;
    const m = [];
    for (let r = 0; r < size; r += 1) {
      m.push(nums.slice(r * size, r * size + size));
    }
    return m;
  }
  return null;
}

function validateMatrix(value, allValues = {}) {
  const size = Number(allValues.size ?? 2) === 3 ? 3 : 2;
  const matrix = parseMatrix(value, size);
  if (!matrix) return 'errors.hill.matrix';
  const det = determinant(matrix);
  if (modInverse(BigInt(det), 26n) === null) {
    return 'errors.hill.matrix';
  }
  return null;
}

export function normalizeHillText(text, blockSize) {
  let cleaned = normalizeLetters(text, false);
  while (cleaned.length % blockSize !== 0) {
    cleaned += 'X';
  }
  return cleaned;
}

function multiplyText(normalized, matrix) {
  const n = matrix.length;
  const out = [];
  for (let i = 0; i < normalized.length; i += n) {
    const vec = [];
    for (let k = 0; k < n; k += 1) {
      vec.push(letterToIndex(normalized[i + k]));
    }
    for (let r = 0; r < n; r += 1) {
      let sum = 0;
      for (let c = 0; c < n; c += 1) {
        sum += matrix[r][c] * vec[c];
      }
      out.push(indexToLetter(mod(sum, 26), true));
    }
  }
  return out.join('');
}

export function hillSteps(text, params = {}, decrypt = false) {
  const input = String(text ?? '');
  if (!input.length) return [];
  const size = Number(params.size ?? (Array.isArray(params.matrix) ? params.matrix.length : 2)) === 3 ? 3 : 2;
  const matrix = parseMatrix(params.matrix, size);
  if (!matrix) return [];
  const det = determinant(matrix);
  const detInvBig = modInverse(BigInt(det), 26n);
  if (detInvBig === null) return [];
  const detInv = Number(detInvBig);
  const inv = invertMatrixMod26(matrix);
  if (!inv) return [];

  const cleanedLetters = normalizeLetters(input, false);
  if (!cleanedLetters.length) return [];
  const normalized = decrypt
    ? cleanedLetters.slice(0, cleanedLetters.length - (cleanedLetters.length % size))
    : normalizeHillText(cleanedLetters, size);
  if (!normalized.length) return [];

  const activeMatrix = decrypt ? inv : matrix;
  const steps = [];

  if (decrypt) {
    steps.push({
      type: 'inverse',
      size,
      matrix,
      inverseMatrix: inv,
      activeMatrix,
      det,
      detInv,
      normalized,
      decrypt: true,
      outputSoFar: '',
      output: '',
    });
  } else if (normalized.length !== cleanedLetters.length) {
    steps.push({
      type: 'pad',
      size,
      matrix,
      activeMatrix,
      rawLetters: cleanedLetters,
      paddedCount: normalized.length - cleanedLetters.length,
      normalized,
      decrypt: false,
      outputSoFar: '',
      output: '',
    });
  }

  let outputSoFar = '';
  for (let i = 0; i < normalized.length; i += size) {
    const blockChars = normalized.slice(i, i + size).split('');
    const vec = blockChars.map((ch) => letterToIndex(ch));
    const rows = [];
    const outChars = [];
    for (let r = 0; r < size; r += 1) {
      const terms = [];
      let sum = 0;
      for (let c = 0; c < size; c += 1) {
        const coeff = activeMatrix[r][c];
        const val = vec[c];
        terms.push({ coeff, val, prod: coeff * val });
        sum += coeff * val;
      }
      const modVal = mod(sum, 26);
      const outCh = indexToLetter(modVal, true);
      rows.push({
        rowIndex: r,
        terms,
        expression: terms.map((t) => `${t.coeff}×${t.val}`).join(' + '),
        sum,
        modVal,
        outChar: outCh,
      });
      outChars.push(outCh);
    }
    outputSoFar += outChars.join('');
    steps.push({
      type: 'block',
      blockIndex: i / size,
      size,
      matrix,
      inverseMatrix: decrypt ? inv : null,
      activeMatrix,
      det,
      detInv,
      blockChars,
      vec,
      rows,
      outChars,
      decrypt,
      outputSoFar,
      output: outputSoFar,
    });
  }

  return steps;
}

export const cipher = {
  id: 'hill',
  mode: 'crypt',
  fields: [
    {
      id: 'size',
      type: 'select',
      labelKey: 'fields.hill.size.label',
      helperKey: 'fields.hill.size.helper',
      default: '2',
      options: [
        { value: '2', labelKey: 'fields.hill.size.two' },
        { value: '3', labelKey: 'fields.hill.size.three' },
      ],
      advanced: true,
      validate: () => null,
    },
    {
      id: 'matrix',
      type: 'matrix',
      labelKey: 'fields.hill.matrix.label',
      helperKey: 'fields.hill.matrix.helper',
      default: [
        [3, 3],
        [2, 5],
      ],
      advanced: false,
      validate: validateMatrix,
    },
  ],
  examples: [
    {
      text: 'HELP',
      params: {
        size: '2',
        matrix: [
          [3, 3],
          [2, 5],
        ],
      },
    },
    {
      text: 'ACT',
      params: {
        size: '3',
        matrix: [
          [6, 24, 1],
          [13, 16, 10],
          [20, 17, 15],
        ],
      },
    },
  ],
  steps(text, params = {}, decrypt = false) {
    return hillSteps(text, params, decrypt);
  },
  async encrypt(text, params = {}) {
    try {
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');
      if (input.length > CRYPTO_CONFIG.MAX_INPUT_LENGTH) {
        return fail('errors.common.maxLength', { max: CRYPTO_CONFIG.MAX_INPUT_LENGTH });
      }
      const size = Number(params.size ?? (Array.isArray(params.matrix) ? params.matrix.length : 2)) === 3 ? 3 : 2;
      const matrix = parseMatrix(params.matrix, size);
      if (!matrix || !invertMatrixMod26(matrix)) return fail('errors.hill.matrix');

      const cleanedLetters = normalizeLetters(input, false);
      if (!cleanedLetters.length) return fail('errors.hill.noLetters');
      const normalized = normalizeHillText(cleanedLetters, size);
      const output = multiplyText(normalized, matrix);
      return ok(output, {
        normalized,
        size,
        noteKey: 'notices.hillNormalized',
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
      const size = Number(params.size ?? (Array.isArray(params.matrix) ? params.matrix.length : 2)) === 3 ? 3 : 2;
      const matrix = parseMatrix(params.matrix, size);
      if (!matrix) return fail('errors.hill.matrix');
      const inv = invertMatrixMod26(matrix);
      if (!inv) return fail('errors.hill.matrix');

      const cleaned = normalizeLetters(input, false);
      if (!cleaned.length || cleaned.length % size !== 0) {
        return fail('errors.common.invalidCiphertext');
      }
      const output = multiplyText(cleaned, inv);
      return ok(output, {
        size,
        noteKey: 'notices.hillNormalized',
      });
    } catch {
      return fail('errors.unexpected');
    }
  },
};

export default cipher;
