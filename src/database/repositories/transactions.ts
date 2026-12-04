import { getDatabase } from '../database';
import type { CurrencyCode, Transaction, TransactionFilters, TransactionInput } from '../../types';
import { createId, nowISO } from '../../utils/id';
import { validateTransaction } from '../../features/transactions/validation';

interface TransactionRow {
  id: string;
  type: string;
  amount: number;
  currency: string;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  merchant: string;
  description: string;
  notes: string;
  date: string;
  recurring_id: string | null;
  created_at: string;
  updated_at: string;
  account_name: string | null;
  to_account_name: string | null;
  category_name: string | null;
  category_icon: string | null;
  category_color: string | null;
}

const TRANSACTION_SELECT = `
  SELECT
    t.*,
    a.name AS account_name,
    ta.name AS to_account_name,
    c.name AS category_name,
    c.icon AS category_icon,
    c.color AS category_color
  FROM transactions t
  LEFT JOIN accounts a ON a.id = t.account_id
  LEFT JOIN accounts ta ON ta.id = t.to_account_id
  LEFT JOIN categories c ON c.id = t.category_id
`;

function mapTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    type: row.type as Transaction['type'],
    amount: row.amount,
    currency: row.currency as CurrencyCode,
    accountId: row.account_id,
    toAccountId: row.to_account_id,
    categoryId: row.category_id,
    merchant: row.merchant,
    description: row.description,
    notes: row.notes,
    date: row.date,
    recurringId: row.recurring_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    accountName: row.account_name ?? undefined,
    toAccountName: row.to_account_name ?? undefined,
    categoryName: row.category_name ?? undefined,
    categoryIcon: row.category_icon ?? undefined,
    categoryColor: row.category_color ?? undefined,
  };
}

export function validateTransactionInput(input: TransactionInput): string | null {
  return validateTransaction(input);
}

export async function createTransaction(input: TransactionInput): Promise<Transaction> {
  const validation = validateTransactionInput(input);
  if (validation) throw new Error(validation);

  const db = await getDatabase();
  const id = createId('txn');
  const timestamp = nowISO();

  await db.runAsync(
    `INSERT INTO transactions
      (id, type, amount, currency, account_id, to_account_id, category_id, merchant, description, notes, date, recurring_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.type,
    input.amount,
    input.currency,
    input.accountId,
    input.type === 'transfer' ? input.toAccountId ?? null : null,
    input.type === 'transfer' ? null : input.categoryId ?? null,
    input.merchant?.trim() ?? '',
    input.description?.trim() ?? '',
    input.notes?.trim() ?? '',
    input.date,
    input.recurringId ?? null,
    timestamp,
    timestamp,
  );

  const created = await getTransaction(id);
  if (!created) throw new Error('Transaction could not be saved.');
  return created;
}

export async function updateTransaction(id: string, input: TransactionInput): Promise<Transaction> {
  const validation = validateTransactionInput(input);
  if (validation) throw new Error(validation);

  const db = await getDatabase();
  await db.runAsync(
    `UPDATE transactions SET
      type = ?, amount = ?, currency = ?, account_id = ?, to_account_id = ?, category_id = ?,
      merchant = ?, description = ?, notes = ?, date = ?, updated_at = ?
     WHERE id = ?`,
    input.type,
    input.amount,
    input.currency,
    input.accountId,
    input.type === 'transfer' ? input.toAccountId ?? null : null,
    input.type === 'transfer' ? null : input.categoryId ?? null,
    input.merchant?.trim() ?? '',
    input.description?.trim() ?? '',
    input.notes?.trim() ?? '',
    input.date,
    nowISO(),
    id,
  );

  const updated = await getTransaction(id);
  if (!updated) throw new Error('Transaction not found.');
  return updated;
}

export async function getTransaction(id: string): Promise<Transaction | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<TransactionRow>(`${TRANSACTION_SELECT} WHERE t.id = ?`, id);
  return row ? mapTransaction(row) : null;
}

export async function deleteTransaction(id: string): Promise<Transaction | null> {
  const existing = await getTransaction(id);
  if (!existing) return null;
  const db = await getDatabase();
  await db.runAsync('DELETE FROM transactions WHERE id = ?', id);
  return existing;
}

/** Restores an undone deletion byte-for-byte so IDs remain stable. */
export async function restoreTransaction(transaction: Transaction): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT OR REPLACE INTO transactions
      (id, type, amount, currency, account_id, to_account_id, category_id, merchant, description, notes, date, recurring_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    transaction.id,
    transaction.type,
    transaction.amount,
    transaction.currency,
    transaction.accountId,
    transaction.toAccountId,
    transaction.categoryId,
    transaction.merchant,
    transaction.description,
    transaction.notes,
    transaction.date,
    transaction.recurringId,
    transaction.createdAt,
    transaction.updatedAt,
  );
}

export async function listTransactions(filters: TransactionFilters = {}): Promise<Transaction[]> {
  const db = await getDatabase();
  const clauses: string[] = [];
  const params: (string | number | null)[] = [];

  if (filters.search?.trim()) {
    const term = `%${filters.search.trim()}%`;
    clauses.push(
      '(t.merchant LIKE ? OR t.description LIKE ? OR t.notes LIKE ? OR c.name LIKE ? OR a.name LIKE ? OR CAST(t.amount AS TEXT) LIKE ?)',
    );
    params.push(term, term, term, term, term, term);
  }

  if (filters.types?.length) {
    clauses.push(`t.type IN (${filters.types.map(() => '?').join(', ')})`);
    params.push(...filters.types);
  }

  if (filters.categoryIds?.length) {
    clauses.push(`t.category_id IN (${filters.categoryIds.map(() => '?').join(', ')})`);
    params.push(...filters.categoryIds);
  }

  if (filters.accountIds?.length) {
    clauses.push(
      `(t.account_id IN (${filters.accountIds.map(() => '?').join(', ')}) OR t.to_account_id IN (${filters.accountIds
        .map(() => '?')
        .join(', ')}))`,
    );
    params.push(...filters.accountIds, ...filters.accountIds);
  }

  if (filters.startDate) {
    clauses.push('t.date >= ?');
    params.push(filters.startDate);
  }

  if (filters.endDate) {
    clauses.push('t.date < ?');
    params.push(filters.endDate);
  }

  const orderBy =
    filters.sort === 'date_asc'
      ? 't.date ASC, t.created_at ASC'
      : filters.sort === 'amount_desc'
        ? 't.amount DESC, t.date DESC'
        : filters.sort === 'amount_asc'
          ? 't.amount ASC, t.date DESC'
          : 't.date DESC, t.created_at DESC';

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const limitClause = filters.limit ? 'LIMIT ? OFFSET ?' : '';
  if (filters.limit) {
    params.push(filters.limit, filters.offset ?? 0);
  }

  const rows = await db.getAllAsync<TransactionRow>(
    `${TRANSACTION_SELECT} ${where} ORDER BY ${orderBy} ${limitClause}`,
    params,
  );
  return rows.map(mapTransaction);
}

export async function listRecentTransactions(limit = 5): Promise<Transaction[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TransactionRow>(
    `${TRANSACTION_SELECT} ORDER BY t.date DESC, t.created_at DESC LIMIT ?`,
    limit,
  );
  return rows.map(mapTransaction);
}

export async function countTransactions(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ total: number }>('SELECT COUNT(*) AS total FROM transactions');
  return row?.total ?? 0;
}

export interface ExportRow extends Transaction {
  categoryName: string;
  accountName: string;
  toAccountName: string;
}

export async function listTransactionsForExport(): Promise<ExportRow[]> {
  const transactions = await listTransactions({ sort: 'date_asc' });
  return transactions.map((transaction) => ({
    ...transaction,
    categoryName: transaction.categoryName ?? '',
    accountName: transaction.accountName ?? '',
    toAccountName: transaction.toAccountName ?? '',
  }));
}
