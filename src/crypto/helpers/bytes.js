const textEncoder = new TextEncoder();
const fatalDecoder = new TextDecoder('utf-8', { fatal: true });

/**
 * Encode a UTF-8 string to bytes.
 * @param {string} str
 * @returns {Uint8Array}
 */
export function utf8Encode(str) {
  return textEncoder.encode(String(str ?? ''));
}

/**
 * Decode UTF-8 bytes strictly (throws on invalid UTF-8 sequences).
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export function utf8Decode(bytes) {
  return fatalDecoder.decode(bytes);
}

/**
 * Concatenate multiple Uint8Arrays into one.
 * @param {...Uint8Array} arrays
 * @returns {Uint8Array}
 */
export function concatBytes(...arrays) {
  const total = arrays.reduce((sum, arr) => sum + arr.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const arr of arrays) {
    out.set(arr, offset);
    offset += arr.length;
  }
  return out;
}

/**
 * Encode bytes to standard Base64.
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export function bytesToBase64(bytes) {
  if (typeof Buffer !== 'undefined' && typeof btoa !== 'function') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/**
 * Decode standard Base64 (ignoring whitespace) to bytes.
 * Throws if invalid Base64.
 * @param {string} base64
 * @returns {Uint8Array}
 */
export function base64ToBytes(base64) {
  const cleaned = String(base64 ?? '').replace(/\s+/g, '');
  if (cleaned.length === 0) return new Uint8Array(0);
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(cleaned) || cleaned.length % 4 !== 0) {
    throw new Error('Invalid Base64');
  }
  if (typeof Buffer !== 'undefined' && typeof atob !== 'function') {
    return new Uint8Array(Buffer.from(cleaned, 'base64'));
  }
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encode bytes to lowercase hex string.
 * @param {Uint8Array} bytes
 * @returns {string}
 */
export function bytesToHex(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

/**
 * Decode hex string (ignoring whitespace) to bytes.
 * Throws if invalid hex.
 * @param {string} hex
 * @returns {Uint8Array}
 */
export function hexToBytes(hex) {
  const cleaned = String(hex ?? '').replace(/\s+/g, '');
  if (cleaned.length === 0) return new Uint8Array(0);
  if (cleaned.length % 2 !== 0 || !/^[0-9a-fA-F]+$/.test(cleaned)) {
    throw new Error('Invalid hex');
  }
  const bytes = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(cleaned.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

/**
 * Try decoding ciphertext that may be supplied in Base64 or Hex format.
 * @param {string} input
 * @param {'base64'|'hex'|'auto'} [format='base64']
 * @returns {Uint8Array}
 */
export function decodeCipherBytes(input, format = 'base64') {
  const cleaned = String(input ?? '').replace(/\s+/g, '');
  if (!cleaned) throw new Error('Empty');
  if (format === 'hex') return hexToBytes(cleaned);
  if (format === 'base64') return base64ToBytes(cleaned);
  if (/^[0-9a-fA-F]+$/.test(cleaned) && cleaned.length % 2 === 0 && cleaned.length >= 16) {
    return hexToBytes(cleaned);
  }
  return base64ToBytes(cleaned);
}
