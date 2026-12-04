import { useColorScheme } from 'react-native';
import { darkPalette, lightPalette, type AppColors } from '../constants/colors';
import { useAppStore } from '../store/useAppStore';

export interface Theme {
  colors: AppColors;
  scheme: 'dark' | 'light';
  isDark: boolean;
}

export function useTheme(): Theme {
  const mode = useAppStore((state) => state.preferences.themeMode);
  const systemScheme = useColorScheme();
  const scheme: 'dark' | 'light' = mode === 'system' ? (systemScheme === 'light' ? 'light' : 'dark') : mode;

  return {
    colors: (scheme === 'dark' ? darkPalette : lightPalette) as AppColors,
    scheme,
    isDark: scheme === 'dark',
  };
}
