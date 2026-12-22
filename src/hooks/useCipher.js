import { useCallback, useEffect, useState } from 'react';
import { loadCipher } from '../crypto/index.js';

/**
 * Dynamically load and execute a cipher module by id.
 * Returns normalized Result objects; never throws raw exceptions to UI.
 */
export function useCipher(algorithmId) {
  const [loaded, setLoaded] = useState({ id: null, cipher: null });
  const [running, setRunning] = useState(false);

  useEffect(() => {
    let active = true;
    loadCipher(algorithmId)
      .then((mod) => {
        if (active) {
          setLoaded({ id: algorithmId, cipher: mod });
        }
      })
      .catch(() => {
        if (active) {
          setLoaded({ id: algorithmId, cipher: null });
        }
      });
    return () => {
      active = false;
    };
  }, [algorithmId]);

  const loadingModule = loaded.id !== algorithmId;
  const cipher = loadingModule ? null : loaded.cipher;

  const run = useCallback(
    async (operation, text, params) => {
      if (!cipher) return { ok: false, errorKey: 'errors.unexpected' };
      setRunning(true);
      try {
        if (operation === 'decrypt' && typeof cipher.decrypt === 'function') {
          return await cipher.decrypt(text, params);
        }
        return await cipher.encrypt(text, params);
      } catch {
        return { ok: false, errorKey: 'errors.unexpected' };
      } finally {
        setRunning(false);
      }
    },
    [cipher]
  );

  return { cipher, loadingModule, running, run };
}
