const LEARN_LOADERS = {
  caesar: () => import('./caesar.json'),
  monoalphabetic: () => import('./monoalphabetic.json'),
  vigenere: () => import('./vigenere.json'),
  playfair: () => import('./playfair.json'),
  'rail-fence': () => import('./rail-fence.json'),
  'row-column': () => import('./row-column.json'),
  hill: () => import('./hill.json'),
  'one-time-pad': () => import('./one-time-pad.json'),
  enigma: () => import('./enigma.json'),
  des: () => import('./des.json'),
  aes: () => import('./aes.json'),
  rsa: () => import('./rsa.json'),
  'diffie-hellman': () => import('./diffie-hellman.json'),
  sha256: () => import('./sha256.json'),
};

export async function loadLearnContent(id) {
  const loader = LEARN_LOADERS[id];
  if (!loader) return null;
  const mod = await loader();
  return mod.default || mod;
}
