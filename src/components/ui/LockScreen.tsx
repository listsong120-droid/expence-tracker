import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { authenticate, getBiometricAvailability } from '../../services/security';
import { haptics } from '../../services/haptics';
import { AppText } from './AppText';
import { Button } from './Button';
import { Icon } from './Icon';
import { Logo } from './Logo';

export function LockScreen({ onUnlocked }: { onUnlocked: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [label, setLabel] = useState('biometrics');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const unlock = async () => {
    setBusy(true);
    setError(null);
    const success = await authenticate('Unlock Spendly');
    setBusy(false);
    if (success) {
      haptics.success();
      onUnlocked();
    } else {
      setError('Authentication was cancelled. Try again to open Spendly.');
    }
  };

  useEffect(() => {
    getBiometricAvailability().then((availability) => {
      setLabel(availability.label.toLowerCase());
      if (availability.enrolled) {
        unlock();
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: colors.background, paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.xl },
      ]}
    >
      <Logo size={72} />
      <AppText variant="heading" style={{ marginTop: spacing.lg }}>
        Spendly is locked
      </AppText>
      <AppText variant="caption" muted align="center" style={{ marginTop: spacing.xs, maxWidth: 260 }}>
        Your financial data stays on this device. Unlock with {label} to continue.
      </AppText>

      <View style={[styles.iconCircle, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
        <Icon name="fingerprint" size={30} color={colors.accent} />
      </View>

      {error ? (
        <AppText variant="caption" color={colors.expense} align="center" style={{ marginBottom: spacing.sm }}>
          {error}
        </AppText>
      ) : null}

      <Button label="Unlock" onPress={unlock} loading={busy} fullWidth style={{ marginTop: spacing.lg }} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xl,
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.xxl,
  },
});
