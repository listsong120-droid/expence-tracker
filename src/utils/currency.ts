import type { CurrencyCode } from '../types';

export interface CurrencyMeta {
  code: CurrencyCode;
  name: string;
  symbol: string;
  locale: string;
  decimals: number;
}

export const CURRENCIES: CurrencyMeta[] = [
  { code: 'INR', name: 'Indian Rupee', symbol: '₹', locale: 'en-IN', decimals: 2 },
  { code: 'USD', name: 'US Dollar', symbol: '$', locale: 'en-US', decimals: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', locale: 'de-DE', decimals: 2 },
  { code: 'GBP', name: 'British Pound', symbol: '£', locale: 'en-GB', decimals: 2 },
  { code: 'AED', name: 'UAE Dirham', symbol: 'د.إ', locale: 'en-AE', decimals: 2 },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥', locale: 'ja-JP', decimals: 0 },
];

export const DEFAULT_CURRENCY: CurrencyCode = 'INR';

export function getCurrencyMeta(code: string): CurrencyMeta {
  return CURRENCIES.find((item) => item.code === code) ?? CURRENCIES[0];
}

export function currencySymbol(code: string): string {
  return getCurrencyMeta(code).symbol;
}

function groupIndian(value: number): string {
  const whole = value.toFixed(0);
  const digits = whole.replace(/[^0-9]/g, '');
  if (digits.length <= 3) return digits;
  const last3 = digits.slice(-3);
  const rest = digits.slice(0, -3);
  return `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}`;
}

function groupWestern(value: number): string {
  return value.toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export interface FormatOptions {
  /** Show a leading +/− for signed contexts. */
  signed?: boolean;
  /** Drop decimals (used on dense card metrics). */
  decimals?: number | null;
  /** Compact notation for chart axes: 1.2K, 3.4L. */
  compact?: boolean;
  /** Replace every digit with a bullet — used by the privacy toggle. */
  masked?: boolean;
  /** Skip the currency symbol. */
  bare?: boolean;
}

const MASK = '••••';

export function formatCurrency(
  amount: number,
  currency: string = DEFAULT_CURRENCY,
  options: FormatOptions = {},
): string {
  const meta = getCurrencyMeta(currency);
  if (options.masked) return options.bare ? MASK : `${meta.symbol}${MASK}`;
  if (!Number.isFinite(amount)) amount = 0;

  const sign = amount < 0 ? '−' : options.signed && amount > 0 ? '+' : '';
  const absolute = Math.abs(amount);

  if (options.compact) {
    const compact = compactNumber(absolute, meta);
    return `${sign}${options.bare ? '' : meta.symbol}${compact}`;
  }

  const decimals =
    options.decimals === null ? 0 : typeof options.decimals === 'number' ? options.decimals : meta.decimals;
  const hasFraction = Number.isInteger(absolute) ? false : decimals > 0;

  try {
    const formatter = new Intl.NumberFormat(meta.locale, {
      style: options.bare ? 'decimal' : 'currency',
      currency: meta.code,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    return `${sign}${formatter.format(absolute)}`;
  } catch {
    const body =
      meta.locale === 'en-IN'
        ? groupIndian(absolute)
        : groupWestern(absolute);
    const fraction =
      decimals > 0
        ? `.${absolute.toFixed(decimals).split('.')[1] ?? '0'.repeat(decimals)}`
        : '';
    void hasFraction;
    return `${sign}${options.bare ? '' : `${meta.symbol}`}${body}${fraction}`;
  }
}

export function compactNumber(value: number, meta: CurrencyMeta = getCurrencyMeta('INR')): string {
  if (value >= 10000000) return `${trimZero(value / 10000000)}Cr`;
  if (meta.locale === 'en-IN' && value >= 100000) return `${trimZero(value / 100000)}L`;
  if (value >= 1000000) return `${trimZero(value / 1000000)}M`;
  if (value >= 1000) return `${trimZero(value / 1000)}K`;
  return `${Math.round(value)}`;
}

function trimZero(value: number): string {
  return value.toFixed(value < 10 ? 1 : 0).replace(/\.0$/, '');
}

export function formatSignedAmount(amount: number, currency: string, type: 'expense' | 'income' | 'transfer'): string {
  if (type === 'income') return formatCurrency(amount, currency, { signed: true });
  if (type === 'expense') return formatCurrency(-Math.abs(amount), currency);
  return formatCurrency(amount, currency);
}

/**
 * Parses user-typed and CSV amounts such as "1,25,000.50" (Indian grouping),
 * "1.250,50" (European grouping) or "₹ 450". The last separator is treated as
 * the decimal point only when it is followed by one or two digits.
 */
export function parseAmount(input: string): number {
  const cleaned = input.replace(/[^0-9.,-]/g, '').trim();
  if (!cleaned) return 0;

  const negative = cleaned.startsWith('-');
  const digits = cleaned.replace(/-/g, '');
  const lastSeparator = Math.max(digits.lastIndexOf(','), digits.lastIndexOf('.'));

  let integerPart = digits;
  let fraction = '';

  if (lastSeparator >= 0) {
    const after = digits.slice(lastSeparator + 1);
    if (after.length > 0 && after.length <= 2 && !/[.,]/.test(after)) {
      integerPart = digits.slice(0, lastSeparator);
      fraction = after;
    }
  }

  const integerDigits = integerPart.replace(/[.,]/g, '');
  const value = Number.parseFloat(`${integerDigits || '0'}${fraction ? `.${fraction}` : ''}`);
  if (!Number.isFinite(value)) return 0;
  return negative ? -value : value;
}

/** Currency-aware amount formatter for the numeric keypad display. */
export function formatAmountInput(value: number, currency: string): string {
  return formatCurrency(value, currency, { decimals: getCurrencyMeta(currency).decimals });
}
