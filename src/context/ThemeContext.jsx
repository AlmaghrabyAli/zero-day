import { createContext, useCallback, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'zd.theme';
const ALLOWED = new Set(['dark', 'light', 'system']);

export const ThemeContext = createContext({
  theme: 'dark',
  resolvedTheme: 'dark',
  setTheme: () => {},
  cycleTheme: () => {},
});

function readStoredTheme() {
  if (typeof window === 'undefined') return 'dark';
  try {
    const val = window.localStorage.getItem(STORAGE_KEY);
    return ALLOWED.has(val) ? val : 'dark';
  } catch {
    return 'dark';
  }
}

function getSystemTheme() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readStoredTheme);
  const [systemTheme, setSystemTheme] = useState(getSystemTheme);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = (e) => setSystemTheme(e.matches ? 'light' : 'dark');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme = theme === 'system' ? systemTheme : theme;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', resolvedTheme);
    }
  }, [resolvedTheme]);

  const setTheme = useCallback((next) => {
    const safe = ALLOWED.has(next) ? next : 'dark';
    setThemeState(safe);
    try {
      window.localStorage.setItem(STORAGE_KEY, safe);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const cycleTheme = useCallback(() => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setTheme]);

  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme, cycleTheme }),
    [theme, resolvedTheme, setTheme, cycleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
