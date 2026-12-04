import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { BudgetWithProgress, Preferences } from '../types';
import { todayISO } from '../utils/date';
import { formatCurrency } from '../utils/currency';

const CHANNEL_ID = 'spendly-alerts';
const RECURRING_KEY = 'recurring_notification_ids';

export function configureNotificationHandler(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function ensureNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Spendly alerts',
    // AndroidImportance is re-exported at runtime; the namespace rule misses
    // enums that arrive through `export *`.
    // eslint-disable-next-line import/namespace
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 120, 80, 120],
    lightColor: '#B8F36B',
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    await ensureNotificationChannel();
    const existing = await Notifications.getPermissionsAsync();
    if (existing.granted) return true;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

/** Sends a local alert when a budget crosses a threshold (once per day). */
export async function notifyBudgetThresholds(
  budgets: BudgetWithProgress[],
  preferences: Preferences,
  currency: string,
): Promise<Preferences['lastBudgetNotice']> {
  if (!preferences.notificationsEnabled) return preferences.lastBudgetNotice;
  const today = todayISO();
  const nextNotices = { ...preferences.lastBudgetNotice };

  for (const budget of budgets) {
    if (budget.percentage < 90) continue;
    if (nextNotices[budget.id] === today) continue;

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title:
            budget.percentage >= 100
              ? `${budget.name} is over budget`
              : `${budget.name} is almost used`,
          body:
            budget.percentage >= 100
              ? `${formatCurrency(budget.spent, currency)} spent of ${formatCurrency(budget.amount, currency)}.`
              : `${Math.round(budget.percentage)}% used — ${formatCurrency(
                  Math.max(0, budget.remaining),
                  currency,
                )} left.`,
          data: { budgetId: budget.id },
        },
        trigger: null,
      });
      nextNotices[budget.id] = today;
    } catch {
      // Notifications can be unavailable (permissions, Expo Go limits) — ignore.
    }
  }

  return nextNotices;
}

export async function scheduleRecurringReminder(
  recurringId: string,
  nextRunDate: string,
  title: string,
): Promise<string | null> {
  try {
    const [year, month, day] = nextRunDate.split('-').map((part) => Number.parseInt(part, 10));
    const date = new Date(year, month - 1, day, 9, 0, 0, 0);
    if (Number.isNaN(date.getTime()) || date.getTime() < Date.now()) return null;

    const identifier = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Recurring transaction due',
        body: `${title} is scheduled for today.`,
        data: { recurringId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date,
        channelId: CHANNEL_ID,
      },
    });
    return identifier;
  } catch {
    return null;
  }
}

export async function cancelNotification(identifier: string | null | undefined): Promise<void> {
  if (!identifier) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch {
    // Nothing to cancel.
  }
}

export const RECURRING_NOTIFICATION_KEY = RECURRING_KEY;
