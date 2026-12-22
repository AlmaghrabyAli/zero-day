/**
 * Result factory helpers so crypto modules never throw raw exceptions to the UI.
 */

/**
 * @template T
 * @param {string} output
 * @param {T} [meta]
 * @returns {{ ok: true, output: string, meta?: T }}
 */
export function ok(output, meta) {
  return meta !== undefined ? { ok: true, output, meta } : { ok: true, output };
}

/**
 * @param {string} errorKey
 * @param {Record<string, unknown>} [errorParams]
 * @returns {{ ok: false, errorKey: string, errorParams?: Record<string, unknown> }}
 */
export function fail(errorKey, errorParams) {
  return errorParams !== undefined ? { ok: false, errorKey, errorParams } : { ok: false, errorKey };
}

/**
 * Check whether Web Crypto subtle API is available in the current runtime.
 * @returns {boolean}
 */
export function hasWebCrypto() {
  return Boolean(typeof globalThis !== 'undefined' && globalThis.crypto?.subtle);
}
