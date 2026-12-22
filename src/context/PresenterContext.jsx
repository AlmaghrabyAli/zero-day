import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

const PRESENTER_KEY = 'zd.presenter';
const MOTION_KEY = 'zd.motion';

export const PresenterContext = createContext({
  presenterMode: false,
  setPresenterMode: () => {},
  togglePresenterMode: () => {},
  motionSetting: 'system',
  setMotionSetting: () => {},
  reducedMotion: false,
});

function readBool(key) {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(key) === 'true';
  } catch {
    return false;
  }
}

function readMotion() {
  if (typeof window === 'undefined') return 'system';
  try {
    const v = window.localStorage.getItem(MOTION_KEY);
    return v === 'reduce' || v === 'full' ? v : 'system';
  } catch {
    return 'system';
  }
}

function getSystemReduced() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function PresenterProvider({ children }) {
  const [presenterMode, setPresenterState] = useState(() => readBool(PRESENTER_KEY));
  const [motionSetting, setMotionState] = useState(readMotion);
  const [systemReduced, setSystemReduced] = useState(getSystemReduced);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setSystemReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const reducedMotion = motionSetting === 'reduce' || (motionSetting === 'system' && systemReduced);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('presenter', presenterMode);
  }, [presenterMode]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('reduce-motion', reducedMotion);
  }, [reducedMotion]);

  const setPresenterMode = useCallback((next) => {
    const val = Boolean(next);
    setPresenterState(val);
    try {
      window.localStorage.setItem(PRESENTER_KEY, String(val));
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const togglePresenterMode = useCallback(() => {
    setPresenterMode(!presenterMode);
  }, [presenterMode, setPresenterMode]);

  const setMotionSetting = useCallback((next) => {
    const safe = next === 'reduce' || next === 'full' ? next : 'system';
    setMotionState(safe);
    try {
      window.localStorage.setItem(MOTION_KEY, safe);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const value = useMemo(
    () => ({
      presenterMode,
      setPresenterMode,
      togglePresenterMode,
      motionSetting,
      setMotionSetting,
      reducedMotion,
    }),
    [presenterMode, setPresenterMode, togglePresenterMode, motionSetting, setMotionSetting, reducedMotion]
  );

  return <PresenterContext.Provider value={value}>{children}</PresenterContext.Provider>;
}
