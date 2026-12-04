import React from 'react';
import { StyleSheet, View } from 'react-native';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { TransactionType } from '../../types';
import { haptics } from '../../services/haptics';
import { AppText } from '../ui/AppText';
import { Icon, type IconName } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';

const OPTIONS: { value: TransactionType; label: string; icon: IconName }[] = [
  { value: 'expense', label: 'Expense', icon: 'arrow-up-right' },
  { value: 'income', label: 'Income', icon: 'arrow-down-left' },
  { value: 'transfer', label: 'Transfer', icon: 'arrow-left-right' },
];

export function TypeSelector({
  value,
  onChange,
}: {
  value: TransactionType;
  onChange: (value: TransactionType) => void;
}) {
  const { colors } = useTheme();

  const tint = (type: TransactionType) =>
    type === 'expense' ? colors.expense : type === 'income' ? colors.income : colors.secondary;

  return (
    <View style={[styles.container, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
      {OPTIONS.map((option) => {
        const selected = option.value === value;
        return (
          <PressableScale
            key={option.value}
            onPress={() => {
              haptics.select();
              onChange(option.value);
            }}
            haptic="none"
            style={[
              styles.option,
              selected && { backgroundColor: colors.surface, borderColor: tint(option.value) },
            ]}
            accessibilityRole="button"
            accessibilityState={{ selected }}
          >
            <Icon name={option.icon} size={14} color={selected ? tint(option.value) : colors.textMuted} />
            <AppText
              variant="caption"
              weight="semibold"
              color={selected ? colors.text : colors.textMuted}
              style={{ marginLeft: 5 }}
            >
              {option.label}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radii.pill,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  option: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: 'transparent',
  },
});
