import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type { Account, CurrencyCode, ImportPreviewRow, Transaction, TransactionType } from '../types';
import { listAccounts, createAccount } from '../database/repositories/accounts';
import { listCategories, createCategory } from '../database/repositories/categories';
import { createTransaction, listTransactionsForExport } from '../database/repositories/transactions';
import { formatDate, todayISO } from '../utils/date';
import { parseAmount } from '../utils/currency';
import { parseCsv, toCsv } from '../utils/csv';

export const CSV_HEADERS = [
  'Transaction ID',
  'Date',
  'Type',
  'Amount',
  'Currency',
  'Category',
  'Account',
  'Description',
  'Notes',
];

export interface ImportField {
  key: keyof ImportColumnMap;
  label: string;
  required: boolean;
}

export interface ImportColumnMap {
  date: string;
  type: string;
  amount: string;
  currency: string;
  category: string;
  account: string;
  description: string;
  notes: string;
}

export const IMPORT_FIELDS: ImportField[] = [
  { key: 'date', label: 'Date', required: true },
  { key: 'type', label: 'Type', required: true },
  { key: 'amount', label: 'Amount', required: true },
  { key: 'currency', label: 'Currency', required: false },
  { key: 'category', label: 'Category', required: false },
  { key: 'account', label: 'Account', required: false },
  { key: 'description', label: 'Description', required: false },
  { key: 'notes', label: 'Notes', required: false },
];

const ALIASES: Record<keyof ImportColumnMap, string[]> = {
  date: ['date', 'transaction date', 'posted', 'when'],
  type: ['type', 'kind', 'transaction type'],
  amount: ['amount', 'value', 'total'],
  currency: ['currency', 'ccy'],
  category: ['category', 'category name', 'tag'],
  account: ['account', 'account name', 'wallet', 'source'],
  description: ['description', 'merchant', 'payee', 'name'],
  notes: ['notes', 'note', 'memo'],
};

export function autoMapColumns(headers: string[]): ImportColumnMap {
  const normalised = headers.map((header) => header.trim().toLowerCase());
  const map = {} as ImportColumnMap;
  for (const field of IMPORT_FIELDS) {
    const candidates = ALIASES[field.key];
    const index = normalised.findIndex((header) => candidates.includes(header));
    map[field.key] = index >= 0 ? headers[index] : '';
  }
  return map;
}

export interface ExportResult {
  uri: string;
  count: number;
  shared: boolean;
}

export async function exportTransactionsCsv(): Promise<ExportResult> {
  const rows = await listTransactionsForExport();
  const csv = toCsv(
    CSV_HEADERS,
    rows.map((row) => [
      row.id,
      row.date,
      row.type === 'income' ? 'Income' : row.type === 'transfer' ? 'Transfer' : 'Expense',
      row.amount.toFixed(2),
      row.currency,
      row.categoryName,
      row.type === 'transfer' && row.toAccountName
        ? `${row.accountName} → ${row.toAccountName}`
        : row.accountName,
      row.merchant || row.description,
      row.notes,
    ]),
  );

  const file = new File(Paths.cache, `spendly-export-${todayISO()}.csv`);
  try {
    if (file.exists) file.delete();
  } catch {
    // A stale cache file is harmless.
  }
  file.create();
  await file.write(csv);

  let shared = false;
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, {
      mimeType: 'text/csv',
      dialogTitle: 'Export Spendly transactions',
      UTI: 'public.comma-separated-values-text',
    });
    shared = true;
  }

  return { uri: file.uri, count: rows.length, shared };
}

export interface PickedCsv {
  name: string;
  headers: string[];
  rows: string[][];
}

export async function pickCsvFile(): Promise<PickedCsv | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['text/csv', 'text/comma-separated-values', 'text/plain', 'application/vnd.ms-excel'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled || !result.assets?.length) return null;

  const asset = result.assets[0];
  const file = new File(asset.uri);
  const text = await file.text();
  const parsed = parseCsv(text);
  if (parsed.length < 2) throw new Error('That file has no data rows.');

  const [headers, ...rows] = parsed;
  return { name: asset.name ?? 'import.csv', headers, rows };
}

function normaliseType(value: string): TransactionType | null {
  const clean = value.trim().toLowerCase();
  if (clean === 'expense' || clean === 'debit' || clean === 'spend') return 'expense';
  if (clean === 'income' || clean === 'credit' || clean === 'earn') return 'income';
  if (clean === 'transfer') return 'transfer';
  return null;
}

function normaliseDate(value: string): string | null {
  const trimmed = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const slash = trimmed.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  if (slash) {
    const [, day, month, year] = slash;
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }
  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return null;
}

export async function buildImportPreview(
  picked: PickedCsv,
  mapping: ImportColumnMap,
  fallbackCurrency: CurrencyCode,
): Promise<ImportPreviewRow[]> {
  const existing = await listTransactionsForExport();
  const duplicates = new Set(
    existing.map((row) => `${row.date}|${row.type}|${row.amount.toFixed(2)}|${(row.merchant || row.description).toLowerCase()}`),
  );

  const indexOf = (name: string) => picked.headers.findIndex((header) => header === name);
  const dateIndex = indexOf(mapping.date);
  const typeIndex = indexOf(mapping.type);
  const amountIndex = indexOf(mapping.amount);
  const currencyIndex = indexOf(mapping.currency);
  const categoryIndex = indexOf(mapping.category);
  const accountIndex = indexOf(mapping.account);
  const descriptionIndex = indexOf(mapping.description);
  const notesIndex = indexOf(mapping.notes);

  const preview: ImportPreviewRow[] = [];

  picked.rows.forEach((row, rowIndex) => {
    const get = (index: number) => (index >= 0 ? (row[index] ?? '').trim() : '');
    const rawDate = get(dateIndex);
    const rawType = get(typeIndex);
    const rawAmount = get(amountIndex);
    const date = normaliseDate(rawDate);
    const type = normaliseType(rawType);
    const amount = parseAmount(rawAmount);
    const description = get(descriptionIndex);
    const notes = get(notesIndex);
    const currency = (get(currencyIndex) || fallbackCurrency).toUpperCase();
    const category = get(categoryIndex);
    const account = get(accountIndex);

    let error: string | null = null;
    if (!date) error = 'Unreadable date';
    else if (!type) error = 'Unknown transaction type';
    else if (!amount || amount <= 0) error = 'Amount must be positive';
    else if (type === 'transfer' && !account.includes('→')) error = 'Transfer needs "From → To" accounts';

    const duplicate =
      !error &&
      duplicates.has(`${date}|${type}|${amount.toFixed(2)}|${(description || '').toLowerCase()}`);

    preview.push({
      line: rowIndex + 2,
      date: date ?? rawDate,
      type,
      amount: amount || null,
      currency,
      category,
      account,
      description,
      notes,
      duplicate,
      error,
    });
  });

  return preview;
}

export interface ImportResult {
  imported: number;
  skipped: number;
  errors: string[];
}

async function resolveAccount(
  name: string,
  currency: CurrencyCode,
  accounts: Account[],
): Promise<Account> {
  const existing = accounts.find((account) => account.name.toLowerCase() === name.trim().toLowerCase());
  if (existing) return existing;
  const created = await createAccount({
    name: name.trim(),
    type: 'custom',
    openingBalance: 0,
    currency,
    color: '#7C8CF8',
    icon: 'wallet',
  });
  accounts.push(created);
  return created;
}

export async function commitImport(
  rows: ImportPreviewRow[],
  fallbackCurrency: CurrencyCode,
): Promise<ImportResult> {
  const accounts = await listAccounts(true);
  const categories = await listCategories();
  const result: ImportResult = { imported: 0, skipped: 0, errors: [] };

  for (const row of rows) {
    if (row.error || row.duplicate || !row.type || !row.amount || !row.date) {
      result.skipped += 1;
      continue;
    }
    const currency = (row.currency || fallbackCurrency) as CurrencyCode;

    try {
      const accountNames = row.type === 'transfer' ? row.account.split('→').map((part) => part.trim()) : [row.account];
      const fallbackName = accountNames[0] || 'Imported account';
      const account = await resolveAccount(fallbackName, currency, accounts);
      const toAccount =
        row.type === 'transfer' && accountNames[1]
          ? await resolveAccount(accountNames[1], currency, accounts)
          : null;

      let categoryId: string | null = null;
      if (row.type !== 'transfer') {
        const categoryName = row.category || (row.type === 'income' ? 'Other Income' : 'Other');
        let category = categories.find(
          (item) => item.type === row.type && item.name.toLowerCase() === categoryName.toLowerCase(),
        );
        if (!category) {
          category = await createCategory({
            name: categoryName,
            icon: 'shapes',
            color: '#90A4AE',
            type: row.type === 'income' ? 'income' : 'expense',
          });
          categories.push(category);
        }
        categoryId = category.id;
      }

      const transaction: Transaction = await createTransaction({
        type: row.type,
        amount: row.amount,
        currency,
        accountId: account.id,
        toAccountId: toAccount?.id ?? null,
        categoryId,
        merchant: row.description,
        description: row.description,
        notes: row.notes,
        date: row.date,
      });

      result.imported += transaction.id ? 1 : 0;
    } catch (error) {
      result.errors.push(`Line ${row.line}: ${error instanceof Error ? error.message : 'Import failed'}`);
      result.skipped += 1;
    }
  }

  return result;
}

export function exportSummaryLabel(count: number): string {
  return `${count} transaction${count === 1 ? '' : 's'} · ${formatDate(todayISO())}`;
}
