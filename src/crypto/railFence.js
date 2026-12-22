import { ok, fail } from './helpers/errors.js';
import { toCodePoints } from './helpers/text.js';
import { CRYPTO_CONFIG } from './config.js';

function validateRails(value, allValues = {}) {
  const str = String(value ?? '').trim();
  if (!/^-?\d+$/.test(str)) return 'errors.railFence.rails';
  const rails = Number(str);
  if (!Number.isInteger(rails) || rails < 2 || rails > 10) {
    return 'errors.railFence.rails';
  }
  const text = allValues.text;
  if (typeof text === 'string' && text.length > 0) {
    const len = toCodePoints(text).length;
    if (rails > len) return 'errors.railFence.rails';
  }
  return null;
}

function buildZigzagPattern(length, rails) {
  const pattern = new Array(length);
  let rail = 0;
  let direction = 1;
  for (let i = 0; i < length; i += 1) {
    pattern[i] = rail;
    if (rail === 0) direction = 1;
    else if (rail === rails - 1) direction = -1;
    rail += direction;
  }
  return pattern;
}

function encryptRailFence(text, rails) {
  const chars = toCodePoints(text);
  const rows = Array.from({ length: rails }, () => []);
  const pattern = buildZigzagPattern(chars.length, rails);
  for (let i = 0; i < chars.length; i += 1) {
    rows[pattern[i]].push(chars[i]);
  }
  return rows.flat().join('');
}

function decryptRailFence(text, rails) {
  const chars = toCodePoints(text);
  const pattern = buildZigzagPattern(chars.length, rails);
  const counts = new Array(rails).fill(0);
  for (const r of pattern) counts[r] += 1;

  const rows = Array.from({ length: rails }, () => []);
  let cursor = 0;
  for (let r = 0; r < rails; r += 1) {
    rows[r] = chars.slice(cursor, cursor + counts[r]);
    cursor += counts[r];
  }

  const rowPointers = new Array(rails).fill(0);
  const out = new Array(chars.length);
  for (let i = 0; i < chars.length; i += 1) {
    const r = pattern[i];
    out[i] = rows[r][rowPointers[r]];
    rowPointers[r] += 1;
  }
  return out.join('');
}

export function railFenceSteps(text, params = {}, decrypt = false) {
  const input = String(text ?? '');
  if (!input.length) return [];
  const err = validateRails(params.rails ?? 3, { text: input });
  if (err) return [];

  const rails = Number(params.rails ?? 3);
  const chars = toCodePoints(input);
  const pattern = buildZigzagPattern(chars.length, rails);
  const steps = [];

  if (!decrypt) {
    // Phase 1: place each char on its zigzag rail
    for (let i = 0; i < chars.length; i += 1) {
      const cells = Array.from({ length: i + 1 }, (_, k) => ({
        col: k,
        rail: pattern[k],
        char: chars[k],
      }));
      steps.push({
        phase: 'place',
        decrypt: false,
        rails,
        totalCols: chars.length,
        activeCol: i,
        activeRail: pattern[i],
        char: chars[i],
        pattern,
        cells,
        outputSoFar: '',
        output: '',
      });
    }
    // Phase 2: read row by row
    const allCells = chars.map((ch, k) => ({ col: k, rail: pattern[k], char: ch }));
    let outputSoFar = '';
    for (let r = 0; r < rails; r += 1) {
      const rowChars = allCells.filter((c) => c.rail === r).map((c) => c.char);
      outputSoFar += rowChars.join('');
      steps.push({
        phase: 'readRow',
        decrypt: false,
        rails,
        totalCols: chars.length,
        activeCol: -1,
        activeRail: r,
        rowChars,
        pattern,
        cells: allCells,
        outputSoFar,
        output: outputSoFar,
      });
    }
    return steps;
  }

  // Decrypt mode:
  // Phase 1: mark zigzag positions
  const counts = new Array(rails).fill(0);
  for (const r of pattern) counts[r] += 1;

  const marked = chars.map((_, k) => ({ col: k, rail: pattern[k], char: '·' }));
  steps.push({
    phase: 'markPattern',
    decrypt: true,
    rails,
    totalCols: chars.length,
    activeCol: -1,
    activeRail: -1,
    pattern,
    cells: marked,
    outputSoFar: '',
    output: '',
  });

  // Phase 2: fill rows in order with ciphertext characters
  const rows = Array.from({ length: rails }, () => []);
  const filledGrid = chars.map((_, k) => ({ col: k, rail: pattern[k], char: '·' }));
  let cursor = 0;
  for (let r = 0; r < rails; r += 1) {
    const slice = chars.slice(cursor, cursor + counts[r]);
    rows[r] = slice;
    let idxInRow = 0;
    for (let k = 0; k < chars.length; k += 1) {
      if (pattern[k] === r) {
        filledGrid[k] = { col: k, rail: r, char: slice[idxInRow] };
        idxInRow += 1;
      }
    }
    cursor += counts[r];
    steps.push({
      phase: 'fillRow',
      decrypt: true,
      rails,
      totalCols: chars.length,
      activeCol: -1,
      activeRail: r,
      rowChars: slice,
      pattern,
      cells: filledGrid.map((c) => ({ ...c })),
      outputSoFar: '',
      output: '',
    });
  }

  // Phase 3: read in zigzag order
  const rowPointers = new Array(rails).fill(0);
  let outputSoFar = '';
  for (let i = 0; i < chars.length; i += 1) {
    const r = pattern[i];
    const ch = rows[r][rowPointers[r]];
    rowPointers[r] += 1;
    outputSoFar += ch;
    steps.push({
      phase: 'readZigzag',
      decrypt: true,
      rails,
      totalCols: chars.length,
      activeCol: i,
      activeRail: r,
      char: ch,
      pattern,
      cells: filledGrid.map((c) => ({ ...c })),
      outputSoFar,
      output: outputSoFar,
    });
  }

  return steps;
}

export const cipher = {
  id: 'rail-fence',
  mode: 'crypt',
  fields: [
    {
      id: 'rails',
      type: 'number',
      labelKey: 'fields.railFence.rails.label',
      helperKey: 'fields.railFence.rails.helper',
      default: 3,
      min: 2,
      max: 10,
      advanced: false,
      validate: validateRails,
    },
  ],
  examples: [
    { text: 'WEAREDISCOVEREDFLEEATONCE', params: { rails: 3 } },
    { text: 'The vault opens at midnight! 🔐', params: { rails: 4 } },
  ],
  steps(text, params = {}, decrypt = false) {
    return railFenceSteps(text, params, decrypt);
  },
  async encrypt(text, params = {}) {
    try {
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');
      if (input.length > CRYPTO_CONFIG.MAX_INPUT_LENGTH) {
        return fail('errors.common.maxLength', { max: CRYPTO_CONFIG.MAX_INPUT_LENGTH });
      }
      const err = validateRails(params.rails ?? 3, { text: input });
      if (err) return fail(err);
      const rails = Number(params.rails ?? 3);
      return ok(encryptRailFence(input, rails), { rails });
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
      const err = validateRails(params.rails ?? 3, { text: input });
      if (err) return fail(err);
      const rails = Number(params.rails ?? 3);
      return ok(decryptRailFence(input, rails), { rails });
    } catch {
      return fail('errors.unexpected');
    }
  },
};

export default cipher;
