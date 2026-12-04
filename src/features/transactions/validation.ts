import type { Account, TransactionInput, TransactionType } from '../../types';

export interface ValidationContext {
  accounts: Pick<Account, 'id' | 'currency'>[];
}

/**
 * Pure validation shared by the form and the repository. Returns a human
 * readable message, or null when the payload is valid.
 */
export function validateTransaction(
  input: Pick<TransactionInput, 'type' | 'amount' | 'accountId' | 'toAccountId' | 'categoryId' | 'date'>,
  context?: ValidationContext,
): string | null {
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return 'Enter an amount greater than zero.';
  }
  if (!input.accountId) return 'Choose an account.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return 'Choose a valid date.';

  if (input.type === 'transfer') {
    if (!input.toAccountId) return 'Choose the destination account.';
    if (input.toAccountId === input.accountId) return 'Choose two different accounts for a transfer.';
    if (context) {
      const from = context.accounts.find((account) => account.id === input.accountId);
      const to = context.accounts.find((account) => account.id === input.toAccountId);
      if (from && to && from.currency !== to.currency) {
        return 'Transfers need both accounts in the same currency.';
      }
    }
    return null;
  }

  if (!input.categoryId) return 'Choose a category.';
  return null;
}

export interface LedgerEntry {
  type: TransactionType;
  amount: number;
  accountId: string;
  toAccountId: string | null;
  currency?: string;
}

/**
 * Pure balance calculation used by tests and by documentation of the SQL
 * behaviour: transfers move money without being income or expense.
 */
export function computeAccountBalances(
  accounts: { id: string; openingBalance: number }[],
  entries: LedgerEntry[],
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const account of accounts) balances[account.id] = account.openingBalance;

  for (const entry of entries) {
    if (entry.type === 'income') balances[entry.accountId] = (balances[entry.accountId] ?? 0) + entry.amount;
    if (entry.type === 'expense') balances[entry.accountId] = (balances[entry.accountId] ?? 0) - entry.amount;
    if (entry.type === 'transfer') {
      balances[entry.accountId] = (balances[entry.accountId] ?? 0) - entry.amount;
      if (entry.toAccountId) {
        balances[entry.toAccountId] = (balances[entry.toAccountId] ?? 0) + entry.amount;
      }
    }
  }

  return balances;
}

export function summariseEntries(entries: LedgerEntry[]): { income: number; expense: number; savings: number } {
  const income = entries
    .filter((entry) => entry.type === 'income')
    .reduce((sum, entry) => sum + entry.amount, 0);
  const expense = entries
    .filter((entry) => entry.type === 'expense')
    .reduce((sum, entry) => sum + entry.amount, 0);
  return { income, expense, savings: income - expense };
}
