import { Platform } from 'react-native';

/** 4pt spacing scale — generous by design. */
export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const radii = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 24,
  xxl: 28,
  pill: 999,
} as const;

export const fontSize = {
  micro: 10,
  caption: 12,
  label: 13,
  body: 15,
  bodyLg: 16,
  title: 18,
  heading: 22,
  display: 30,
  hero: 38,
} as const;

export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
} as const;

export const lineHeight = {
  caption: 16,
  label: 18,
  body: 22,
  title: 26,
  heading: 30,
  display: 38,
  hero: 46,
} as const;

export const shadow = Platform.select({
  ios: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
  },
  android: { elevation: 6 },
  default: {},
}) as {
  shadowColor?: string;
  shadowOffset?: { width: number; height: number };
  shadowOpacity?: number;
  shadowRadius?: number;
  elevation?: number;
};

export const softShadow = Platform.select({
  ios: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
  },
  android: { elevation: 3 },
  default: {},
}) as typeof shadow;

/** Smooth and consistent motion timings. */
export const motion = {
  fast: 160,
  base: 240,
  slow: 380,
  spring: { damping: 18, stiffness: 180, mass: 0.9 },
} as const;
