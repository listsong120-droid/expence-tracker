import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../../components/ui/AppText';
import { Card } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { PressableScale } from '../../components/ui/PressableScale';
import { Screen } from '../../components/ui/Screen';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { CURRENCIES, formatCurrency } from '../../utils/currency';
import { spacing, radii } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import { haptics } from '../../services/haptics';

export default function CurrencyScreen() {
  const { colors } = useTheme();
  const preferences = useAppStore((state) => state.preferences);
  const setPreferences = useAppStore((state) => state.setPreferences);

  return (
    <Screen scroll>
      <ScreenHeader title="Currency" subtitle="Display currency for new money" />

      <View style={{ gap: spacing.xs }}>
        {CURRENCIES.map((currency) => {
          const selected = preferences.currency === currency.code;
          return (
            <PressableScale
              key={currency.code}
              haptic="select"
              onPress={async () => {
                haptics.select();
                await setPreferences({ currency: currency.code });
              }}
              style={[
                styles.row,
                {
                  backgroundColor: colors.surface,
                  borderColor: selected ? colors.accent : colors.border,
                },
              ]}
              accessibilityState={{ selected }}
            >
              <View style={[styles.symbol, { backgroundColor: colors.surfaceAlt }]}>
                <AppText variant="title" weight="bold">
                  {currency.symbol}
                </AppText>
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <AppText variant="body" weight="semibold">
                  {currency.name}
                </AppText>
                <AppText variant="caption" muted>
                  {currency.code} · {formatCurrency(125000, currency.code, { decimals: 0 })}
                </AppText>
              </View>
              {selected ? <Icon name="check-circle" size={18} color={colors.accent} /> : null}
            </PressableScale>
          );
        })}
      </View>

      <Card style={{ marginTop: spacing.lg }} padding={spacing.md}>
        <AppText variant="body" weight="semibold" style={{ marginBottom: 4 }}>
          No silent conversions
        </AppText>
        <AppText variant="caption" muted>
          Each account keeps its own currency and every transaction stores the currency it was
          recorded in. Changing your display currency updates formatting and which balances the
          dashboard highlights — it never rewrites or converts existing amounts.
        </AppText>
      </Card>

      <Card style={{ marginTop: spacing.sm }} padding={spacing.md}>
        <AppText variant="caption" muted>
          Amounts always use the account’s currency. To track a second currency, create a second
          account with that currency.
        </AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  symbol: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
