import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeIn, FadeInRight } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { AppText } from '../../components/ui/AppText';
import { Button } from '../../components/ui/Button';
import { Chip } from '../../components/ui/Chip';
import { Icon } from '../../components/ui/Icon';
import { Input } from '../../components/ui/Input';
import { Logo } from '../../components/ui/Logo';
import { PressableScale } from '../../components/ui/PressableScale';
import { ToggleRow } from '../../components/forms/OptionRow';
import { CURRENCIES, parseAmount } from '../../utils/currency';
import { useTheme } from '../../hooks/useTheme';
import { spacing, radii } from '../../constants/theme';
import type { CurrencyCode, ThemeMode } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { createBudget } from '../../database/repositories/budgets';
import { todayISO } from '../../utils/date';
import { requestNotificationPermission } from '../../services/notifications';
import { authenticate, getBiometricAvailability, setLockEnabled } from '../../services/security';
import { haptics } from '../../services/haptics';

const FOCUS_OPTIONS = ['Daily tracking', 'Budgets', 'Savings goals', 'Recurring bills'];

const THEMES: { value: ThemeMode; label: string; icon: 'moon' | 'sun' | 'phone' }[] = [
  { value: 'dark', label: 'Dark', icon: 'moon' },
  { value: 'light', label: 'Light', icon: 'sun' },
  { value: 'system', label: 'System', icon: 'phone' },
];

function Illustration() {
  const { colors } = useTheme();
  return (
    <Animated.View entering={FadeIn.duration(500)} style={{ marginTop: spacing.lg }}>
      <LinearGradient
        colors={[colors.gradientStart, colors.gradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.illustration}
      >
        <View style={[styles.glow, { backgroundColor: colors.accent }]} />
        <AppText variant="micro" uppercase color="rgba(247,248,250,0.6)">
          This month
        </AppText>
        <AppText variant="display" color="#F7F8FA" tabular style={{ marginTop: 4 }}>
          ₹1,25,400
        </AppText>

        <Svg width="100%" height={54} style={{ marginTop: spacing.sm }} viewBox="0 0 240 54">
          <Path
            d="M0 44 C 24 40, 40 20, 62 26 C 84 32, 96 12, 120 18 C 146 25, 158 6, 182 12 C 206 18, 216 4, 240 8"
            stroke={colors.accent}
            strokeWidth={2.5}
            fill="none"
            strokeLinecap="round"
          />
        </Svg>

        <View style={styles.illustrationRow}>
          {[
            { label: 'Food', tint: colors.expense, icon: 'utensils' as const },
            { label: 'Saved', tint: colors.income, icon: 'piggy-bank' as const },
            { label: 'Budget', tint: colors.warning, icon: 'gauge' as const },
          ].map((item) => (
            <View key={item.label} style={styles.pill}>
              <Icon name={item.icon} size={12} color={item.tint} />
              <AppText variant="micro" color="rgba(247,248,250,0.8)" style={{ marginLeft: 5 }}>
                {item.label}
              </AppText>
            </View>
          ))}
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

export default function OnboardingScreen() {
  const { colors } = useTheme();
  const setPreferences = useAppStore((state) => state.setPreferences);
  const saveUserName = useAppStore((state) => state.saveUserName);
  const reload = useAppStore((state) => state.reload);

  const [step, setStep] = useState(0);
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [themeMode, setThemeMode] = useState<ThemeMode>('dark');
  const [focus, setFocus] = useState<string[]>(['Daily tracking', 'Budgets']);
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');
  const [notifications, setNotifications] = useState(true);
  const [biometrics, setBiometrics] = useState(false);
  const [saving, setSaving] = useState(false);

  const toggleFocus = (value: string) => {
    setFocus((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  };

  const pickTheme = async (mode: ThemeMode) => {
    haptics.select();
    setThemeMode(mode);
    await setPreferences({ themeMode: mode });
  };

  const finish = async () => {
    setSaving(true);
    try {
      const notificationsGranted = notifications ? await requestNotificationPermission() : false;

      let biometricsEnabled = false;
      if (biometrics) {
        const availability = await getBiometricAvailability();
        if (availability.available && availability.enrolled) {
          const approved = await authenticate('Enable biometric lock');
          if (approved) {
            await setLockEnabled(true);
            biometricsEnabled = true;
          }
        } else {
          Alert.alert(
            'Biometrics unavailable',
            'This device has no enrolled biometrics. You can enable the app lock later in Settings.',
          );
        }
      }

      await setPreferences({
        onboardingComplete: true,
        currency,
        themeMode,
        trackingFocus: focus,
        notificationsEnabled: notificationsGranted,
        biometricEnabled: biometricsEnabled,
      });

      if (name.trim()) {
        await saveUserName(name.trim());
      }

      const budgetAmount = parseAmount(budget);
      if (budgetAmount > 0) {
        await createBudget({
          name: 'Monthly budget',
          categoryId: null,
          amount: budgetAmount,
          period: 'monthly',
          currency,
          startDate: todayISO(),
        });
      }

      await reload();
      haptics.success();
      router.replace('/(tabs)');
    } catch (error) {
      Alert.alert(
        'Setup could not be completed',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const next = () => {
    haptics.tap();
    if (step === 3) {
      finish();
      return;
    }
    setStep((current) => current + 1);
  };

  const back = () => {
    if (step === 0) return;
    haptics.tap();
    setStep((current) => current - 1);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: Platform.OS === 'ios' ? 64 : 48, paddingBottom: spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.progressRow}>
          {[0, 1, 2, 3].map((index) => (
            <View
              key={index}
              style={[
                styles.progressDot,
                {
                  backgroundColor: index <= step ? colors.accent : colors.surfaceAlt,
                  width: index === step ? 26 : 8,
                },
              ]}
            />
          ))}
        </View>

        <Animated.View key={step} entering={FadeInRight.duration(280)} style={{ flex: 1 }}>
          {step === 0 ? (
            <View>
              <Logo size={68} />
              <AppText variant="hero" style={{ marginTop: spacing.lg }}>
                Your money.{'\n'}
                <AppText variant="hero" weight="extrabold" color={colors.accent}>
                  Your control.
                </AppText>
              </AppText>
              <AppText variant="bodyLg" muted style={{ marginTop: spacing.sm }}>
                Spendly is a private, offline-first expense tracker built to make every rupee make sense.
              </AppText>

              <Illustration />

              <View style={{ marginTop: spacing.xl, gap: spacing.sm }}>
                {[
                  { icon: 'shield' as const, text: 'Your data never leaves this device' },
                  { icon: 'chart-column' as const, text: 'Live analytics you can actually act on' },
                  { icon: 'gauge' as const, text: 'Budgets that warn you before you overspend' },
                ].map((item) => (
                  <View key={item.text} style={styles.featureRow}>
                    <View style={[styles.featureIcon, { backgroundColor: colors.surfaceAlt }]}>
                      <Icon name={item.icon} size={15} color={colors.accent} />
                    </View>
                    <AppText variant="body" muted style={{ marginLeft: spacing.sm, flex: 1 }}>
                      {item.text}
                    </AppText>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {step === 1 ? (
            <View>
              <AppText variant="display">Make it yours</AppText>
              <AppText variant="body" muted style={{ marginTop: spacing.xs }}>
                Choose how Spendly looks and what you want to track.
              </AppText>

              <Input
                label="Your name (optional)"
                placeholder="e.g. Aarav"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                containerStyle={{ marginTop: spacing.lg }}
              />

              <AppText variant="caption" muted uppercase style={{ marginTop: spacing.xl }}>
                Preferred currency
              </AppText>
              <View style={styles.currencyGrid}>
                {CURRENCIES.map((item) => {
                  const selected = item.code === currency;
                  return (
                    <PressableScale
                      key={item.code}
                      haptic="select"
                      onPress={() => setCurrency(item.code)}
                      style={[
                        styles.currencyCard,
                        {
                          backgroundColor: selected ? colors.accentSoft : colors.surface,
                          borderColor: selected ? colors.accent : colors.border,
                        },
                      ]}
                      accessibilityState={{ selected }}
                    >
                      <AppText variant="title" weight="bold" color={selected ? colors.accent : colors.text}>
                        {item.symbol}
                      </AppText>
                      <AppText variant="micro" muted uppercase style={{ marginTop: 2 }}>
                        {item.code}
                      </AppText>
                    </PressableScale>
                  );
                })}
              </View>

              <AppText variant="caption" muted uppercase style={{ marginTop: spacing.xl }}>
                Theme
              </AppText>
              <View style={styles.themeRow}>
                {THEMES.map((item) => {
                  const selected = item.value === themeMode;
                  return (
                    <PressableScale
                      key={item.value}
                      haptic="none"
                      onPress={() => pickTheme(item.value)}
                      style={[
                        styles.themeCard,
                        {
                          backgroundColor: selected ? colors.surfaceAlt : colors.surface,
                          borderColor: selected ? colors.accent : colors.border,
                        },
                      ]}
                      accessibilityState={{ selected }}
                    >
                      <Icon
                        name={item.icon}
                        size={18}
                        color={selected ? colors.accent : colors.textMuted}
                      />
                      <AppText
                        variant="caption"
                        weight="semibold"
                        color={selected ? colors.text : colors.textMuted}
                        style={{ marginTop: 6 }}
                      >
                        {item.label}
                      </AppText>
                    </PressableScale>
                  );
                })}
              </View>

              <AppText variant="caption" muted uppercase style={{ marginTop: spacing.xl }}>
                What matters most
              </AppText>
              <View style={styles.chipWrap}>
                {FOCUS_OPTIONS.map((item) => (
                  <Chip
                    key={item}
                    label={item}
                    selected={focus.includes(item)}
                    onPress={() => toggleFocus(item)}
                  />
                ))}
              </View>
            </View>
          ) : null}

          {step === 2 ? (
            <View>
              <AppText variant="display">Stay on track</AppText>
              <AppText variant="body" muted style={{ marginTop: spacing.xs }}>
                Set a guardrail and choose how Spendly can help you.
              </AppText>

              <Input
                label="Monthly budget (optional)"
                placeholder="e.g. 30000"
                keyboardType="decimal-pad"
                value={budget}
                onChangeText={(text) => setBudget(text.replace(/[^0-9.]/g, ''))}
                left={<AppText variant="body" muted>₹</AppText>}
                containerStyle={{ marginTop: spacing.lg }}
                hint="You can create category budgets later."
              />

              <View style={{ marginTop: spacing.xl }}>
                <ToggleRow
                  icon="bell-ring"
                  title="Budget alerts"
                  description="Get a local notification at 90% of a budget"
                  value={notifications}
                  onValueChange={setNotifications}
                />
                <ToggleRow
                  icon="fingerprint"
                  title="Biometric app lock"
                  description="Require Face ID or fingerprint to open Spendly"
                  value={biometrics}
                  onValueChange={setBiometrics}
                />
              </View>

              <View style={[styles.noteCard, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
                <Icon name="shield" size={15} color={colors.accent} />
                <AppText variant="caption" muted style={{ marginLeft: spacing.xs, flex: 1 }}>
                  Everything is stored locally on this device. There is no cloud account and no data
                  is uploaded.
                </AppText>
              </View>
            </View>
          ) : null}

          {step === 3 ? (
            <View>
              <Logo size={58} />
              <AppText variant="display" style={{ marginTop: spacing.lg }}>
                You’re all set{name.trim() ? `, ${name.trim().split(' ')[0]}` : ''}
              </AppText>
              <AppText variant="body" muted style={{ marginTop: spacing.xs }}>
                Here is a quick recap before you start tracking.
              </AppText>

              <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {[
                  { label: 'Currency', value: currency },
                  { label: 'Theme', value: THEMES.find((item) => item.value === themeMode)?.label ?? 'Dark' },
                  {
                    label: 'Monthly budget',
                    value: parseAmount(budget) > 0 ? `${currency} ${parseAmount(budget).toLocaleString()}` : 'Not set',
                  },
                  {
                    label: 'Focus',
                    value: focus.length > 0 ? focus.join(', ') : 'General tracking',
                  },
                  { label: 'Notifications', value: notifications ? 'Enabled (asks permission)' : 'Off' },
                  { label: 'App lock', value: biometrics ? 'Biometric' : 'Off' },
                ].map((row, index, list) => (
                  <View
                    key={row.label}
                    style={[
                      styles.summaryRow,
                      index < list.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: colors.borderSoft,
                      },
                    ]}
                  >
                    <AppText variant="caption" muted>
                      {row.label}
                    </AppText>
                    <AppText variant="caption" weight="semibold" style={{ maxWidth: '62%' }} numberOfLines={2}>
                      {row.value}
                    </AppText>
                  </View>
                ))}
              </View>

              <AppText variant="caption" muted style={{ marginTop: spacing.lg }}>
                Tip: tap the floating + button anywhere in the app to record an expense in seconds.
              </AppText>
            </View>
          ) : null}
        </Animated.View>

        <View style={styles.footer}>
          {step > 0 ? (
            <Button label="Back" variant="ghost" onPress={back} style={{ marginRight: spacing.sm }} />
          ) : null}
          <Button
            label={step === 3 ? 'Start tracking' : 'Continue'}
            onPress={next}
            loading={saving}
            fullWidth={false}
            style={{ flex: 1 }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.xl,
    flexGrow: 1,
  },
  progressRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: spacing.xl,
  },
  progressDot: {
    height: 8,
    borderRadius: 4,
  },
  illustration: {
    borderRadius: radii.xxl,
    padding: spacing.lg,
    overflow: 'hidden',
  },
  glow: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    right: -50,
    top: -70,
    opacity: 0.14,
  },
  illustrationRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  featureIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currencyGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  currencyCard: {
    width: '30%',
    flexGrow: 1,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  themeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  themeCard: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.xl,
  },
  summaryCard: {
    marginTop: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xl,
  },
});
