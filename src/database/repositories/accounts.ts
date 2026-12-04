import { getDatabase } from '../database';
import type { Account, AccountType, CurrencyCode } from '../../types';
import { createId, nowISO } from '../../utils/id';

interface AccountRow {
  id: string;
  name: string;
  type: string;
  opening_balance: number;
  currency: string;
  color: string;
  icon: string;
  archived: number;
  created_at: string;
  current_balance: number;
}

const ACCOUNT_SELECT = `
  SELECT
    a.id, a.name, a.type, a.opening_balance, a.currency, a.color, a.icon, a.archived, a.created_at,
    a.opening_balance
      + COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = a.id AND t.type = 'income'), 0)
      - COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = a.id AND t.type = 'expense'), 0)
      - COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.account_id = a.id AND t.type = 'transfer'), 0)
      + COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.to_account_id = a.id AND t.type = 'transfer'), 0)
      AS current_balance
  FROM accounts a
`;

function mapAccount(row: AccountRow): Account {
  return {
    id: row.id,
    name: row.name,
    type: row.type as AccountType,
    openingBalance: row.opening_balance,
    currentBalance: row.current_balance ?? 0,
    currency: row.currency as CurrencyCode,
    color: row.color,
    icon: row.icon,
    archived: row.archived === 1,
    createdAt: row.created_at,
  };
}

export async function listAccounts(includeArchived = false): Promise<Account[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<AccountRow>(
    `${ACCOUNT_SELECT} ${includeArchived ? '' : 'WHERE a.archived = 0'} ORDER BY a.created_at ASC`,
  );
  return rows.map(mapAccount);
}

export async function getAccount(id: string): Promise<Account | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<AccountRow>(`${ACCOUNT_SELECT} WHERE a.id = ?`, id);
  return row ? mapAccount(row) : null;
}

export interface AccountInput {
  name: string;
  type: AccountType;
  openingBalance: number;
  currency: CurrencyCode;
  color: string;
  icon: string;
}

export async function createAccount(input: AccountInput): Promise<Account> {
  const db = await getDatabase();
  const id = createId('acc');
  await db.runAsync(
    `INSERT INTO accounts (id, name, type, opening_balance, currency, color, icon, archived, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
    id,
    input.name.trim(),
    input.type,
    input.openingBalance,
    input.currency,
    input.color,
    input.icon,
    nowISO(),
  );
  const account = await getAccount(id);
  if (!account) throw new Error('Account could not be created.');
  return account;
}

export async function updateAccount(id: string, input: AccountInput): Promise<Account> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE accounts SET name = ?, type = ?, opening_balance = ?, currency = ?, color = ?, icon = ? WHERE id = ?`,
    input.name.trim(),
    input.type,
    input.openingBalance,
    input.currency,
    input.color,
    input.icon,
    id,
  );
  const account = await getAccount(id);
  if (!account) throw new Error('Account not found.');
  return account;
}

export async function accountTransactionCount(id: string): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM transactions WHERE account_id = ? OR to_account_id = ?',
    id,
    id,
  );
  return row?.total ?? 0;
}

/** Hard delete is only allowed for accounts with a clean ledger. */
export async function deleteAccount(id: string): Promise<void> {
  const count = await accountTransactionCount(id);
  if (count > 0) {
    throw new Error('This account has transactions. Archive it instead to keep your ledger intact.');
  }
  const db = await getDatabase();
  await db.runAsync('DELETE FROM accounts WHERE id = ?', id);
}

export async function setAccountArchived(id: string, archived: boolean): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE accounts SET archived = ? WHERE id = ?', archived ? 1 : 0, id);
}

/** Balances are always grouped by the account's own currency — never converted. */
export async function getBalancesByCurrency(): Promise<Record<string, number>> {
  const accounts = await listAccounts();
  const totals: Record<string, number> = {};
  for (const account of accounts) {
    totals[account.currency] = (totals[account.currency] ?? 0) + account.currentBalance;
  }
  return totals;
}

export async function getTotalBalance(currency: CurrencyCode): Promise<number> {
  const totals = await getBalancesByCurrency();
  return totals[currency] ?? 0;
}
