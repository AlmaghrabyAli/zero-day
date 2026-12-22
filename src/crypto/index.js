/**
 * Dynamic loaders for all 14 crypto modules so each loads on demand.
 */
export const CIPHER_LOADERS = Object.freeze({
  caesar: () => import('./caesar.js'),
  monoalphabetic: () => import('./monoalphabetic.js'),
  vigenere: () => import('./vigenere.js'),
  playfair: () => import('./playfair.js'),
  'rail-fence': () => import('./railFence.js'),
  'row-column': () => import('./rowColumn.js'),
  hill: () => import('./hill.js'),
  'one-time-pad': () => import('./oneTimePad.js'),
  enigma: () => import('./enigma/enigma.js'),
  des: () => import('./des.js'),
  aes: () => import('./aes.js'),
  rsa: () => import('./rsa.js'),
  'diffie-hellman': () => import('./diffieHellman.js'),
  sha256: () => import('./sha256.js'),
});

/**
 * Load a cipher module by id.
 * @param {string} id
 */
export async function loadCipher(id) {
  const loader = CIPHER_LOADERS[id];
  if (!loader) return null;
  const mod = await loader();
  return mod.cipher || mod.default;
}

export { KNOWN_ANSWER_VECTORS, runAllKnownAnswerTests } from './testVectors.js';
