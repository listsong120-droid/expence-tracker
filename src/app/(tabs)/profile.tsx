import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { Input } from '../../components/ui/Input';
import { Screen } from '../../components/ui/Screen';
import { Sheet } from '../../components/ui/Sheet';
import { OptionRow } from '../../components/forms/OptionRow';
import { TAB_BAR_HEIGHT } from '../../components/navigation/TabBar';
import { spacing, radii } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import { formatCurrency } from '../../utils/currency';
import { haptics } from '../../services/haptics';

export default function ProfileScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAppStore((state) => state.user);
  const preferences = useAppStore((state) => state.preferences);
  const accounts = useAppStore((state) => state.accounts);
  const goals = useAppStore((state) => state.goals);
  const saveUserName = useAppStore((state) => state.saveUserName);
  const [editOpen, setEditOpen] = useState(false);
  const [draftName, setDraftName] = useState(user?.name ?? '');

  const initials = (user?.name ?? 'Spendly User')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const totalBalance = accounts.reduce((sum, account) => sum + account.currentBalance, 0);
  const version = Constants.expoConfig?.version ?? '1.0.0';

  const onSaveName = async () => {
    await saveUserName(draftName);
    haptics.success();
    setEditOpen(false);
  };

  return (
    <Screen
      scroll
      contentContainerStyle={{ paddingTop: spacing.sm }}
      bottomInset={TAB_BAR_HEIGHT + insets.bottom + 100}
    >
      <AppText variant="display">Profile</AppText>
      <AppText variant="caption" muted style={{ marginBottom: spacing.lg }}>
        Your app, your rules
      </AppText>

      <Card style={{ marginBottom: spacing.lg }}>
        <View style={styles.identityRow}>
          <View style={[styles.avatar, { backgroundColor: colors.secondarySoft, borderColor: colors.border }]}>
            <AppText variant="heading" weight="bold" color={colors.secondary}>
              {initials}
            </AppText>
          </View>
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <AppText variant="title" numberOfLines={1}>
              {user?.name || 'Spendly User'}
            </AppText>
            <AppText variant="caption" muted>
              Local profile · {preferences.currency}
            </AppText>
          </View>
          <Button
            label="Edit"
            variant="soft"
            size="sm"
            onPress={() => {
              setDraftName(user?.name ?? '');
              setEditOpen(true);
            }}
          />
        </View>

        <View style={[styles.statRow, { borderTopColor: colors.borderSoft }]}>
          <View style={styles.stat}>
            <AppText variant="micro" muted uppercase>
              Accounts
            </AppText>
            <AppText variant="title" weight="bold">
              {accounts.length}
            </AppText>
          </View>
          <View style={styles.stat}>
            <AppText variant="micro" muted uppercase>
              Goals
            </AppText>
            <AppText variant="title" weight="bold">
              {goals.length}
            </AppText>
          </View>
          <View style={styles.stat}>
            <AppText variant="micro" muted uppercase>
              Balance
            </AppText>
            <AppText variant="bodyLg" weight="bold" tabular numberOfLines={1} adjustsFontSizeToFit>
              {formatCurrency(totalBalance, preferences.currency, {
                masked: preferences.hideBalances,
                decimals: 0,
              })}
            </AppText>
          </View>
        </View>
      </Card>

      <AppText variant="caption" muted uppercase style={{ marginBottom: spacing.xs }}>
        Money
      </AppText>
      <Card padding={0} style={{ paddingHorizontal: spacing.md, marginBottom: spacing.lg }}>
        <OptionRow icon="wallet" title="Accounts" description="Cash, bank, savings and cards" onPress={() => router.push('/accounts')} />
        <OptionRow icon="shapes" title="Categories" description="Organise how you spend" onPress={() => router.push('/categories')} />
        <OptionRow icon="target" title="Savings goals" description="Track progress towards what matters" onPress={() => router.push('/goals')} />
        <OptionRow icon="repeat" title="Recurring transactions" description="Rent, subscriptions and salary" onPress={() => router.push('/recurring')} />
        <OptionRow icon="gauge" title="Budgets" description="Monthly and weekly limits" onPress={() => router.push('/(tabs)/budgets')} />
        <OptionRow icon="search" title="Smart search" description="Ask questions in plain English" onPress={() => router.push('/search')} />
      </Card>

      <AppText variant="caption" muted uppercase style={{ marginBottom: spacing.xs }}>
        Preferences
      </AppText>
      <Card padding={0} style={{ paddingHorizontal: spacing.md, marginBottom: spacing.lg }}>
        <OptionRow
          icon="palette"
          title="Appearance"
          value={preferences.themeMode === 'system' ? 'System' : preferences.themeMode === 'light' ? 'Light' : 'Dark'}
          onPress={() => router.push('/settings/appearance')}
        />
        <OptionRow icon="coins" title="Currency" value={preferences.currency} onPress={() => router.push('/settings/currency')} />
        <OptionRow
          icon="bell"
          title="Notifications"
          value={preferences.notificationsEnabled ? 'On' : 'Off'}
          onPress={() => router.push('/settings/notifications')}
        />
        <OptionRow
          icon="shield"
          title="Security & privacy"
          value={preferences.biometricEnabled ? 'App lock on' : 'Off'}
          onPress={() => router.push('/settings/security')}
        />
      </Card>

      <AppText variant="caption" muted uppercase style={{ marginBottom: spacing.xs }}>
        Data
      </AppText>
      <Card padding={0} style={{ paddingHorizontal: spacing.md, marginBottom: spacing.lg }}>
        <OptionRow icon="database" title="Export & import" description="CSV backup of your ledger" onPress={() => router.push('/settings/data')} />
        <OptionRow icon="settings" title="All settings" onPress={() => router.push('/settings')} />
        <OptionRow icon="info" title="About Spendly" value={`v${version}`} onPress={() => router.push('/settings/about')} />
      </Card>

      <View style={[styles.privacyNote, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
        <Icon name="lock" size={14} color={colors.accent} />
        <AppText variant="caption" muted style={{ marginLeft: spacing.xs, flex: 1 }}>
          Spendly stores everything locally with SQLite. No account, no cloud sync and no analytics
          SDK — your ledger stays on this device.
        </AppText>
      </View>

      <Sheet
        visible={editOpen}
        onClose={() => setEditOpen(false)}
        title="Display name"
        subtitle="Used for the greeting on your dashboard."
        footer={<Button label="Save" onPress={onSaveName} fullWidth />}
      >
        <Input label="Name" value={draftName} onChangeText={setDraftName} placeholder="Your name" autoCapitalize="words" />
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 58,
    height: 58,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  statRow: {
    flexDirection: 'row',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  stat: {
    flex: 1,
    gap: 2,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing.lg,
  },
});
