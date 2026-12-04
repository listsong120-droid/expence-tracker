import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { AmountInput } from './AmountInput';
import { AccountPicker } from './AccountPicker';
import { CategoryPicker } from './CategoryPicker';
import { DateField } from './DateField';
import { TypeSelector } from './TypeSelector';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Chip } from '../ui/Chip';
import { Icon } from '../ui/Icon';
import { Input } from '../ui/Input';
import { ScreenHeader } from '../ui/ScreenHeader';
import { Screen } from '../ui/Screen';
import { spacing, radii } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useAppStore } from '../../store/useAppStore';
import type { RecurrenceFrequency, Transaction, TransactionType } from '../../types';
import { parseAmount, formatCurrency } from '../../utils/currency';
import { addMonths, todayISO, toISODate } from '../../utils/date';
import { createTransaction, updateTransaction } from '../../database/repositories/transactions';
import { createRecurring } from '../../database/repositories/recurring';
import {
  getPreferences,
  getScopedValue,
  patchPreferences,
  setScopedValue,
} from '../../database/repositories/preferences';
import { notifyBudgetThresholds, scheduleRecurringReminder, RECURRING_NOTIFICATION_KEY } from '../../services/notifications';
import { haptics } from '../../services/haptics';

const FREQUENCIES: { value: RecurrenceFrequency; label: string }[] = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

const baseSchema = z.object({
  type: z.enum(['expense', 'income', 'transfer']),
  amount: z.string(),
  accountId: z.string().min(1, 'Choose an account.'),
  toAccountId: z.string().optional(),
  categoryId: z.string().optional(),
  merchant: z.string(),
  description: z.string(),
  notes: z.string(),
  date: z.string(),
  repeat: z.boolean(),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']),
  endDate: z.string().optional(),
});

export type TransactionFormValues = z.infer<typeof baseSchema>;

export interface TransactionFormProps {
  mode: 'create' | 'edit';
  transaction?: Transaction;
  initialType?: TransactionType;
}

export function TransactionForm({ mode, transaction, initialType = 'expense' }: TransactionFormProps) {
  const { colors } = useTheme();
  const accounts = useAppStore((state) => state.accounts);
  const categories = useAppStore((state) => state.categories);
  const preferences = useAppStore((state) => state.preferences);
  const reload = useAppStore((state) => state.reload);
  const [saved, setSaved] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const defaultAccountId = transaction?.accountId ?? accounts[0]?.id ?? '';

  const { control, handleSubmit, watch, setValue, setError, formState } = useForm<TransactionFormValues>({
    defaultValues: {
      type: transaction?.type ?? initialType,
      amount: transaction ? String(transaction.amount) : '',
      accountId: defaultAccountId,
      toAccountId: transaction?.toAccountId ?? '',
      categoryId: transaction?.categoryId ?? '',
      merchant: transaction?.merchant ?? '',
      description: transaction?.description ?? '',
      notes: transaction?.notes ?? '',
      date: transaction?.date ?? todayISO(),
      repeat: false,
      frequency: 'monthly',
      endDate: '',
    },
  });

  const type = watch('type');
  const accountId = watch('accountId');
  const repeat = watch('repeat');
  const amount = watch('amount');

  const selectedAccount = accounts.find((account) => account.id === accountId) ?? accounts[0] ?? null;
  const currency = selectedAccount?.currency ?? preferences.currency;

  const availableCategories = useMemo(
    () => categories.filter((category) => category.type === (type === 'income' ? 'income' : 'expense')),
    [categories, type],
  );

  useEffect(() => {
    if (type === 'transfer') {
      setValue('categoryId', '');
      return;
    }
    const currentCategory = categories.find((category) => category.id === watch('categoryId'));
    if (!currentCategory || currentCategory.type !== (type === 'income' ? 'income' : 'expense')) {
      setValue('categoryId', availableCategories[0]?.id ?? '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, availableCategories, setValue]);

  const schema = useMemo(
    () =>
      baseSchema.superRefine((values, ctx) => {
        const parsed = parseAmount(values.amount);
        if (!parsed || parsed <= 0) {
          ctx.addIssue({ code: 'custom', path: ['amount'], message: 'Enter an amount greater than zero.' });
        }
        if (values.type === 'transfer') {
          if (!values.toAccountId) {
            ctx.addIssue({ code: 'custom', path: ['toAccountId'], message: 'Choose the destination account.' });
          } else if (values.toAccountId === values.accountId) {
            ctx.addIssue({ code: 'custom', path: ['toAccountId'], message: 'Pick a different destination.' });
          } else {
            const from = accounts.find((account) => account.id === values.accountId);
            const to = accounts.find((account) => account.id === values.toAccountId);
            if (from && to && from.currency !== to.currency) {
              ctx.addIssue({
                code: 'custom',
                path: ['toAccountId'],
                message: 'Transfers need both accounts in the same currency.',
              });
            }
          }
        } else if (!values.categoryId) {
          ctx.addIssue({ code: 'custom', path: ['categoryId'], message: 'Choose a category.' });
        }
        if (values.repeat && values.endDate && values.endDate < values.date) {
          ctx.addIssue({ code: 'custom', path: ['endDate'], message: 'End date must follow the start date.' });
        }
      }),
    [accounts],
  );

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    const parsed = schema.safeParse(values);
    if (!parsed.success) {
      haptics.error();
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof TransactionFormValues;
        setError(field, { message: issue.message });
      }
      return;
    }

    const account = accounts.find((item) => item.id === values.accountId);
    if (!account) {
      setSubmitError('Choose a valid account.');
      return;
    }

    const payload = {
      type: values.type,
      amount: parseAmount(values.amount),
      currency: account.currency,
      accountId: values.accountId,
      toAccountId: values.type === 'transfer' ? values.toAccountId ?? null : null,
      categoryId: values.type === 'transfer' ? null : values.categoryId ?? null,
      merchant: values.merchant,
      description: values.description,
      notes: values.notes,
      date: values.date,
    };

    try {
      if (mode === 'edit' && transaction) {
        await updateTransaction(transaction.id, payload);
      } else {
        await createTransaction(payload);
        if (values.repeat) {
          const recurring = await createRecurring({
            ...payload,
            frequency: values.frequency,
            startDate: values.date,
            endDate: values.endDate || null,
          });
          const reminderId = await scheduleRecurringReminder(
            recurring.id,
            recurring.nextRunDate,
            values.merchant || values.description || 'Recurring transaction',
          );
          if (reminderId) {
            const map = await getScopedValue<Record<string, string>>(RECURRING_NOTIFICATION_KEY, {});
            await setScopedValue(RECURRING_NOTIFICATION_KEY, { ...map, [recurring.id]: reminderId });
          }
        }
      }

      await reload();

      const freshPreferences = await getPreferences();
      const notices = await notifyBudgetThresholds(
        useAppStore.getState().budgets,
        freshPreferences,
        account.currency,
      );
      if (Object.keys(notices).length !== Object.keys(freshPreferences.lastBudgetNotice).length) {
        await patchPreferences({ lastBudgetNotice: notices });
        useAppStore.setState({ preferences: { ...freshPreferences, lastBudgetNotice: notices } });
      }

      haptics.success();
      setSaved(true);
      setTimeout(() => router.back(), 720);
    } catch (error) {
      haptics.error();
      setSubmitError(error instanceof Error ? error.message : 'The transaction could not be saved.');
    }
  });

  if (accounts.length === 0) {
    return (
      <Screen>
        <ScreenHeader title="Add transaction" />
        <Card>
          <AppText variant="body" weight="semibold">
            You need an account first
          </AppText>
          <AppText variant="caption" muted style={{ marginTop: 4 }}>
            Transactions always belong to an account so your balances stay accurate.
          </AppText>
          <Button
            label="Create an account"
            onPress={() => router.replace('/accounts/add')}
            fullWidth
            style={{ marginTop: spacing.md }}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scroll padded={false} edges={['top']} contentContainerStyle={{ paddingHorizontal: spacing.lg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScreenHeader
          title={mode === 'edit' ? 'Edit transaction' : 'New transaction'}
          subtitle={
            mode === 'edit'
              ? 'Changes update balances instantly'
              : 'Amounts are stored in the account currency'
          }
        />

        <TypeSelector value={type} onChange={(next) => setValue('type', next)} />

        <Controller
          control={control}
          name="amount"
          render={({ field, fieldState }) => (
            <AmountInput
              value={field.value}
              onChangeText={(text) => {
                field.onChange(text);
              }}
              currency={currency}
              error={fieldState.error?.message}
            />
          )}
        />

        {type === 'transfer' ? (
          <>
            <Controller
              control={control}
              name="accountId"
              render={({ field, fieldState }) => (
                <AccountPicker
                  label="From account"
                  accounts={accounts}
                  selectedId={field.value}
                  onSelect={field.onChange}
                  error={fieldState.error?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="toAccountId"
              render={({ field, fieldState }) => (
                <AccountPicker
                  label="To account"
                  accounts={accounts}
                  selectedId={field.value ?? ''}
                  onSelect={field.onChange}
                  excludeId={accountId}
                  error={fieldState.error?.message}
                />
              )}
            />
            <View style={[styles.note, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
              <Icon name="info" size={14} color={colors.secondary} />
              <AppText variant="caption" muted style={{ marginLeft: spacing.xs, flex: 1 }}>
                Transfers move money between accounts and never count as income or expenses.
              </AppText>
            </View>
          </>
        ) : (
          <>
            <Controller
              control={control}
              name="categoryId"
              render={({ field, fieldState }) => (
                <CategoryPicker
                  categories={availableCategories}
                  selectedId={field.value ?? ''}
                  onSelect={field.onChange}
                  error={fieldState.error?.message}
                />
              )}
            />
            <Controller
              control={control}
              name="accountId"
              render={({ field, fieldState }) => (
                <AccountPicker
                  label="Account"
                  accounts={accounts}
                  selectedId={field.value}
                  onSelect={field.onChange}
                  error={fieldState.error?.message}
                />
              )}
            />
          </>
        )}

        <Controller
          control={control}
          name="merchant"
          render={({ field }) => (
            <Input
              label="Merchant"
              placeholder="e.g. Starbucks"
              value={field.value}
              onChangeText={field.onChange}
              containerStyle={{ marginTop: spacing.lg }}
            />
          )}
        />

        <Controller
          control={control}
          name="description"
          render={({ field }) => (
            <Input
              label="Description"
              placeholder="What was this for?"
              value={field.value}
              onChangeText={field.onChange}
              containerStyle={{ marginTop: spacing.md }}
            />
          )}
        />

        <Controller
          control={control}
          name="date"
          render={({ field, fieldState }) => (
            <DateField
              label="Date"
              value={field.value}
              onChange={field.onChange}
              maximumDate={toISODate(addMonths(new Date(), 1))}
              error={fieldState.error?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="notes"
          render={({ field }) => (
            <Input
              label="Notes"
              placeholder="Optional details"
              value={field.value}
              onChangeText={field.onChange}
              multiline
              numberOfLines={3}
              style={{ minHeight: 76, textAlignVertical: 'top' }}
              containerStyle={{ marginTop: spacing.md }}
            />
          )}
        />

        {mode === 'create' ? (
          <Card style={{ marginTop: spacing.lg }} padding={spacing.md}>
            <View style={styles.repeatRow}>
              <View style={[styles.repeatIcon, { backgroundColor: colors.secondarySoft }]}>
                <Icon name="repeat" size={15} color={colors.secondary} />
              </View>
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <AppText variant="body" weight="semibold">
                  Repeat this transaction
                </AppText>
                <AppText variant="caption" muted>
                  Creates future entries automatically
                </AppText>
              </View>
              <Controller
                control={control}
                name="repeat"
                render={({ field }) => (
                  <Chip
                    label={field.value ? 'On' : 'Off'}
                    size="sm"
                    selected={field.value}
                    onPress={() => field.onChange(!field.value)}
                  />
                )}
              />
            </View>

            {repeat ? (
              <>
                <View style={styles.chipWrap}>
                  <Controller
                    control={control}
                    name="frequency"
                    render={({ field }) => (
                      <>
                        {FREQUENCIES.map((option) => (
                          <Chip
                            key={option.value}
                            label={option.label}
                            size="sm"
                            selected={field.value === option.value}
                            onPress={() => field.onChange(option.value)}
                          />
                        ))}
                      </>
                    )}
                  />
                </View>
                <Controller
                  control={control}
                  name="endDate"
                  render={({ field, fieldState }) => (
                    <DateField
                      label="End date (optional)"
                      value={field.value || toISODate(addMonths(new Date(), 12))}
                      onChange={field.onChange}
                      error={fieldState.error?.message}
                    />
                  )}
                />
              </>
            ) : null}
          </Card>
        ) : null}

        <View style={{ marginTop: spacing.lg }}>
          <AppText variant="caption" muted align="center">
            Saving as {formatCurrency(parseAmount(amount), currency)}
          </AppText>
        </View>

        {submitError ? (
          <AppText variant="caption" color={colors.expense} align="center" style={{ marginTop: spacing.sm }}>
            {submitError}
          </AppText>
        ) : null}

        <Button
          label={mode === 'edit' ? 'Save changes' : 'Save transaction'}
          onPress={onSubmit}
          loading={formState.isSubmitting}
          fullWidth
          size="lg"
          style={{ marginTop: spacing.md }}
        />

        <View style={{ height: spacing.xxl }} />
      </KeyboardAvoidingView>

      {saved ? (
        <Animated.View
          entering={ZoomIn.duration(220)}
          style={[StyleSheet.absoluteFill, styles.successOverlay, { backgroundColor: colors.scrim }]}
        >
          <View style={[styles.successCircle, { backgroundColor: colors.accent }]}>
            <Icon name="check" size={34} color={colors.onAccent} strokeWidth={3} />
          </View>
          <AppText variant="title" style={{ marginTop: spacing.md }}>
            {mode === 'edit' ? 'Transaction updated' : 'Transaction saved'}
          </AppText>
          <AppText variant="caption" muted>
            Balances and analytics are up to date
          </AppText>
        </Animated.View>
      ) : null}

      {formState.isSubmitting && !saved ? (
        <View style={[styles.savingBar, { backgroundColor: colors.surfaceAlt }]}>
          <ActivityIndicator color={colors.accent} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  note: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.md,
  },
  repeatRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  repeatIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.md,
  },
  successOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  successCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  savingBar: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
  },
});
