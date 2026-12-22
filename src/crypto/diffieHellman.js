import { ok, fail } from './helpers/errors.js';
import { isPrime, modPow, parseBigIntStrict } from './helpers/math.js';

function validateParams(params = {}) {
  const p = parseBigIntStrict(params.p);
  const g = parseBigIntStrict(params.g);
  const a = parseBigIntStrict(params.a);
  const b = parseBigIntStrict(params.b);

  if (p === null || !isPrime(p) || p < 3n) return { errorKey: 'errors.dh.values' };
  if (g === null || g <= 1n || g >= p) return { errorKey: 'errors.dh.values' };
  if (a === null || a < 1n || a >= p) return { errorKey: 'errors.dh.values' };
  if (b === null || b < 1n || b >= p) return { errorKey: 'errors.dh.values' };

  return { p, g, a, b };
}

export function calculateDiffieHellman(params = {}) {
  const parsed = validateParams(params);
  if (parsed.errorKey) return fail(parsed.errorKey);

  const { p, g, a, b } = parsed;
  const A = modPow(g, a, p);
  const B = modPow(g, b, p);
  const sharedAlice = modPow(B, a, p);
  const sharedBob = modPow(A, b, p);

  const steps = [
    { id: 'alice-pub', labelKey: 'dhSteps.alicePublic', formula: `A = ${g}^${a} mod ${p} = ${A}`, value: A.toString() },
    { id: 'bob-pub', labelKey: 'dhSteps.bobPublic', formula: `B = ${g}^${b} mod ${p} = ${B}`, value: B.toString() },
    { id: 'alice-sec', labelKey: 'dhSteps.aliceSecret', formula: `s = ${B}^${a} mod ${p} = ${sharedAlice}`, value: sharedAlice.toString() },
    { id: 'bob-sec', labelKey: 'dhSteps.bobSecret', formula: `s = ${A}^${b} mod ${p} = ${sharedBob}`, value: sharedBob.toString() },
  ];

  return ok(sharedAlice.toString(), {
    p: p.toString(),
    g: g.toString(),
    a: a.toString(),
    b: b.toString(),
    A: A.toString(),
    B: B.toString(),
    sharedAlice: sharedAlice.toString(),
    sharedBob: sharedBob.toString(),
    match: sharedAlice === sharedBob,
    steps,
    noteKey: 'notices.dhToy',
  });
}

export function diffieHellmanSteps(params = {}) {
  const res = calculateDiffieHellman(params);
  if (!res.ok) return [];
  const { p, g, a, b, A, B, sharedAlice, sharedBob } = res.meta;
  return [
    {
      id: 'agree-public',
      phase: 'agree',
      p, g, a, b, A, B, sharedAlice, sharedBob,
      showAliceSecret: false,
      showBobSecret: false,
      showAOnAlice: false,
      showBOnBob: false,
      showAInPublic: false,
      showBInPublic: false,
      showAliceShared: false,
      showBobShared: false,
      formula: `p = ${p}, g = ${g}`,
      output: sharedAlice,
    },
    {
      id: 'alice-secret',
      phase: 'aliceSecret',
      p, g, a, b, A, B, sharedAlice, sharedBob,
      showAliceSecret: true,
      showBobSecret: false,
      showAOnAlice: false,
      showBOnBob: false,
      showAInPublic: false,
      showBInPublic: false,
      showAliceShared: false,
      showBobShared: false,
      formula: `a = ${a}`,
      output: sharedAlice,
    },
    {
      id: 'bob-secret',
      phase: 'bobSecret',
      p, g, a, b, A, B, sharedAlice, sharedBob,
      showAliceSecret: true,
      showBobSecret: true,
      showAOnAlice: false,
      showBOnBob: false,
      showAInPublic: false,
      showBInPublic: false,
      showAliceShared: false,
      showBobShared: false,
      formula: `b = ${b}`,
      output: sharedAlice,
    },
    {
      id: 'compute-public',
      phase: 'computePublic',
      p, g, a, b, A, B, sharedAlice, sharedBob,
      showAliceSecret: true,
      showBobSecret: true,
      showAOnAlice: true,
      showBOnBob: true,
      showAInPublic: false,
      showBInPublic: false,
      showAliceShared: false,
      showBobShared: false,
      formula: `A = ${g}^${a} mod ${p} = ${A}  |  B = ${g}^${b} mod ${p} = ${B}`,
      output: sharedAlice,
    },
    {
      id: 'exchange',
      phase: 'exchange',
      p, g, a, b, A, B, sharedAlice, sharedBob,
      showAliceSecret: true,
      showBobSecret: true,
      showAOnAlice: true,
      showBOnBob: true,
      showAInPublic: true,
      showBInPublic: true,
      showAliceShared: false,
      showBobShared: false,
      formula: `Alice → Bob: A = ${A}  |  Bob → Alice: B = ${B}`,
      output: sharedAlice,
    },
    {
      id: 'compute-shared',
      phase: 'computeShared',
      p, g, a, b, A, B, sharedAlice, sharedBob,
      showAliceSecret: true,
      showBobSecret: true,
      showAOnAlice: true,
      showBOnBob: true,
      showAInPublic: true,
      showBInPublic: true,
      showAliceShared: true,
      showBobShared: true,
      formula: `Alice: ${B}^${a} mod ${p} = ${sharedAlice}  |  Bob: ${A}^${b} mod ${p} = ${sharedBob}`,
      output: sharedAlice,
    },
    {
      id: 'match',
      phase: 'match',
      p, g, a, b, A, B, sharedAlice, sharedBob,
      showAliceSecret: true,
      showBobSecret: true,
      showAOnAlice: true,
      showBOnBob: true,
      showAInPublic: true,
      showBInPublic: true,
      showAliceShared: true,
      showBobShared: true,
      match: sharedAlice === sharedBob,
      formula: `s = ${sharedAlice} = ${sharedBob}`,
      output: sharedAlice,
    },
  ];
}

export const cipher = {
  id: 'diffie-hellman',
  mode: 'agreement',
  fields: [
    {
      id: 'p',
      type: 'number',
      labelKey: 'fields.dh.p.label',
      helperKey: 'fields.dh.p.helper',
      default: 23,
      min: 3,
      max: 999999999,
      advanced: false,
      validate: (value) => {
        const p = parseBigIntStrict(value);
        return p !== null && isPrime(p) && p >= 3n ? null : 'errors.dh.values';
      },
    },
    {
      id: 'g',
      type: 'number',
      labelKey: 'fields.dh.g.label',
      helperKey: 'fields.dh.g.helper',
      default: 5,
      min: 2,
      max: 999999998,
      advanced: false,
      validate: (value, allValues = {}) => {
        const p = parseBigIntStrict(allValues.p);
        const g = parseBigIntStrict(value);
        return p !== null && g !== null && g > 1n && g < p ? null : 'errors.dh.values';
      },
    },
    {
      id: 'a',
      type: 'number',
      labelKey: 'fields.dh.a.label',
      helperKey: 'fields.dh.a.helper',
      default: 6,
      min: 1,
      max: 999999998,
      advanced: false,
      validate: (value, allValues = {}) => {
        const p = parseBigIntStrict(allValues.p);
        const a = parseBigIntStrict(value);
        return p !== null && a !== null && a >= 1n && a < p ? null : 'errors.dh.values';
      },
    },
    {
      id: 'b',
      type: 'number',
      labelKey: 'fields.dh.b.label',
      helperKey: 'fields.dh.b.helper',
      default: 15,
      min: 1,
      max: 999999998,
      advanced: false,
      validate: (value, allValues = {}) => {
        const p = parseBigIntStrict(allValues.p);
        const b = parseBigIntStrict(value);
        return p !== null && b !== null && b >= 1n && b < p ? null : 'errors.dh.values';
      },
    },
  ],
  examples: [
    { text: '', params: { p: 23, g: 5, a: 6, b: 15 } },
  ],
  steps(_text, params = {}) {
    return diffieHellmanSteps(params);
  },
  async encrypt(_text, params = {}) {
    try {
      return calculateDiffieHellman(params);
    } catch {
      return fail('errors.unexpected');
    }
  },
};

export default cipher;
