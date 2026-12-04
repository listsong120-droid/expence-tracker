import React from 'react';
import { StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { AppText } from '../../components/ui/AppText';
import { Card } from '../../components/ui/Card';
import { Logo, Wordmark } from '../../components/ui/Logo';
import { Screen } from '../../components/ui/Screen';
import { ScreenHeader } from '../../components/ui/ScreenHeader';
import { spacing } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';

export default function AboutScreen() {
  const preferences = useAppStore((state) => state.preferences);
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Screen scroll>
      <ScreenHeader title="About" subtitle={`Spendly ${version}`} />

      <View style={styles.hero}>
        <Logo size={64} />
        <View style={{ height: spacing.md }} />
        <Wordmark size="title" />
        <AppText variant="caption" muted style={{ marginTop: 4 }}>
          Your money. Your control.
        </AppText>
      </View>

      <Card style={{ marginBottom: spacing.md }} padding={spacing.md}>
        <AppText variant="body" weight="semibold">
          What Spendly does
        </AppText>
        <AppText variant="caption" muted style={{ marginTop: 4 }}>
          A local-first personal expense tracker: accounts and transfers, unlimited categories,
          budgets with warnings, savings goals, recurring entries, CSV backup and analytics — all
          computed from the transactions you record.
        </AppText>
      </Card>

      <Card style={{ marginBottom: spacing.md }} padding={spacing.md}>
        <AppText variant="body" weight="semibold">
          Privacy
        </AppText>
        <AppText variant="caption" muted style={{ marginTop: 4 }}>
          There is no account, no analytics SDK and no network sync. Your SQLite database lives in
          this app’s private storage. Deleting the app or clearing its data removes everything
          permanently.
        </AppText>
      </Card>

      <Card padding={spacing.md}>
        <AppText variant="body" weight="semibold">
          Current configuration
        </AppText>
        <View style={{ marginTop: spacing.xs, gap: 4 }}>
          <Row label="Version" value={version} />
          <Row label="Display currency" value={preferences.currency} />
          <Row label="Theme" value={preferences.themeMode} />
          <Row label="Language" value={preferences.language} />
          <Row label="Runtime" value={`Expo SDK ${Constants.expoConfig?.sdkVersion ?? '58'}`} />
        </View>
      </Card>

      <View style={{ height: spacing.xl }} />
      <AppText variant="micro" muted align="center">
        Built with Expo, React Native, SQLite and Reanimated.
      </AppText>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { borderBottomColor: colors.borderSoft }]}>
      <AppText variant="caption" muted>
        {label}
      </AppText>
      <AppText variant="caption" weight="medium">
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
