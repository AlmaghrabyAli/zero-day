import { ok, fail } from './helpers/errors.js';
import { toCodePoints } from './helpers/text.js';
import { CRYPTO_CONFIG } from './config.js';

export function validateKey(value, allValues = {}) {
  const raw = String(value ?? '').trim();
  if (!/^[A-Za-z]{2,20}$/.test(raw)) {
    return 'errors.rowColumn.key';
  }
  const text = allValues.text;
  if (typeof text === 'string' && text.length > 0) {
    const textLen = toCodePoints(text).length;
    if (raw.length > textLen) {
      return 'errors.rowColumn.keyLongerThanText';
    }
  }
  return null;
}

/**
 * Compute column read order from a keyword using alphabetical order (ties broken left to right).
 * Example: "CADB" -> letters ['C','A','D','B'], order [1,3,0,2], ranks [3,1,4,2].
 * @param {string} key
 */
export function computeColumnOrder(key) {
  const letters = String(key ?? '').trim().toUpperCase().split('');
  const tagged = letters.map((ch, idx) => ({ ch, idx }));
  tagged.sort((a, b) => {
    if (a.ch < b.ch) return -1;
    if (a.ch > b.ch) return 1;
    return a.idx - b.idx;
  });
  const order = tagged.map((t) => t.idx);
  const ranks = new Array(letters.length);
  tagged.forEach((t, rankIdx) => {
    ranks[t.idx] = rankIdx + 1;
  });
  return { letters, order, ranks };
}

function getColumnLengths(totalLen, cols) {
  const base = Math.floor(totalLen / cols);
  const rem = totalLen % cols;
  return Array.from({ length: cols }, (_, c) => base + (c < rem ? 1 : 0));
}

function encryptRowColumn(text, key) {
  const chars = toCodePoints(text);
  const { order } = computeColumnOrder(key);
  const cols = order.length;
  const rows = Math.ceil(chars.length / cols);
  let out = '';
  for (const colIdx of order) {
    for (let r = 0; r < rows; r += 1) {
      const pos = r * cols + colIdx;
      if (pos < chars.length) {
        out += chars[pos];
      }
    }
  }
  return out;
}

function decryptRowColumn(text, key) {
  const chars = toCodePoints(text);
  const { order } = computeColumnOrder(key);
  const cols = order.length;
  const rows = Math.ceil(chars.length / cols);
  const colLengths = getColumnLengths(chars.length, cols);

  const columns = Array.from({ length: cols }, () => []);
  let cursor = 0;
  for (const colIdx of order) {
    const len = colLengths[colIdx];
    columns[colIdx] = chars.slice(cursor, cursor + len);
    cursor += len;
  }

  let out = '';
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (r < columns[c].length) {
        out += columns[c][r];
      }
    }
  }
  return out;
}

/**
 * Generate real step-by-step data for Row-Column Transposition.
 * Final step output equals real encrypt/decrypt output.
 */
export function rowColumnSteps(text, params = {}, decrypt = false) {
  const input = String(text ?? '');
  if (!input.length) return [];
  const key = String(params.key ?? '').trim();
  const err = validateKey(key, { text: input });
  if (err) return [];

  const chars = toCodePoints(input);
  const { letters, order, ranks } = computeColumnOrder(key);
  const cols = letters.length;
  const rows = Math.ceil(chars.length / cols);
  const colLengths = getColumnLengths(chars.length, cols);
  const steps = [];

  if (!decrypt) {
    // Phase 1: fill grid row by row (no padding)
    const grid = Array.from({ length: rows }, () => new Array(cols).fill(null));
    for (let r = 0; r < rows; r += 1) {
      const rowChars = [];
      for (let c = 0; c < cols; c += 1) {
        const pos = r * cols + c;
        if (pos < chars.length) {
          grid[r][c] = chars[pos];
          rowChars.push(chars[pos]);
        }
      }
      steps.push({
        phase: 'fillRow',
        decrypt: false,
        cols,
        rows,
        totalLen: chars.length,
        letters,
        ranks,
        order,
        colLengths,
        activeRow: r,
        activeCol: -1,
        activeRank: -1,
        rowChars,
        colChars: [],
        grid: grid.map((row) => [...row]),
        outputSoFar: '',
        output: '',
      });
    }

    // Phase 2: read columns in key alphabetical order
    let outputSoFar = '';
    for (let rankIdx = 0; rankIdx < order.length; rankIdx += 1) {
      const colIdx = order[rankIdx];
      const colChars = [];
      for (let r = 0; r < rows; r += 1) {
        if (grid[r][colIdx] !== null) {
          colChars.push(grid[r][colIdx]);
        }
      }
      outputSoFar += colChars.join('');
      steps.push({
        phase: 'readCol',
        decrypt: false,
        cols,
        rows,
        totalLen: chars.length,
        letters,
        ranks,
        order,
        colLengths,
        activeRow: -1,
        activeCol: colIdx,
        activeRank: rankIdx + 1,
        activeKeyLetter: letters[colIdx],
        rowChars: [],
        colChars,
        grid: grid.map((row) => [...row]),
        outputSoFar,
        output: outputSoFar,
      });
    }
    return steps;
  }

  // Decrypt mode:
  // Phase 1: fill columns in key order using computed column lengths
  const grid = Array.from({ length: rows }, () => new Array(cols).fill(null));
  let cursor = 0;
  for (let rankIdx = 0; rankIdx < order.length; rankIdx += 1) {
    const colIdx = order[rankIdx];
    const len = colLengths[colIdx];
    const slice = chars.slice(cursor, cursor + len);
    cursor += len;
    for (let r = 0; r < len; r += 1) {
      grid[r][colIdx] = slice[r];
    }
    steps.push({
      phase: 'fillCol',
      decrypt: true,
      cols,
      rows,
      totalLen: chars.length,
      letters,
      ranks,
      order,
      colLengths,
      activeRow: -1,
      activeCol: colIdx,
      activeRank: rankIdx + 1,
      activeKeyLetter: letters[colIdx],
      rowChars: [],
      colChars: slice,
      grid: grid.map((row) => [...row]),
      outputSoFar: '',
      output: '',
    });
  }

  // Phase 2: read row by row
  let outputSoFar = '';
  for (let r = 0; r < rows; r += 1) {
    const rowChars = [];
    for (let c = 0; c < cols; c += 1) {
      if (grid[r][c] !== null) {
        rowChars.push(grid[r][c]);
      }
    }
    outputSoFar += rowChars.join('');
    steps.push({
      phase: 'readRow',
      decrypt: true,
      cols,
      rows,
      totalLen: chars.length,
      letters,
      ranks,
      order,
      colLengths,
      activeRow: r,
      activeCol: -1,
      activeRank: -1,
      rowChars,
      colChars: [],
      grid: grid.map((row) => [...row]),
      outputSoFar,
      output: outputSoFar,
    });
  }

  return steps;
}

export const cipher = {
  id: 'row-column',
  mode: 'crypt',
  fields: [
    {
      id: 'key',
      type: 'text',
      labelKey: 'fields.rowColumn.key.label',
      helperKey: 'fields.rowColumn.key.helper',
      default: 'CADB',
      advanced: false,
      validate: validateKey,
    },
  ],
  examples: [
    { text: 'ATTACKATDAWN', params: { key: 'CADB' } },
    { text: 'WEAREDISCOVEREDFLEEATONCE', params: { key: 'ZEBRAS' } },
    { text: 'Hello World', params: { key: 'KEY' } },
  ],
  steps(text, params = {}, decrypt = false) {
    return rowColumnSteps(text, params, decrypt);
  },
  async encrypt(text, params = {}) {
    try {
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');
      if (input.length > CRYPTO_CONFIG.MAX_INPUT_LENGTH) {
        return fail('errors.common.maxLength', { max: CRYPTO_CONFIG.MAX_INPUT_LENGTH });
      }
      const key = String(params.key ?? '').trim();
      const err = validateKey(key, { text: input });
      if (err) return fail(err);
      return ok(encryptRowColumn(input, key), {
        key: key.toUpperCase(),
        order: computeColumnOrder(key).ranks.join(' '),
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
      const key = String(params.key ?? '').trim();
      const err = validateKey(key, { text: input });
      if (err) return fail(err);
      return ok(decryptRowColumn(input, key), {
        key: key.toUpperCase(),
        order: computeColumnOrder(key).ranks.join(' '),
      });
    } catch {
      return fail('errors.unexpected');
    }
  },
};

export default cipher;
