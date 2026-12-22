import { ok, fail } from './helpers/errors.js';
import { normalizeLetters } from './helpers/text.js';
import { mod } from './helpers/math.js';
import { CRYPTO_CONFIG } from './config.js';

const ALPHABET_NO_J = 'ABCDEFGHIKLMNOPQRSTUVWXYZ';

function validateKey(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return 'errors.playfair.key';
  if (!/^[A-Za-z\s]+$/.test(raw)) return 'errors.playfair.key';
  const cleaned = normalizeLetters(raw, true);
  if (cleaned.length < 1) return 'errors.playfair.key';
  const unique = new Set(cleaned);
  if (unique.size > 25) return 'errors.playfair.key';
  return null;
}

export function buildPlayfairGrid(key) {
  const cleaned = normalizeLetters(key, true);
  const seen = new Set();
  const letters = [];

  for (const ch of cleaned + ALPHABET_NO_J) {
    if (!seen.has(ch) && ALPHABET_NO_J.includes(ch)) {
      seen.add(ch);
      letters.push(ch);
    }
  }

  const grid = [];
  const positions = new Map();
  for (let r = 0; r < 5; r += 1) {
    const row = [];
    for (let c = 0; c < 5; c += 1) {
      const ch = letters[r * 5 + c];
      row.push(ch);
      positions.set(ch, { r, c });
    }
    grid.push(row);
  }
  return { grid, positions };
}

/**
 * Normalize plaintext for Playfair encryption (uppercase A-Z, J->I,
 * double letters in a digraph separated by X, odd length padded with X).
 */
export function normalizePlayfairText(text) {
  const cleaned = normalizeLetters(text, true);
  const out = [];
  let i = 0;
  while (i < cleaned.length) {
    const a = cleaned[i];
    const b = cleaned[i + 1];
    if (!b) {
      out.push(a, 'X');
      i += 1;
    } else if (a === b) {
      out.push(a, 'X');
      i += 1;
    } else {
      out.push(a, b);
      i += 2;
    }
  }
  return out.join('');
}

function processDigraphs(normalized, grid, positions, decrypt = false) {
  const shift = decrypt ? -1 : 1;
  const out = [];
  for (let i = 0; i < normalized.length; i += 2) {
    const a = normalized[i];
    const b = normalized[i + 1];
    const pa = positions.get(a);
    const pb = positions.get(b);
    if (!pa || !pb) continue;

    if (pa.r === pb.r) {
      out.push(grid[pa.r][mod(pa.c + shift, 5)], grid[pb.r][mod(pb.c + shift, 5)]);
    } else if (pa.c === pb.c) {
      out.push(grid[mod(pa.r + shift, 5)][pa.c], grid[mod(pb.r + shift, 5)][pb.c]);
    } else {
      out.push(grid[pa.r][pb.c], grid[pb.r][pa.c]);
    }
  }
  return out.join('');
}

export function playfairSteps(text, params = {}, decrypt = false) {
  const input = String(text ?? '');
  if (!input.length) return [];
  const err = validateKey(params.key);
  if (err) return [];

  const cleanedKey = normalizeLetters(params.key, true);
  const { grid, positions } = buildPlayfairGrid(params.key);
  const rawLetters = normalizeLetters(input, true);
  if (!rawLetters.length) return [];

  const shift = decrypt ? -1 : 1;
  const normalized = decrypt
    ? rawLetters.slice(0, rawLetters.length - (rawLetters.length % 2))
    : normalizePlayfairText(input);
  if (!normalized.length) return [];

  const steps = [];

  // Step 1: Build 5x5 key grid
  const uniqueKeyLetters = [];
  const seenKey = new Set();
  for (const ch of cleanedKey) {
    if (!seenKey.has(ch) && ALPHABET_NO_J.includes(ch)) {
      seenKey.add(ch);
      uniqueKeyLetters.push(ch);
    }
  }
  steps.push({
    type: 'grid',
    grid,
    keyRaw: String(params.key ?? '').toUpperCase().trim(),
    keyUnique: uniqueKeyLetters.join(''),
    mergedJ: /j/i.test(String(params.key ?? '')),
    normalized,
    outputSoFar: '',
    output: '',
  });

  // Step 2: Normalization / splitting into digraph pairs
  const pairs = [];
  for (let i = 0; i < normalized.length; i += 2) {
    pairs.push(normalized[i] + normalized[i + 1]);
  }
  const insertedX = !decrypt && normalized.length !== rawLetters.length;
  const mergedJText = /j/i.test(input);
  steps.push({
    type: 'normalize',
    grid,
    rawInput: input,
    rawLetters,
    normalized,
    pairs,
    insertedX,
    mergedJText,
    decrypt,
    outputSoFar: '',
    output: '',
  });

  // Steps 3..N: Each digraph transformation
  const out = [];
  for (let i = 0; i < normalized.length; i += 2) {
    const a = normalized[i];
    const b = normalized[i + 1];
    const pa = positions.get(a);
    const pb = positions.get(b);
    if (!pa || !pb) continue;

    let rule;
    let outA;
    let outB;
    let oa;
    let ob;
    if (pa.r === pb.r) {
      rule = 'row';
      oa = { r: pa.r, c: mod(pa.c + shift, 5) };
      ob = { r: pb.r, c: mod(pb.c + shift, 5) };
    } else if (pa.c === pb.c) {
      rule = 'col';
      oa = { r: mod(pa.r + shift, 5), c: pa.c };
      ob = { r: mod(pb.r + shift, 5), c: pb.c };
    } else {
      rule = 'rect';
      oa = { r: pa.r, c: pb.c };
      ob = { r: pb.r, c: pa.c };
    }
    outA = grid[oa.r][oa.c];
    outB = grid[ob.r][ob.c];
    out.push(outA, outB);

    steps.push({
      type: 'pair',
      pairIndex: i / 2,
      grid,
      pairs,
      inA: a,
      inB: b,
      outA,
      outB,
      posA: pa,
      posB: pb,
      outPosA: oa,
      outPosB: ob,
      rule,
      decrypt,
      outputSoFar: out.join(''),
      output: out.join(''),
    });
  }

  return steps;
}

export const cipher = {
  id: 'playfair',
  mode: 'crypt',
  fields: [
    {
      id: 'key',
      type: 'text',
      labelKey: 'fields.playfair.key.label',
      helperKey: 'fields.playfair.key.helper',
      default: 'PLAYFAIR EXAMPLE',
      advanced: false,
      validate: validateKey,
    },
  ],
  examples: [
    { text: 'HIDE THE GOLD IN THE TREE STUMP', params: { key: 'PLAYFAIR EXAMPLE' } },
    { text: 'INSTRUMENTS', params: { key: 'MONARCHY' } },
  ],
  steps(text, params = {}, decrypt = false) {
    return playfairSteps(text, params, decrypt);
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
      const normalized = normalizePlayfairText(input);
      if (!normalized.length) return fail('errors.playfair.noLetters');
      const { grid, positions } = buildPlayfairGrid(params.key);
      const output = processDigraphs(normalized, grid, positions, false);
      return ok(output, {
        grid,
        normalized,
        noteKey: 'notices.playfairNormalized',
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
      const err = validateKey(params.key);
      if (err) return fail(err);
      const cleaned = normalizeLetters(input, true);
      if (!cleaned.length || cleaned.length % 2 !== 0) {
        return fail('errors.common.invalidCiphertext');
      }
      const { grid, positions } = buildPlayfairGrid(params.key);
      const output = processDigraphs(cleaned, grid, positions, true);
      return ok(output, {
        grid,
        noteKey: 'notices.playfairNormalized',
      });
    } catch {
      return fail('errors.unexpected');
    }
  },
};

export default cipher;
