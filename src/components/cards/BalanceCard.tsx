import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { radii, softShadow, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { CurrencyCode } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';

export interface BalanceCardProps {
  balance: number;
  currency: string;
  income: number;
  expense: number;
  changePercent: number;
  masked: boolean;
  onToggleMask: () => void;
  otherBalances: { currency: CurrencyCode; amount: number }[];
}

export function BalanceCard({
  balance,
  currency,
  income,
  expense,
  changePercent,
  masked,
  onToggleMask,
  otherBalances,
}: BalanceCardProps) {
  const { colors } = useTheme();
  const spendingUp = changePercent > 0;

  return (
    <Animated.View entering={FadeInDown.duration(420)} style={[styles.wrapper, softShadow]}>
      <LinearGradient
        colors={[colors.gradientStart, colors.gradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={[styles.glow, { backgroundColor: colors.accent }]} />
        <View style={[styles.glowSmall, { backgroundColor: colors.secondary }]} />

        <View style={styles.headerRow}>
          <View>
            <AppText variant="micro" uppercase color="rgba(247,248,250,0.62)">
              Total available balance
            </AppText>
            <AppText variant="hero" color="#F7F8FA" tabular style={{ marginTop: 6 }} numberOfLines={1}>
              {formatCurrency(balance, currency, { masked })}
            </AppText>
          </View>
          <IconButton
            name={masked ? 'eye-off' : 'eye'}
            accessibilityLabel={masked ? 'Show balance' : 'Hide balance'}
            onPress={onToggleMask}
            backgroundColor="rgba(255,255,255,0.08)"
            color="#F7F8FA"
          />
        </View>

        {otherBalances.length > 0 ? (
          <AppText variant="caption" color="rgba(247,248,250,0.62)" style={{ marginTop: 2 }}>
            +
            {otherBalances
              .map((entry) => ` ${formatCurrency(entry.amount, entry.currency, { masked })} ${entry.currency}`)
              .join(' ·')}
          </AppText>
        ) : null}

        <View style={styles.divider} />

        <View style={styles.footer}>
          <View style={styles.metric}>
            <View style={styles.metricLabel}>
              <Icon name="arrow-down-left" size={13} color={colors.income} />
              <AppText variant="micro" uppercase color="rgba(247,248,250,0.6)" style={{ marginLeft: 5 }}>
                Income
              </AppText>
            </View>
            <AppText variant="bodyLg" weight="semibold" color="#F7F8FA" tabular>
              {formatCurrency(income, currency, { masked, decimals: null })}
            </AppText>
          </View>

          <View style={styles.metric}>
            <View style={styles.metricLabel}>
              <Icon name="arrow-up-right" size={13} color={colors.expense} />
              <AppText variant="micro" uppercase color="rgba(247,248,250,0.6)" style={{ marginLeft: 5 }}>
                Expenses
              </AppText>
            </View>
            <AppText variant="bodyLg" weight="semibold" color="#F7F8FA" tabular>
              {formatCurrency(expense, currency, { masked, decimals: null })}
            </AppText>
          </View>

          <View style={[styles.changePill, { backgroundColor: spendingUp ? 'rgba(255,122,144,0.16)' : 'rgba(85,214,167,0.16)' }]}>
            <Icon
              name={spendingUp ? 'trending-up' : 'trending-down'}
              size={12}
              color={spendingUp ? colors.expense : colors.income}
            />
            <AppText
              variant="micro"
              weight="semibold"
              color={spendingUp ? colors.expense : colors.income}
              style={{ marginLeft: 4 }}
            >
              {`${Math.abs(Math.round(changePercent))}%`}
            </AppText>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: radii.xxl,
    marginBottom: spacing.lg,
  },
  card: {
    borderRadius: radii.xxl,
    padding: spacing.lg,
    overflow: 'hidden',
  },
  glow: {
    position: 'absolute',
    width: 180,
    height: 180,
    borderRadius: 90,
    top: -90,
    right: -50,
    opacity: 0.16,
  },
  glowSmall: {
    position: 'absolute',
    width: 120,
    height: 120,
    borderRadius: 60,
    bottom: -70,
    left: -30,
    opacity: 0.18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(247,248,250,0.14)',
    marginVertical: spacing.md,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  metric: {
    flex: 1,
  },
  metricLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  changePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
});
