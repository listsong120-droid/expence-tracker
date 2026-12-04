import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { radii, spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { Account } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { haptics } from '../../services/haptics';
import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';
import { PressableScale } from '../ui/PressableScale';

export interface AccountPickerProps {
  accounts: Account[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  label: string;
  excludeId?: string | null;
  error?: string | null;
}

export function AccountPicker({ accounts, selectedId, onSelect, label, excludeId, error }: AccountPickerProps) {
  const { colors } = useTheme();
  const visible = accounts.filter((account) => !account.archived && account.id !== excludeId);

  return (
    <View style={{ marginTop: spacing.lg }}>
      <View style={styles.header}>
        <AppText variant="caption" muted uppercase>
          {label}
        </AppText>
        {error ? (
          <AppText variant="caption" color={colors.expense}>
            {error}
          </AppText>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: spacing.sm, paddingVertical: spacing.xs, paddingRight: spacing.lg }}
      >
        {visible.map((account) => {
          const selected = account.id === selectedId;
          return (
            <PressableScale
              key={account.id}
              onPress={() => {
                haptics.select();
                onSelect(account.id);
              }}
              haptic="none"
              style={[
                styles.chip,
                {
                  backgroundColor: selected ? `${account.color}22` : colors.surfaceAlt,
                  borderColor: selected ? account.color : colors.border,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected }}
            >
              <View style={styles.row}>
                <Icon name={account.icon} size={14} color={account.color} />
                <AppText variant="caption" weight="semibold" numberOfLines={1} style={{ marginLeft: 5 }}>
                  {account.name}
                </AppText>
              </View>
              <AppText variant="micro" muted tabular style={{ marginTop: 4 }}>
                {formatCurrency(account.currentBalance, account.currency, { decimals: 0 })}
              </AppText>
            </PressableScale>
          );
        })}
        {visible.length === 0 ? (
          <AppText variant="caption" muted>
            Add an account to continue.
          </AppText>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    minWidth: 104,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
