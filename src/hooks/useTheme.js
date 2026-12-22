import { useContext } from 'react';
import { ThemeContext } from '../context/ThemeContext.jsx';

/**
 * Access theme preference ('dark' | 'light' | 'system'), resolved theme, and setter.
 */
export function useTheme() {
  return useContext(ThemeContext);
}
