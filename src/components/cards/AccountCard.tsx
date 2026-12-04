import React from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import type { Account } from '../../types';
import { formatCurrency } from '../../utils/currency';
import { AppText } from '../ui/AppText';
import { Card } from '../ui/Card';
import { Icon } from '../ui/Icon';
import { IconButton } from '../ui/IconButton';
import { PressableScale } from '../ui/PressableScale';

export interface AccountCardProps {
  account: Account;
  masked: boolean;
  onPress: () => void;
  menuLabel?: string;
  onMenu?: () => void;
}

export function AccountCard({ account, masked, onPress, onMenu, menuLabel = 'Account options' }: AccountCardProps) {
  const { colors } = useTheme();

  return (
    <PressableScale onPress={onPress} haptic="tap" style={{ marginBottom: spacing.sm }}>
      <Card>
      <View style={styles.row}>
        <View style={[styles.iconWrap, { backgroundColor: `${account.color}22` }]}>
          <Icon name={account.icon} size={18} color={account.color} />
        </View>

        <View style={{ flex: 1, marginLeft: spacing.sm }}>
          <AppText variant="bodyLg" weight="semibold" numberOfLines={1}>
            {account.name}
          </AppText>
          <AppText variant="caption" muted style={{ marginTop: 1 }}>
            {account.type.charAt(0).toUpperCase() + account.type.slice(1)}
            {account.archived ? ' · Archived' : ''}
          </AppText>
        </View>

        <View style={{ alignItems: 'flex-end', marginRight: spacing.xs }}>
          <AppText
            variant="bodyLg"
            weight="bold"
            tabular
            color={account.currentBalance < 0 ? colors.expense : colors.text}
          >
            {formatCurrency(account.currentBalance, account.currency, { masked })}
          </AppText>
          <AppText variant="micro" muted uppercase style={{ marginTop: 1 }}>
            {account.currency}
          </AppText>
        </View>

        {onMenu ? (
          <IconButton
            name="chevron-right"
            size={16}
            accessibilityLabel={menuLabel}
            onPress={onMenu}
            backgroundColor="transparent"
            color={colors.textMuted}
            style={{ width: 28, height: 36 }}
          />
        ) : null}
        </View>
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
