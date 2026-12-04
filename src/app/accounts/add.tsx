import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Chip } from '../../components/ui/Chip';
import { Icon } from '../../components/ui/Icon';
import { Input } from '../../components/ui/Input';
import { Screen } from '../../components/ui/Screen';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { ColorPicker } from '../../components/forms/ColorIconPicker';
import { spacing, radii } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import { ACCOUNT_TYPES } from '../../constants/categories';
import { CURRENCIES, parseAmount } from '../../utils/currency';
import type { Account, AccountType, CurrencyCode } from '../../types';
import { createAccount, getAccount, updateAccount } from '../../database/repositories/accounts';
import { haptics } from '../../services/haptics';

const ACCOUNT_ICONS: Record<AccountType, string> = {
  cash: 'wallet',
  bank: 'landmark',
  savings: 'piggy-bank',
  credit: 'credit-card',
  custom: 'dollar',
};

export default function AccountFormScreen() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const preferences = useAppStore((state) => state.preferences);
  const reload = useAppStore((state) => state.reload);

  const [existing, setExisting] = useState<Account | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('cash');
  const [openingBalance, setOpeningBalance] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(preferences.currency);
  const [color, setColor] = useState('#B8F36B');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    getAccount(String(id)).then((account) => {
      if (!account) return;
      setExisting(account);
      setName(account.name);
      setType(account.type);
      setOpeningBalance(String(account.openingBalance));
      setCurrency(account.currency);
      setColor(account.color);
    });
  }, [id]);

  const save = async () => {
    if (!name.trim()) {
      setError('Give this account a name.');
      return;
    }
    const balance = parseAmount(openingBalance);
    try {
      const payload = {
        name: name.trim(),
        type,
        openingBalance: balance,
        currency,
        color,
        icon: ACCOUNT_ICONS[type],
      };
      if (existing) await updateAccount(existing.id, payload);
      else await createAccount(payload);
      await reload();
      haptics.success();
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The account could not be saved.');
    }
  };

  return (
    <Screen scroll>
      <ScreenHeader title={existing ? 'Edit account' : 'New account'} subtitle="Balances update from every transaction" />

      <Input label="Account name" value={name} onChangeText={setName} placeholder="e.g. HDFC Savings" />

      <AppText variant="caption" muted uppercase style={{ marginTop: spacing.lg }}>
        Account type
      </AppText>
      <View style={styles.row}>
        {ACCOUNT_TYPES.map((option) => (
          <Chip
            key={option.value}
            label={option.label}
            selected={type === option.value}
            onPress={() => setType(option.value)}
            icon={<Icon name={option.icon} size={12} color={type === option.value ? colors.onAccent : colors.textMuted} />}
          />
        ))}
      </View>

      <Input
        label="Opening balance"
        value={openingBalance}
        onChangeText={(text) => setOpeningBalance(text.replace(/[^0-9.-]/g, ''))}
        keyboardType="numbers-and-punctuation"
        placeholder="0"
        containerStyle={{ marginTop: spacing.lg }}
        hint="This is the balance before Spendly starts tracking."
      />

      <AppText variant="caption" muted uppercase style={{ marginTop: spacing.lg }}>
        Currency
      </AppText>
      <View style={styles.row}>
        {CURRENCIES.map((option) => (
          <Chip
            key={option.code}
            label={`${option.symbol} ${option.code}`}
            selected={currency === option.code}
            onPress={() => !existing && setCurrency(option.code)}
          />
        ))}
      </View>
      {existing ? (
        <AppText variant="caption" muted style={{ marginTop: spacing.xs }}>
          Currency is fixed once an account exists so recorded amounts are never converted.
        </AppText>
      ) : null}

      <ColorPicker value={color} onChange={setColor} />

      <Card style={{ marginTop: spacing.lg }} padding={spacing.md}>
        <View style={styles.previewRow}>
          <View style={[styles.previewIcon, { backgroundColor: `${color}22` }]}>
            <Icon name={ACCOUNT_ICONS[type]} size={18} color={color} />
          </View>
          <View style={{ marginLeft: spacing.sm }}>
            <AppText variant="body" weight="semibold">
              {name || 'Account preview'}
            </AppText>
            <AppText variant="caption" muted>
              {type} · {currency}
            </AppText>
          </View>
        </View>
      </Card>

      {error ? (
        <AppText variant="caption" color={colors.expense} style={{ marginTop: spacing.md }}>
          {error}
        </AppText>
      ) : null}

      <Button label={existing ? 'Save account' : 'Create account'} onPress={save} fullWidth size="lg" style={{ marginTop: spacing.lg }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  previewIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
