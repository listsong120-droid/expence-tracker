import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AppText } from '../../components/ui/AppText';
import { Card } from '../../components/ui/Card';
import { Screen } from '../../components/ui/Screen';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ToggleRow } from '../../components/forms/OptionRow';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import {
  authenticate,
  clearLock,
  getBiometricAvailability,
  isLockEnabled,
  setLockEnabled,
  type BiometricAvailability,
} from '../../services/security';
import { haptics } from '../../services/haptics';

export default function SecurityScreen() {
  const { colors } = useTheme();
  const preferences = useAppStore((state) => state.preferences);
  const setPreferences = useAppStore((state) => state.setPreferences);
  const [availability, setAvailability] = useState<BiometricAvailability | null>(null);
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    getBiometricAvailability().then(setAvailability);
    isLockEnabled().then(setLocked);
  }, []);

  const toggleLock = async (value: boolean) => {
    if (!value) {
      await setLockEnabled(false);
      await setPreferences({ biometricEnabled: false });
      setLocked(false);
      return;
    }

    const support = availability ?? (await getBiometricAvailability());
    if (!support.available || !support.enrolled) {
      Alert.alert(
        'Biometrics unavailable',
        'Set up Face ID or a fingerprint in your device settings first.',
      );
      return;
    }

    const approved = await authenticate('Enable the Spendly app lock');
    if (!approved) return;
    await setLockEnabled(true);
    await setPreferences({ biometricEnabled: true });
    setLocked(true);
    haptics.success();
  };

  return (
    <Screen scroll>
      <ScreenHeader title="Security & privacy" subtitle="Your ledger never leaves this device" />

      <Card padding={0} style={{ paddingHorizontal: spacing.md }}>
        <ToggleRow
          icon="fingerprint"
          title={`Biometric app lock${availability ? ` (${availability.label})` : ''}`}
          description="Ask for Face ID or fingerprint when Spendly opens"
          value={preferences.biometricEnabled && locked}
          onValueChange={toggleLock}
        />
      </Card>

      {availability && (!availability.available || !availability.enrolled) ? (
        <View style={[styles.note, { backgroundColor: colors.surfaceAlt, marginTop: spacing.sm }]}>
          <AppText variant="caption" muted>
            No biometrics are enrolled on this device, so the app lock cannot be enabled yet.
          </AppText>
        </View>
      ) : null}

      <Card style={{ marginTop: spacing.lg }} padding={spacing.md}>
        <AppText variant="body" weight="semibold">
          How your data is protected
        </AppText>
        <View style={{ gap: 6, marginTop: spacing.xs }}>
          {[
            'Transactions live in a local SQLite database — no cloud account exists.',
            'The app-lock marker is stored in the device secure store.',
            'No passwords or payment credentials are stored by Spendly.',
            'Private financial amounts are never written to logs.',
            'Exports are written to the cache directory and shared only when you choose.',
          ].map((line) => (
            <AppText key={line} variant="caption" muted>
              • {line}
            </AppText>
          ))}
        </View>
      </Card>

      <Card style={{ marginTop: spacing.sm }} padding={spacing.md}>
        <AppText variant="caption" muted>
          Local backup limitation: uninstalling Spendly or clearing app data removes the database.
          Export a CSV regularly if you need a durable copy.
        </AppText>
      </Card>

      {locked ? (
        <TextButton
          label="Turn off app lock"
          onPress={async () => {
            await clearLock();
            await setPreferences({ biometricEnabled: false });
            setLocked(false);
          }}
          color={colors.expense}
        />
      ) : null}
    </Screen>
  );
}

function TextButton({ label, onPress, color }: { label: string; onPress: () => void; color: string }) {
  return (
    <AppText
      variant="body"
      weight="semibold"
      color={color}
      align="center"
      onPress={onPress}
      style={{ marginTop: spacing.lg }}
    >
      {label}
    </AppText>
  );
}

const styles = StyleSheet.create({
  note: {
    padding: spacing.md,
    borderRadius: 14,
  },
});
