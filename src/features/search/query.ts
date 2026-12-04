import type { Category, TransactionFilters } from '../../types';
import {
  addDays,
  monthDateRange,
  startOfMonth,
  startOfNextMonth,
  startOfWeek,
  toISODate,
} from '../../utils/date';

export type SearchIntent = 'sum' | 'savings' | 'biggest' | 'list';

export interface ParsedSearch {
  intent: SearchIntent;
  filters: TransactionFilters;
  periodLabel: string | null;
  direction: 'expense' | 'income' | null;
  categoryName: string | null;
  text: string;
}

function lastWeekRange(): { start: string; end: string } {
  const start = addDays(startOfWeek(new Date()), -7);
  return { start: toISODate(start), end: toISODate(addDays(start, 7)) };
}

function thisWeekRange(): { start: string; end: string } {
  const start = startOfWeek(new Date());
  return { start: toISODate(start), end: toISODate(addDays(start, 7)) };
}

function yearRange(offset: number): { start: string; end: string } {
  const now = new Date();
  const start = new Date(now.getFullYear() + offset, 0, 1);
  const end = new Date(now.getFullYear() + offset + 1, 0, 1);
  return { start: toISODate(start), end: toISODate(end) };
}

/**
 * A small deterministic intent parser — no external AI, no network.
 * It recognises the phrasing Spendly documents in the search screen.
 */
export function parseSearch(raw: string, categories: Category[]): ParsedSearch {
  const query = raw.trim().toLowerCase();
  const filters: TransactionFilters = { sort: 'date_desc', limit: 300 };
  let periodLabel: string | null = null;
  let direction: 'expense' | 'income' | null = null;
  let categoryName: string | null = null;

  const setRange = (range: { start: string; end: string }, label: string) => {
    filters.startDate = range.start;
    filters.endDate = range.end;
    periodLabel = label;
  };

  if (query.includes('last month')) setRange(monthDateRange(-1), 'last month');
  else if (query.includes('this month')) setRange(monthDateRange(0), 'this month');
  else if (query.includes('last week')) setRange(lastWeekRange(), 'last week');
  else if (query.includes('this week')) setRange(thisWeekRange(), 'this week');
  else if (query.includes('yesterday')) {
    const day = toISODate(addDays(new Date(), -1));
    setRange({ start: day, end: toISODate(addDays(new Date(), 0)) }, 'yesterday');
  } else if (query.includes('today')) {
    const day = toISODate(new Date());
    setRange({ start: day, end: toISODate(addDays(new Date(), 1)) }, 'today');
  } else if (query.includes('last year')) setRange(yearRange(-1), 'last year');
  else if (query.includes('this year')) setRange(yearRange(0), 'this year');

  if (/\b(income|earned|earnings|received|salary)\b/.test(query)) direction = 'income';
  else if (/\b(spend|spent|spending|expense|expenses|paid)\b/.test(query)) direction = 'expense';

  const matchedCategory = categories.find((category) => {
    const name = category.name.toLowerCase();
    return query.includes(name) || name.split(/[^a-z]+/).some((word) => word.length > 3 && query.includes(word));
  });
  if (matchedCategory) {
    categoryName = matchedCategory.name;
    filters.categoryIds = [matchedCategory.id];
    if (!direction) direction = matchedCategory.type;
  }

  const wantsBiggest = /(biggest|largest|highest|most expensive)/.test(query);
  const wantsSavings = /(save|saved|saving|savings)/.test(query);
  const asksAmount = /(how much|total|what did i|what's my)/.test(query);

  let intent: SearchIntent = 'list';
  if (wantsBiggest) intent = 'biggest';
  else if (wantsSavings) intent = 'savings';
  else if (asksAmount) intent = 'sum';

  if (intent === 'savings') {
    direction = null;
    filters.types = undefined;
  } else if (direction) {
    filters.types = [direction];
  }

  // Pure text search: no recognised period, direction or category.
  const text = raw.trim();
  if (intent === 'list' && !periodLabel && !direction && !matchedCategory) {
    filters.search = text;
  }

  if (intent === 'biggest') {
    filters.sort = 'amount_desc';
    filters.limit = 1;
  }

  if (!periodLabel && (intent === 'sum' || intent === 'savings')) {
    filters.startDate = toISODate(startOfMonth(new Date()));
    filters.endDate = toISODate(startOfNextMonth(new Date()));
    periodLabel = 'this month';
  }

  return { intent, filters, periodLabel, direction, categoryName, text };
}

export const SEARCH_EXAMPLES = [
  'How much did I spend this month?',
  'Show my food expenses',
  'Find my biggest transaction',
  'How much did I save last month?',
  'Show transactions from yesterday',
  'Income this month',
];
