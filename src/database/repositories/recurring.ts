import { getDatabase } from '../database';
import type { CurrencyCode, RecurrenceFrequency, RecurringInput, RecurringTransaction } from '../../types';
import { todayISO } from '../../utils/date';
import { createId, nowISO } from '../../utils/id';
import { advanceOccurrence } from '../../features/recurring/schedule';

export { advanceOccurrence };

interface RecurringRow {
  id: string;
  type: string;
  amount: number;
  currency: string;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  merchant: string;
  description: string;
  frequency: string;
  start_date: string;
  end_date: string | null;
  next_run_date: string;
  last_run_date: string | null;
  is_active: number;
  created_at: string;
}

function mapRecurring(row: RecurringRow): RecurringTransaction {
  return {
    id: row.id,
    type: row.type as RecurringTransaction['type'],
    amount: row.amount,
    currency: row.currency as CurrencyCode,
    accountId: row.account_id,
    toAccountId: row.to_account_id,
    categoryId: row.category_id,
    merchant: row.merchant,
    description: row.description,
    frequency: row.frequency as RecurrenceFrequency,
    startDate: row.start_date,
    endDate: row.end_date,
    nextRunDate: row.next_run_date,
    lastRunDate: row.last_run_date,
    isActive: row.is_active === 1,
    createdAt: row.created_at,
  };
}

export async function listRecurring(): Promise<RecurringTransaction[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<RecurringRow>(
    'SELECT * FROM recurring_transactions ORDER BY is_active DESC, next_run_date ASC',
  );
  return rows.map(mapRecurring);
}

export async function getRecurring(id: string): Promise<RecurringTransaction | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<RecurringRow>('SELECT * FROM recurring_transactions WHERE id = ?', id);
  return row ? mapRecurring(row) : null;
}

export async function createRecurring(input: RecurringInput): Promise<RecurringTransaction> {
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error('Enter an amount greater than zero.');
  if (!input.accountId) throw new Error('Choose an account.');
  if (input.type === 'transfer' && !input.toAccountId) throw new Error('Choose the destination account.');
  if (input.endDate && input.endDate < input.startDate) throw new Error('End date cannot be before the start date.');

  const db = await getDatabase();
  const id = createId('rec');
  await db.runAsync(
    `INSERT INTO recurring_transactions
      (id, type, amount, currency, account_id, to_account_id, category_id, merchant, description,
       frequency, start_date, end_date, next_run_date, last_run_date, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, 1, ?)`,
    id,
    input.type,
    input.amount,
    input.currency,
    input.accountId,
    input.toAccountId ?? null,
    input.categoryId ?? null,
    input.merchant?.trim() ?? '',
    input.description?.trim() ?? '',
    input.frequency,
    input.startDate,
    input.endDate ?? null,
    input.startDate,
    nowISO(),
  );
  const created = await getRecurring(id);
  if (!created) throw new Error('Recurring transaction could not be saved.');
  return created;
}

export async function updateRecurring(id: string, input: RecurringInput): Promise<RecurringTransaction> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE recurring_transactions SET
      type = ?, amount = ?, currency = ?, account_id = ?, to_account_id = ?, category_id = ?,
      merchant = ?, description = ?, frequency = ?, start_date = ?, end_date = ?,
      next_run_date = CASE WHEN ? > start_date THEN ? ELSE start_date END, is_active = 1
     WHERE id = ?`,
    input.type,
    input.amount,
    input.currency,
    input.accountId,
    input.toAccountId ?? null,
    input.categoryId ?? null,
    input.merchant?.trim() ?? '',
    input.description?.trim() ?? '',
    input.frequency,
    input.startDate,
    input.endDate ?? null,
    todayISO(),
    todayISO(),
    id,
  );
  const updated = await getRecurring(id);
  if (!updated) throw new Error('Recurring transaction not found.');
  return updated;
}

export async function setRecurringActive(id: string, active: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE recurring_transactions SET is_active = ? WHERE id = ?', active ? 1 : 0, id);
}

export async function deleteRecurring(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM recurring_transactions WHERE id = ?', id);
}

export interface RecurringRunResult {
  created: number;
  processed: string[];
}

/**
 * Materialises every due occurrence exactly once. The unique index on
 * (recurring_id, date) plus INSERT OR IGNORE makes this idempotent across
 * app restarts.
 */
export async function processDueRecurring(referenceDate: string = todayISO()): Promise<RecurringRunResult> {
  const db = await getDatabase();
  const due = await db.getAllAsync<RecurringRow>(
    'SELECT * FROM recurring_transactions WHERE is_active = 1 AND next_run_date <= ?',
    referenceDate,
  );

  let created = 0;
  const processed: string[] = [];
  const timestamp = nowISO();

  for (const row of due) {
    let cursor = row.next_run_date;
    let lastRun: string | null = row.last_run_date;

    while (cursor <= referenceDate) {
      if (row.end_date && cursor > row.end_date) break;

      const result = await db.runAsync(
        `INSERT OR IGNORE INTO transactions
          (id, type, amount, currency, account_id, to_account_id, category_id, merchant, description,
           notes, date, recurring_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        createId('txn'),
        row.type,
        row.amount,
        row.currency,
        row.account_id,
        row.to_account_id,
        row.category_id,
        row.merchant,
        row.description,
        'Recurring entry',
        cursor,
        row.id,
        timestamp,
        timestamp,
      );

      if (result.changes > 0) {
        created += 1;
        processed.push(cursor);
      }
      lastRun = cursor;
      cursor = advanceOccurrence(cursor, row.frequency as RecurrenceFrequency, row.start_date);
    }

    await db.runAsync(
      'UPDATE recurring_transactions SET next_run_date = ?, last_run_date = ? WHERE id = ?',
      cursor,
      lastRun,
      row.id,
    );
  }

  return { created, processed };
}
