import { createContext, useCallback, useMemo, useState } from 'react';

const STORAGE_KEY = 'zd.progress';
const STATS_KEY = 'zd.gameStats';

export const GameProgressContext = createContext({
  progress: {},
  stats: { bestScore: 0, bestStreak: 0 },
  saveMissionStars: () => {},
  saveMissionResult: () => {},
  recordBestStreak: () => {},
  resetProgress: () => {},
});

function readProgress() {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    // Only allow numeric star counts and highScore (never store plaintext or keys)
    const clean = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === 'object' && typeof v.stars === 'number') {
        clean[k] = {
          stars: Math.max(1, Math.min(3, Math.round(v.stars))),
          highScore: typeof v.highScore === 'number' ? Math.max(0, Math.round(v.highScore)) : 0,
        };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function readStats() {
  if (typeof window === 'undefined') return { bestScore: 0, bestStreak: 0 };
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return { bestScore: 0, bestStreak: 0 };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { bestScore: 0, bestStreak: 0 };
    return {
      bestScore: typeof parsed.bestScore === 'number' ? Math.max(0, Math.round(parsed.bestScore)) : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? Math.max(0, Math.round(parsed.bestStreak)) : 0,
    };
  } catch {
    return { bestScore: 0, bestStreak: 0 };
  }
}

export function GameProgressProvider({ children }) {
  const [progress, setProgress] = useState(readProgress);
  const [stats, setStats] = useState(readStats);

  const persistProgress = (next) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const persistStats = (next) => {
    try {
      window.localStorage.setItem(STATS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  };

  const saveMissionResult = useCallback((missionId, stars, levelScore = 0, runStreak = 0) => {
    const clampedStars = Math.max(1, Math.min(3, Math.round(Number(stars) || 1)));
    const safeScore = Math.max(0, Math.round(Number(levelScore) || 0));
    const safeStreak = Math.max(0, Math.round(Number(runStreak) || 0));

    setProgress((prev) => {
      const prevEntry = prev[missionId] || { stars: 0, highScore: 0 };
      const next = {
        ...prev,
        [missionId]: {
          stars: Math.max(prevEntry.stars || 0, clampedStars),
          highScore: Math.max(prevEntry.highScore || 0, safeScore),
        },
      };
      persistProgress(next);

      const cumulativeScore = Object.values(next).reduce((sum, entry) => sum + (entry.highScore || 0), 0);
      setStats((prevStats) => {
        const nextStats = {
          bestScore: Math.max(prevStats.bestScore || 0, cumulativeScore),
          bestStreak: Math.max(prevStats.bestStreak || 0, safeStreak),
        };
        persistStats(nextStats);
        return nextStats;
      });
      return next;
    });
  }, []);

  const saveMissionStars = useCallback(
    (missionId, stars) => saveMissionResult(missionId, stars, 0, 0),
    [saveMissionResult]
  );

  const recordBestStreak = useCallback((streakValue) => {
    const safe = Math.max(0, Math.round(Number(streakValue) || 0));
    setStats((prev) => {
      if (safe <= (prev.bestStreak || 0)) return prev;
      const next = { ...prev, bestStreak: safe };
      persistStats(next);
      return next;
    });
  }, []);

  const resetProgress = useCallback(() => {
    setProgress({});
    setStats({ bestScore: 0, bestStreak: 0 });
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(STATS_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value = useMemo(
    () => ({
      progress,
      stats,
      saveMissionStars,
      saveMissionResult,
      recordBestStreak,
      resetProgress,
    }),
    [progress, stats, saveMissionStars, saveMissionResult, recordBestStreak, resetProgress]
  );

  return <GameProgressContext.Provider value={value}>{children}</GameProgressContext.Provider>;
}
