import { useContext } from 'react';
import { GameProgressContext } from '../context/GameProgressContext.jsx';

/**
 * Access saved star counts and progress updater from GameProgressContext.
 */
export function useGameProgress() {
  return useContext(GameProgressContext);
}
