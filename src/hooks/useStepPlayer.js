import { useCallback, useEffect, useReducer } from 'react';

function reducer(state, action) {
  switch (action.type) {
    case 'SET_TOTAL': {
      const total = Math.max(0, action.total);
      return {
        ...state,
        total,
        index: total === 0 ? 0 : Math.min(state.index, total - 1),
        playing: total === 0 ? false : state.playing,
      };
    }
    case 'NEXT': {
      if (state.total <= 1) return { ...state, playing: false };
      if (state.index >= state.total - 1) return { ...state, playing: false };
      return { ...state, index: state.index + 1 };
    }
    case 'BACK':
      return { ...state, playing: false, index: Math.max(0, state.index - 1) };
    case 'SEEK': {
      const next = Math.max(0, Math.min(Math.max(0, state.total - 1), action.index));
      return { ...state, index: next };
    }
    case 'TOGGLE_PLAY':
      if (state.total <= 1) return state;
      if (!state.playing && state.index >= state.total - 1) {
        return { ...state, index: 0, playing: true };
      }
      return { ...state, playing: !state.playing };
    case 'PAUSE':
      return { ...state, playing: false };
    case 'SET_SPEED':
      return { ...state, speed: action.speed === 2 ? 2 : 1 };
    case 'RESET':
      return { ...state, index: 0, playing: false };
    default:
      return state;
  }
}

/**
 * Manage playback state (index, play/pause, speed 1x/2x, seek, reset) for visualizers.
 * @param {number} [totalSteps=0]
 * @param {number} [baseDelayMs=900]
 */
export function useStepPlayer(totalSteps = 0, baseDelayMs = 900) {
  const [state, dispatch] = useReducer(reducer, {
    index: 0,
    total: Math.max(0, totalSteps),
    playing: false,
    speed: 1,
  });

  useEffect(() => {
    dispatch({ type: 'SET_TOTAL', total: totalSteps });
  }, [totalSteps]);

  useEffect(() => {
    if (!state.playing) return undefined;
    const delay = Math.round(baseDelayMs / state.speed);
    const id = setInterval(() => {
      dispatch({ type: 'NEXT' });
    }, delay);
    return () => clearInterval(id);
  }, [state.playing, state.speed, baseDelayMs]);

  const next = useCallback(() => dispatch({ type: 'NEXT' }), []);
  const back = useCallback(() => dispatch({ type: 'BACK' }), []);
  const seek = useCallback((index) => dispatch({ type: 'SEEK', index }), []);
  const togglePlay = useCallback(() => dispatch({ type: 'TOGGLE_PLAY' }), []);
  const pause = useCallback(() => dispatch({ type: 'PAUSE' }), []);
  const setSpeed = useCallback((speed) => dispatch({ type: 'SET_SPEED', speed }), []);
  const reset = useCallback(() => dispatch({ type: 'RESET' }), []);

  return {
    ...state,
    next,
    back,
    seek,
    togglePlay,
    pause,
    setSpeed,
    reset,
  };
}
