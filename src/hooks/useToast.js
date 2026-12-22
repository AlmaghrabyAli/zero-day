import { useContext } from 'react';
import { ToastContext } from '../context/ToastContext.jsx';

/**
 * Access toast notification queue helpers (show/dismiss) from ToastContext.
 */
export function useToast() {
  return useContext(ToastContext);
}
