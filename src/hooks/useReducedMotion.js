import { useContext } from 'react';
import { PresenterContext } from '../context/PresenterContext.jsx';

/**
 * Access resolved reduced-motion flag plus the persisted user setting.
 */
export function useReducedMotion() {
  const { reducedMotion, motionSetting, setMotionSetting } = useContext(PresenterContext);
  return { reducedMotion, motionSetting, setMotionSetting };
}
