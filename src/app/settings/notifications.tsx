import React, { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import * as Notifications from 'expo-notifications';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Screen } from '../../components/ui/Screen';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ToggleRow } from '../../components/forms/OptionRow';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import {
  ensureNotificationChannel,
  requestNotificationPermission,
} from '../../services/notifications';

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const preferences = useAppStore((state) => state.preferences);
  const setPreferences = useAppStore((state) => state.setPreferences);
  const [busy, setBusy] = useState(false);

  const toggle = async (value: boolean) => {
    if (!value) {
      await setPreferences({ notificationsEnabled: false });
      return;
    }
    setBusy(true);
    const granted = await requestNotificationPermission();
    setBusy(false);
    await setPreferences({ notificationsEnabled: granted });
    if (!granted) {
      Alert.alert(
        'Permission not granted',
        'Notifications are disabled at the system level. You can enable them for Spendly in your device settings.',
      );
    }
  };

  const sendTest = async () => {
    try {
      await ensureNotificationChannel();
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Spendly is watching your budgets',
          body: 'This is what a budget alert looks like. You are in control.',
        },
        trigger: null,
      });
    } catch (error) {
      Alert.alert('Could not send', error instanceof Error ? error.message : 'Unknown error');
    }
  };

  return (
    <Screen scroll>
      <ScreenHeader title="Notifications" subtitle="Local alerts only — nothing leaves your device" />

      <Card padding={0} style={{ paddingHorizontal: spacing.md }}>
        <ToggleRow
          icon="bell-ring"
          title="Enable notifications"
          description="Budget warnings at 90% and when exceeded"
          value={preferences.notificationsEnabled}
          onValueChange={toggle}
        />
      </Card>

      <Card style={{ marginTop: spacing.md }} padding={spacing.md}>
        <AppText variant="body" weight="semibold">
          What you will receive
        </AppText>
        <View style={{ marginTop: spacing.xs, gap: 6 }}>
          {[
            'A warning when a budget reaches 90% of its limit',
            'An alert when a budget is exceeded',
            'Reminders for scheduled recurring transactions',
          ].map((line) => (
            <AppText key={line} variant="caption" muted>
              • {line}
            </AppText>
          ))}
        </View>
        <AppText variant="caption" muted style={{ marginTop: spacing.sm }}>
          Budget alerts fire at most once per day per budget, so you are never spammed.
        </AppText>
      </Card>

      <Button
        label={busy ? 'Checking permission…' : 'Send a test notification'}
        variant="secondary"
        onPress={sendTest}
        fullWidth
        style={{ marginTop: spacing.lg }}
      />

      <View style={[styles.note, { backgroundColor: colors.surfaceAlt }]}>
        <AppText variant="caption" muted>
          Notifications require permission from your device. Spendly never sends push
          notifications from a server because there is no server.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: 14,
  },
});
