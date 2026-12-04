/**
 * Spendly colour system.
 * Every visual surface in the app resolves its colours from one of these palettes
 * so that dark and light themes stay perfectly in sync.
 */

export const darkPalette = {
  background: '#0B0F19',
  surface: '#121826',
  surfaceAlt: '#1B2435',
  surfaceMuted: '#151D2C',
  accent: '#B8F36B',
  accentSoft: 'rgba(184, 243, 107, 0.14)',
  onAccent: '#0B0F19',
  secondary: '#7C8CF8',
  secondarySoft: 'rgba(124, 140, 248, 0.16)',
  text: '#F7F8FA',
  textMuted: '#9BA4B5',
  textFaint: '#5F6A7D',
  border: '#273246',
  borderSoft: 'rgba(39, 50, 70, 0.6)',
  income: '#55D6A7',
  incomeSoft: 'rgba(85, 214, 167, 0.14)',
  expense: '#FF7A90',
  expenseSoft: 'rgba(255, 122, 144, 0.14)',
  warning: '#FFCA72',
  warningSoft: 'rgba(255, 202, 114, 0.16)',
  overlay: 'rgba(4, 7, 12, 0.72)',
  gradientStart: '#243247',
  gradientEnd: '#121826',
  gradientAccentStart: '#CFF79A',
  gradientAccentEnd: '#9CDE56',
  scrim: 'rgba(11, 15, 25, 0.92)',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const lightPalette = {
  background: '#F5F7FB',
  surface: '#FFFFFF',
  surfaceAlt: '#EDF1F7',
  surfaceMuted: '#F8FAFC',
  accent: '#567F19',
  accentSoft: 'rgba(86, 127, 25, 0.12)',
  onAccent: '#FFFFFF',
  secondary: '#5A67D8',
  secondarySoft: 'rgba(90, 103, 216, 0.12)',
  text: '#101828',
  textMuted: '#667085',
  textFaint: '#98A2B3',
  border: '#E4E8EF',
  borderSoft: 'rgba(228, 232, 239, 0.8)',
  income: '#0E9F6E',
  incomeSoft: 'rgba(14, 159, 110, 0.12)',
  expense: '#D1435B',
  expenseSoft: 'rgba(209, 67, 91, 0.12)',
  warning: '#B7791F',
  warningSoft: 'rgba(183, 121, 31, 0.14)',
  overlay: 'rgba(16, 24, 40, 0.45)',
  gradientStart: '#1F2937',
  gradientEnd: '#101828',
  gradientAccentStart: '#6E9A2A',
  gradientAccentEnd: '#4C7315',
  scrim: 'rgba(245, 247, 251, 0.94)',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export type AppColors = {
  [K in keyof typeof darkPalette]: string;
};

/** Chart series colours shared by every data visualisation. */
export const chartPalette = ['#B8F36B', '#7C8CF8', '#FFCA72', '#55D6A7', '#FF7A90', '#8B9DBF'];
