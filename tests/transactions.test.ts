import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAccountBalances,
  summariseEntries,
  validateTransaction,
  type LedgerEntry,
} from '../src/features/transactions/validation';
import type { CurrencyCode } from '../src/types';

const accounts: { id: string; openingBalance: number; currency: CurrencyCode }[] = [
  { id: 'cash', openingBalance: 5000, currency: 'INR' },
  { id: 'bank', openingBalance: 20000, currency: 'INR' },
  { id: 'usd', openingBalance: 100, currency: 'USD' },
];

test('valid expense, income and transfer payloads pass', () => {
  assert.equal(
    validateTransaction({
      type: 'expense',
      amount: 250,
      accountId: 'cash',
      toAccountId: null,
      categoryId: 'cat_food',
      date: '2026-03-01',
    }),
    null,
  );
  assert.equal(
    validateTransaction(
      { type: 'transfer', amount: 500, accountId: 'cash', toAccountId: 'bank', categoryId: null, date: '2026-03-01' },
      { accounts },
    ),
    null,
  );
});

test('zero and negative amounts are rejected', () => {
  for (const amount of [0, -10, Number.NaN]) {
    assert.match(
      validateTransaction({
        type: 'expense',
        amount,
        accountId: 'cash',
        toAccountId: null,
        categoryId: 'cat_food',
        date: '2026-03-01',
      }) ?? '',
      /greater than zero/,
    );
  }
});

test('expenses require a category, transfers require two accounts', () => {
  assert.match(
    validateTransaction({
      type: 'expense',
      amount: 10,
      accountId: 'cash',
      toAccountId: null,
      categoryId: null,
      date: '2026-03-01',
    }) ?? '',
    /category/,
  );

  assert.match(
    validateTransaction({
      type: 'transfer',
      amount: 10,
      accountId: 'cash',
      toAccountId: 'cash',
      categoryId: null,
      date: '2026-03-01',
    }) ?? '',
    /different accounts/,
  );

  assert.match(
    validateTransaction(
      { type: 'transfer', amount: 10, accountId: 'cash', toAccountId: 'usd', categoryId: null, date: '2026-03-01' },
      { accounts },
    ) ?? '',
    /same currency/,
  );
});

test('account balances follow income, expenses and transfers', () => {
  const entries: LedgerEntry[] = [
    { type: 'income', amount: 3000, accountId: 'cash', toAccountId: null },
    { type: 'expense', amount: 1200, accountId: 'cash', toAccountId: null },
    { type: 'transfer', amount: 500, accountId: 'cash', toAccountId: 'bank' },
  ];

  const balances = computeAccountBalances(accounts, entries);
  assert.equal(balances.cash, 5000 + 3000 - 1200 - 500);
  assert.equal(balances.bank, 20000 + 500);
  assert.equal(balances.usd, 100);
});

test('transfers are neither income nor expense', () => {
  const entries: LedgerEntry[] = [
    { type: 'income', amount: 1000, accountId: 'cash', toAccountId: null },
    { type: 'expense', amount: 400, accountId: 'cash', toAccountId: null },
    { type: 'transfer', amount: 250, accountId: 'cash', toAccountId: 'bank' },
  ];

  const summary = summariseEntries(entries);
  assert.equal(summary.income, 1000);
  assert.equal(summary.expense, 400);
  assert.equal(summary.savings, 600);
});

test('empty ledgers keep opening balances intact', () => {
  const balances = computeAccountBalances(accounts, []);
  assert.deepEqual(balances, { cash: 5000, bank: 20000, usd: 100 });
});
