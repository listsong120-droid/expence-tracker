import type { RecurrenceFrequency } from '../../types';
import { addDays, addMonths, parseISODate, toISODate } from '../../utils/date';

/**
 * Advances one recurrence interval, keeping the original day-of-month where
 * possible (31st → 28/29/30 in shorter months, then back to 31).
 */
export function advanceOccurrence(
  currentISO: string,
  frequency: RecurrenceFrequency,
  anchorISO: string,
): string {
  const current = parseISODate(currentISO);
  const anchorDay = parseISODate(anchorISO).getDate();

  if (frequency === 'daily') return toISODate(addDays(current, 1));
  if (frequency === 'weekly') return toISODate(addDays(current, 7));

  if (frequency === 'yearly') {
    // Use the intended month rather than the rolled-over date (29 Feb + 1 year
    // must land on 28 Feb, not drift into March).
    const year = current.getFullYear() + 1;
    const month = current.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    return toISODate(new Date(year, month, Math.min(anchorDay, daysInMonth)));
  }

  const next = addMonths(current, 1);
  const daysInMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(anchorDay, daysInMonth));
  return toISODate(next);
}

/** All due dates up to and including `untilISO`, starting from `fromISO`. */
export function dueOccurrences(
  fromISO: string,
  untilISO: string,
  frequency: RecurrenceFrequency,
  anchorISO: string,
  endISO?: string | null,
): string[] {
  const dates: string[] = [];
  let cursor = fromISO;
  let guard = 0;
  while (cursor <= untilISO && guard < 400) {
    if (endISO && cursor > endISO) break;
    dates.push(cursor);
    cursor = advanceOccurrence(cursor, frequency, anchorISO);
    guard += 1;
  }
  return dates;
}
