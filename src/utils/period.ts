import type { BudgetPeriod, CurrencyCode } from '../types';
import { addDays, startOfMonth, startOfNextMonth, startOfWeek, toISODate } from './date';

export interface PeriodBounds {
  start: string;
  end: string; // exclusive
  label: string;
}

/** Calendar-aligned window used to measure budget utilisation. */
export function budgetPeriodBounds(period: BudgetPeriod, reference: Date = new Date()): PeriodBounds {
  if (period === 'weekly') {
    const start = startOfWeek(reference);
    return { start: toISODate(start), end: toISODate(addDays(start, 7)), label: 'This week' };
  }
  const start = startOfMonth(reference);
  return { start: toISODate(start), end: toISODate(startOfNextMonth(reference)), label: 'This month' };
}

export function budgetStatus(percentage: number): {
  level: 'healthy' | 'approaching' | 'almost' | 'exceeded';
  label: string;
} {
  if (percentage >= 100) return { level: 'exceeded', label: 'Budget exceeded' };
  if (percentage >= 90) return { level: 'almost', label: 'Almost reached' };
  if (percentage >= 70) return { level: 'approaching', label: 'Approaching limit' };
  return { level: 'healthy', label: 'On track' };
}

export function currencyLabel(currency: CurrencyCode): string {
  return currency;
}
