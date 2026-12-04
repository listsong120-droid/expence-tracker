import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { formatCurrency } from '../../utils/currency';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';
import { Icon, type IconName } from '../ui/Icon';

export interface SummaryCardProps {
  label: string;
  amount: number;
  currency: string;
  icon: IconName;
  tint: string;
  masked: boolean;
  delay?: number;
}

export function SummaryCard({ label, amount, currency, icon, tint, masked, delay = 0 }: SummaryCardProps) {
  const { colors } = useTheme();

  return (
    <Animated.View entering={FadeInUp.delay(delay).duration(360)} style={{ flex: 1 }}>
      <Card padding={spacing.md} style={styles.card}>
        <View style={[styles.iconWrap, { backgroundColor: `${tint}22` }]}>
          <Icon name={icon} size={15} color={tint} />
        </View>
        <AppText variant="micro" muted uppercase style={{ marginTop: spacing.sm }} numberOfLines={1}>
          {label}
        </AppText>
        <AppText
          variant="bodyLg"
          weight="bold"
          tabular
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ marginTop: 2, color: colors.text }}
        >
          {formatCurrency(amount, currency, { masked, decimals: 0 })}
        </AppText>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
