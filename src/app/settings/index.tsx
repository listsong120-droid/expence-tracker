import React from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { AppText } from '../../components/ui/AppText';
import { Card } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { Screen } from '../../components/ui/Screen';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { OptionRow } from '../../components/forms/OptionRow';
import { spacing, radii } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';

export default function SettingsScreen() {
  const { colors } = useTheme();
  const preferences = useAppStore((state) => state.preferences);
  const resetApplication = useAppStore((state) => state.resetApplication);

  const confirmReset = () => {
    Alert.alert(
      'Reset application data?',
      'This deletes every transaction, account, budget and goal on this device, and shows onboarding again. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset everything',
          style: 'destructive',
          onPress: async () => {
            await resetApplication();
            router.replace('/onboarding');
          },
        },
      ],
    );
  };

  return (
    <Screen scroll>
      <ScreenHeader title="Settings" subtitle="Everything stays on this device" />

      <AppText variant="caption" muted uppercase style={{ marginBottom: spacing.xs }}>
        Preferences
      </AppText>
      <Card padding={0} style={{ paddingHorizontal: spacing.md, marginBottom: spacing.lg }}>
        <OptionRow
          icon="palette"
          title="Appearance"
          value={preferences.themeMode === 'system' ? 'System' : preferences.themeMode === 'light' ? 'Light' : 'Dark'}
          onPress={() => router.push('/settings/appearance')}
        />
        <OptionRow icon="coins" title="Currency" value={preferences.currency} onPress={() => router.push('/settings/currency')} />
        <OptionRow
          icon="bell"
          title="Notifications"
          value={preferences.notificationsEnabled ? 'On' : 'Off'}
          onPress={() => router.push('/settings/notifications')}
        />
        <OptionRow
          icon="shield"
          title="Security & privacy"
          value={preferences.biometricEnabled ? 'App lock on' : 'Off'}
          onPress={() => router.push('/settings/security')}
        />
      </Card>

      <AppText variant="caption" muted uppercase style={{ marginBottom: spacing.xs }}>
        Data
      </AppText>
      <Card padding={0} style={{ paddingHorizontal: spacing.md, marginBottom: spacing.lg }}>
        <OptionRow icon="database" title="Export & import" description="CSV backup and restore" onPress={() => router.push('/settings/data')} />
        <OptionRow icon="info" title="About Spendly" value={`v${Constants.expoConfig?.version ?? '1.0.0'}`} onPress={() => router.push('/settings/about')} />
      </Card>

      <Card padding={0} style={{ paddingHorizontal: spacing.md, marginBottom: spacing.lg }}>
        <OptionRow icon="rotate" title="Reset application data" onPress={confirmReset} destructive />
      </Card>

      <View style={[styles.note, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
        <Icon name="lock" size={14} color={colors.accent} />
        <AppText variant="caption" muted style={{ marginLeft: spacing.xs, flex: 1 }}>
          Spendly has no cloud sync. Use Export to keep an external copy — your data cannot be
          restored automatically if you uninstall the app.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.lg,
  },
});
