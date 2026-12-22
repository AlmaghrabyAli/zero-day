/**
 * Format a string into space-separated groups of size n (e.g. 5 for Enigma output).
 * @param {string} str
 * @param {number} groupSize
 * @returns {string}
 */
export function formatGroups(str, groupSize = 5) {
  if (!str) return '';
  const cleaned = str.replace(/\s+/g, '');
  if (groupSize <= 0) return cleaned;
  const groups = [];
  for (let i = 0; i < cleaned.length; i += groupSize) {
    groups.push(cleaned.slice(i, i + groupSize));
  }
  return groups.join(' ');
}

/**
 * Format a number with locale separators (kept LTR in UI).
 * @param {number|bigint} value
 * @returns {string}
 */
export function formatNumber(value) {
  return value.toLocaleString('en-US');
}
