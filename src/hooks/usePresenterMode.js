import { useContext } from 'react';
import { PresenterContext } from '../context/PresenterContext.jsx';

/**
 * Access Presenter Mode state and setter from PresenterContext.
 */
export function usePresenterMode() {
  return useContext(PresenterContext);
}
