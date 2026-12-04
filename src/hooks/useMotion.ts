import { useReducedMotion } from 'react-native-reanimated';
import { motion } from '../constants/theme';

/** Respects the OS "reduce motion" preference for every animation we run. */
export function useMotion() {
  const reduced = useReducedMotion();
  return {
    reduced,
    fast: reduced ? 0 : motion.fast,
    base: reduced ? 0 : motion.base,
    slow: reduced ? 0 : motion.slow,
    spring: reduced ? { duration: 0 } : motion.spring,
  };
}
