/**
 * Split a string into Unicode code points so surrogate pairs (emoji) stay intact.
 * @param {string} str
 * @returns {string[]}
 */
export function toCodePoints(str) {
  return Array.from(String(str ?? ''));
}

/**
 * Return true if the single character is an ASCII letter A-Z or a-z.
 * @param {string} ch
 * @returns {boolean}
 */
export function isAsciiLetter(ch) {
  if (!ch || ch.length !== 1) return false;
  const code = ch.charCodeAt(0);
  return (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
}

/**
 * Return true if the character is uppercase A-Z.
 * @param {string} ch
 * @returns {boolean}
 */
export function isUpperAscii(ch) {
  const code = ch.charCodeAt(0);
  return code >= 65 && code <= 90;
}

/**
 * Convert A-Z / a-z letter to 0..25 index.
 * @param {string} ch
 * @returns {number}
 */
export function letterToIndex(ch) {
  const code = ch.toUpperCase().charCodeAt(0);
  return code - 65;
}

/**
 * Convert 0..25 index to ASCII letter.
 * @param {number} idx
 * @param {boolean} [upper=true]
 * @returns {string}
 */
export function indexToLetter(idx, upper = true) {
  const normalized = ((idx % 26) + 26) % 26;
  return String.fromCharCode((upper ? 65 : 97) + normalized);
}

/**
 * Keep only ASCII letters A-Z, uppercased. Optionally merge J into I.
 * @param {string} str
 * @param {boolean} [mergeJToI=false]
 * @returns {string}
 */
export function normalizeLetters(str, mergeJToI = false) {
  const letters = String(str ?? '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
  return mergeJToI ? letters.replace(/J/g, 'I') : letters;
}

/**
 * Check if string contains only ASCII letters (and optional whitespace ignored).
 * @param {string} str
 * @returns {boolean}
 */
export function isOnlyAsciiLetters(str) {
  return /^[A-Za-z]+$/.test(String(str ?? ''));
}
