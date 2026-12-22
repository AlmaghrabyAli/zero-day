import { ok, fail } from '../helpers/errors.js';
import { indexToLetter, isAsciiLetter, letterToIndex, toCodePoints } from '../helpers/text.js';
import { mod } from '../helpers/math.js';
import { CRYPTO_CONFIG } from '../config.js';
import { ROTORS, REFLECTOR_B, ALLOWED_ROTORS } from './rotors.js';

function invertWiring(wiring) {
  const inv = new Array(26);
  for (let i = 0; i < 26; i += 1) {
    inv[letterToIndex(wiring[i])] = i;
  }
  return inv;
}

const ROTOR_MAPS = Object.fromEntries(
  ALLOWED_ROTORS.map((id) => {
    const wiring = ROTORS[id].wiring;
    const forward = Array.from(wiring, (ch) => letterToIndex(ch));
    const backward = invertWiring(wiring);
    return [id, { forward, backward, notch: letterToIndex(ROTORS[id].notch) }];
  })
);

const REFLECTOR_MAP = Array.from(REFLECTOR_B, (ch) => letterToIndex(ch));

/**
 * Parse and validate plugboard string like "AB CD EF" or array of pairs.
 * Returns { map: Map<number,number> } or { errorKey }.
 */
export function parsePlugboard(input) {
  const map = new Map();
  if (!input || (typeof input === 'string' && !input.trim())) {
    return { map, pairs: [] };
  }

  let tokens = [];
  if (Array.isArray(input)) {
    tokens = input.map((p) => String(p).trim().toUpperCase()).filter(Boolean);
  } else {
    tokens = String(input)
      .toUpperCase()
      .split(/[\s,;]+/)
      .filter(Boolean);
  }

  if (tokens.length > CRYPTO_CONFIG.ENIGMA_MAX_PLUG_PAIRS) {
    return { errorKey: 'errors.enigma.plugboard' };
  }

  const used = new Set();
  const pairs = [];
  for (const token of tokens) {
    if (!/^[A-Z]{2}$/.test(token)) return { errorKey: 'errors.enigma.plugboard' };
    const a = token[0];
    const b = token[1];
    if (a === b || used.has(a) || used.has(b)) {
      return { errorKey: 'errors.enigma.plugboard' };
    }
    used.add(a);
    used.add(b);
    pairs.push(`${a}${b}`);
    const ia = letterToIndex(a);
    const ib = letterToIndex(b);
    map.set(ia, ib);
    map.set(ib, ia);
  }

  return { map, pairs };
}

export function validatePlugboard(value) {
  const parsed = parsePlugboard(value);
  return parsed.errorKey || null;
}

function normalizeRotors(rotors) {
  const list = Array.isArray(rotors) && rotors.length === 3 ? rotors : ['I', 'II', 'III'];
  const valid = list.every((r) => ALLOWED_ROTORS.includes(r));
  const unique = new Set(list).size === 3;
  return valid && unique ? list : null;
}

function normalizePositions(positions) {
  const raw = Array.isArray(positions)
    ? positions.join('')
    : String(positions ?? 'AAA');
  const cleaned = raw.toUpperCase().trim();
  if (!/^[A-Z]{3}$/.test(cleaned)) return null;
  return [letterToIndex(cleaned[0]), letterToIndex(cleaned[1]), letterToIndex(cleaned[2])];
}

function passRotorForward(idx, rotorMap, pos) {
  const shiftedIn = mod(idx + pos, 26);
  const wired = rotorMap.forward[shiftedIn];
  return mod(wired - pos, 26);
}

function passRotorBackward(idx, rotorMap, pos) {
  const shiftedIn = mod(idx + pos, 26);
  const wired = rotorMap.backward[shiftedIn];
  return mod(wired - pos, 26);
}

/**
 * Step rotors with exact Enigma I double-step anomaly.
 * Returns updated [leftPos, middlePos, rightPos].
 */
function stepRotors(pos, rotorMaps) {
  let [left, middle, right] = pos;
  const middleAtNotch = middle === rotorMaps[1].notch;
  const rightAtNotch = right === rotorMaps[2].notch;

  if (middleAtNotch) {
    left = mod(left + 1, 26);
    middle = mod(middle + 1, 26);
  } else if (rightAtNotch) {
    middle = mod(middle + 1, 26);
  }
  right = mod(right + 1, 26);

  return [left, middle, right];
}

export function runEnigma(text, params = {}) {
  const rotors = normalizeRotors(params.rotors);
  if (!rotors) return fail('errors.enigma.rotors');

  const startPos = normalizePositions(params.positions);
  if (!startPos) return fail('errors.enigma.positions');

  const plug = parsePlugboard(params.plugboard);
  if (plug.errorKey) return fail(plug.errorKey);

  const rotorMaps = rotors.map((id) => ROTOR_MAPS[id]);
  let pos = [...startPos];
  const chars = toCodePoints(text ?? '');
  const out = [];
  const steps = [];

  for (const ch of chars) {
    if (!isAsciiLetter(ch)) {
      out.push(ch);
      continue;
    }

    const inputChar = ch.toUpperCase();
    const prevPos = pos.map((p) => indexToLetter(p));
    pos = stepRotors(pos, rotorMaps);
    const afterPos = pos.map((p) => indexToLetter(p));

    const s0 = letterToIndex(inputChar);
    const p1 = plug.map.has(s0) ? plug.map.get(s0) : s0;
    const r3f = passRotorForward(p1, rotorMaps[2], pos[2]);
    const r2f = passRotorForward(r3f, rotorMaps[1], pos[1]);
    const r1f = passRotorForward(r2f, rotorMaps[0], pos[0]);
    const ref = REFLECTOR_MAP[r1f];
    const r1b = passRotorBackward(ref, rotorMaps[0], pos[0]);
    const r2b = passRotorBackward(r1b, rotorMaps[1], pos[1]);
    const r3b = passRotorBackward(r2b, rotorMaps[2], pos[2]);
    const p2 = plug.map.has(r3b) ? plug.map.get(r3b) : r3b;

    const outputChar = indexToLetter(p2);
    out.push(outputChar);

    steps.push({
      input: inputChar,
      output: outputChar,
      prevPositions: prevPos,
      positions: afterPos,
      path: {
        input: inputChar,
        plugIn: indexToLetter(p1),
        rightIn: indexToLetter(r3f),
        middleIn: indexToLetter(r2f),
        leftIn: indexToLetter(r1f),
        reflector: indexToLetter(ref),
        leftOut: indexToLetter(r1b),
        middleOut: indexToLetter(r2b),
        rightOut: indexToLetter(r3b),
        plugOut: outputChar,
      },
    });
  }

  return ok(out.join(''), {
    rotors,
    startPositions: startPos.map((p) => indexToLetter(p)),
    endPositions: pos.map((p) => indexToLetter(p)),
    plugboardPairs: plug.pairs,
    steps,
  });
}

export const cipher = {
  id: 'enigma',
  mode: 'machine',
  fields: [
    {
      id: 'rotors',
      type: 'select',
      labelKey: 'fields.enigma.rotors.label',
      helperKey: 'fields.enigma.rotors.helper',
      default: ['I', 'II', 'III'],
      advanced: false,
      validate: (value) => (normalizeRotors(value) ? null : 'errors.enigma.rotors'),
    },
    {
      id: 'positions',
      type: 'text',
      labelKey: 'fields.enigma.positions.label',
      helperKey: 'fields.enigma.positions.helper',
      default: 'AAA',
      advanced: false,
      validate: (value) => (normalizePositions(value) ? null : 'errors.enigma.positions'),
    },
    {
      id: 'plugboard',
      type: 'pairs',
      labelKey: 'fields.enigma.plugboard.label',
      helperKey: 'fields.enigma.plugboard.helper',
      default: '',
      advanced: true,
      validate: validatePlugboard,
    },
  ],
  examples: [
    { text: 'AAAAA', params: { rotors: ['I', 'II', 'III'], positions: 'AAA', plugboard: '' } },
    { text: 'HELLOWORLD', params: { rotors: ['I', 'II', 'III'], positions: 'MCK', plugboard: 'AB CD' } },
  ],
  steps(text, params = {}) {
    const res = runEnigma(text, params);
    return res.ok ? res.meta.steps : [];
  },
  async encrypt(text, params = {}) {
    try {
      const input = String(text ?? '');
      if (!input.length) return fail('errors.common.emptyText');
      if (input.length > CRYPTO_CONFIG.MAX_INPUT_LENGTH) {
        return fail('errors.common.maxLength', { max: CRYPTO_CONFIG.MAX_INPUT_LENGTH });
      }
      return runEnigma(input, params);
    } catch {
      return fail('errors.unexpected');
    }
  },
  async decrypt(text, params = {}) {
    // Enigma is reciprocal: same settings encrypt and decrypt
    return this.encrypt(text, params);
  },
};

export default cipher;
