/**
 * Historical Enigma I wiring data (Rotors I, II, III and Reflector B).
 * Verified against known-answer test:
 *   Rotors I-II-III, Reflector B, Positions AAA, Rings AAA, no plugboard:
 *   "AAAAA" -> "BDZGO"
 */
export const ROTORS = Object.freeze({
  I: Object.freeze({
    id: 'I',
    wiring: 'EKMFLGDQVZNTOWYHXUSPAIBRCJ',
    notch: 'Q',
  }),
  II: Object.freeze({
    id: 'II',
    wiring: 'AJDKSIRUXBLHWTMCQGZNPYFVOE',
    notch: 'E',
  }),
  III: Object.freeze({
    id: 'III',
    wiring: 'BDFHJLCPRTXVZNYEIWGAKMUSQO',
    notch: 'V',
  }),
});

export const REFLECTOR_B = 'YRUHQSLDPXNGOKMIEBFZCWVJAT';

export const ALLOWED_ROTORS = Object.freeze(['I', 'II', 'III']);

export const QWERTZ_ROWS = Object.freeze([
  ['Q', 'W', 'E', 'R', 'T', 'Z', 'U', 'I', 'O'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K'],
  ['P', 'Y', 'X', 'C', 'V', 'B', 'N', 'M', 'L'],
]);
