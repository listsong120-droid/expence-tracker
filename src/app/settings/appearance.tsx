import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../../components/ui/AppText';
import { Card } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { PressableScale } from '../../components/ui/PressableScale';
import { Screen } from '../../components/ui/Screen';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ToggleRow } from '../../components/forms/OptionRow';
import { spacing, radii } from '../../constants/theme';
import { darkPalette, lightPalette } from '../../constants/colors';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import type { ThemeMode } from '../../types';
import { haptics } from '../../services/haptics';

const THEME_OPTIONS: { value: ThemeMode; label: string; description: string; icon: 'moon' | 'sun' | 'phone' }[] = [
  { value: 'dark', label: 'Dark', description: 'Default — OLED friendly and focused', icon: 'moon' },
  { value: 'light', label: 'Light', description: 'Bright surfaces for daylight', icon: 'sun' },
  { value: 'system', label: 'System', description: 'Follows your device appearance', icon: 'phone' },
];

export default function AppearanceScreen() {
  const { colors } = useTheme();
  const preferences = useAppStore((state) => state.preferences);
  const setPreferences = useAppStore((state) => state.setPreferences);

  return (
    <Screen scroll>
      <ScreenHeader title="Appearance" subtitle="Colours, contrast and privacy" />

      <View style={{ gap: spacing.sm }}>
        {THEME_OPTIONS.map((option) => {
          const selected = preferences.themeMode === option.value;
          const palette = option.value === 'light' ? lightPalette : darkPalette;
          return (
            <PressableScale
              key={option.value}
              haptic="select"
              onPress={() => {
                haptics.select();
                setPreferences({ themeMode: option.value });
              }}
              style={[
                styles.option,
                {
                  backgroundColor: colors.surface,
                  borderColor: selected ? colors.accent : colors.border,
                },
              ]}
              accessibilityState={{ selected }}
            >
              <View style={[styles.preview, { backgroundColor: palette.background }]}>
                <View style={[styles.previewCard, { backgroundColor: palette.surfaceAlt }]} />
                <View style={[styles.previewBar, { backgroundColor: palette.accent }]} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <AppText variant="body" weight="semibold">
                  {option.label}
                </AppText>
                <AppText variant="caption" muted>
                  {option.description}
                </AppText>
              </View>
              <Icon name={option.icon} size={16} color={selected ? colors.accent : colors.textMuted} />
            </PressableScale>
          );
        })}
      </View>

      <Card padding={0} style={{ paddingHorizontal: spacing.md, marginTop: spacing.lg }}>
        <ToggleRow
          icon="eye-off"
          title="Hide balances"
          description="Masks every amount across the app until you reveal it again"
          value={preferences.hideBalances}
          onValueChange={(value) => setPreferences({ hideBalances: value })}
        />
      </Card>

      <Card style={{ marginTop: spacing.lg }} padding={spacing.md}>
        <AppText variant="caption" muted>
          Spendly respects your device’s reduce-motion setting: when it is on, animations are
          shortened or skipped without changing behaviour.
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  preview: {
    width: 48,
    height: 48,
    borderRadius: radii.sm,
    padding: 6,
    justifyContent: 'space-between',
  },
  previewCard: {
    height: 16,
    borderRadius: 5,
  },
  previewBar: {
    height: 7,
    width: '60%',
    borderRadius: 4,
  },
});
