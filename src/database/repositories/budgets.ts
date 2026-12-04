import { getDatabase } from '../database';
import type { Budget, BudgetPeriod, BudgetWithProgress, CurrencyCode } from '../../types';
import { parseISODate, todayISO } from '../../utils/date';
import { createId, nowISO } from '../../utils/id';
import { budgetPeriodBounds } from '../../utils/period';

interface BudgetRow {
  id: string;
  name: string;
  category_id: string | null;
  amount: number;
  period: string;
  currency: string;
  start_date: string;
  created_at: string;
  category_name: string | null;
  category_color: string | null;
  category_icon: string | null;
}

const BUDGET_SELECT = `
  SELECT b.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon
  FROM budgets b
  LEFT JOIN categories c ON c.id = b.category_id
`;

function mapBudget(row: BudgetRow): Budget {
  return {
    id: row.id,
    name: row.name,
    categoryId: row.category_id,
    amount: row.amount,
    period: row.period as BudgetPeriod,
    currency: row.currency as CurrencyCode,
    startDate: row.start_date,
    createdAt: row.created_at,
  };
}

export async function listBudgets(currency: CurrencyCode): Promise<Budget[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<BudgetRow>(
    `${BUDGET_SELECT} WHERE b.currency = ? ORDER BY b.created_at ASC`,
    currency,
  );
  return rows.map(mapBudget);
}

export async function listBudgetsWithProgress(
  currency: CurrencyCode,
  reference: Date = new Date(),
): Promise<BudgetWithProgress[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<BudgetRow>(
    `${BUDGET_SELECT} WHERE b.currency = ? ORDER BY b.created_at ASC`,
    currency,
  );

  const results: BudgetWithProgress[] = [];
  for (const row of rows) {
    const bounds = budgetPeriodBounds(row.period as BudgetPeriod, reference);
    const spendRow = await db.getFirstAsync<{ total: number | null }>(
      `SELECT SUM(amount) AS total FROM transactions
       WHERE type = 'expense' AND currency = ? AND date >= ? AND date < ?
         AND (? IS NULL OR category_id = ?)`,
      row.currency,
      bounds.start,
      bounds.end,
      row.category_id,
      row.category_id,
    );
    const spent = spendRow?.total ?? 0;
    const remaining = row.amount - spent;
    const percentage = row.amount > 0 ? Math.min(999, (spent / row.amount) * 100) : 0;
    results.push({
      ...mapBudget(row),
      spent,
      remaining,
      percentage,
      periodStart: bounds.start,
      periodEnd: bounds.end,
      categoryName: row.category_name,
      categoryColor: row.category_color,
      categoryIcon: row.category_icon,
    });
  }
  return results;
}

export async function getBudget(id: string): Promise<Budget | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<BudgetRow>(`${BUDGET_SELECT} WHERE b.id = ?`, id);
  return row ? mapBudget(row) : null;
}

export interface BudgetInput {
  name: string;
  categoryId: string | null;
  amount: number;
  period: BudgetPeriod;
  currency: CurrencyCode;
  startDate: string;
}

export async function createBudget(input: BudgetInput): Promise<Budget> {
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error('Enter a budget amount.');
  const db = await getDatabase();
  const id = createId('bdg');
  await db.runAsync(
    `INSERT INTO budgets (id, name, category_id, amount, period, currency, start_date, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.name.trim() || 'Budget',
    input.categoryId,
    input.amount,
    input.period,
    input.currency,
    input.startDate || todayISO(),
    nowISO(),
  );
  const budget = await getBudget(id);
  if (!budget) throw new Error('Budget could not be created.');
  return budget;
}

export async function updateBudget(id: string, input: BudgetInput): Promise<Budget> {
  if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error('Enter a budget amount.');
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE budgets SET name = ?, category_id = ?, amount = ?, period = ?, currency = ?, start_date = ? WHERE id = ?`,
    input.name.trim() || 'Budget',
    input.categoryId,
    input.amount,
    input.period,
    input.currency,
    input.startDate || todayISO(),
    id,
  );
  const budget = await getBudget(id);
  if (!budget) throw new Error('Budget not found.');
  return budget;
}

export async function deleteBudget(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM budgets WHERE id = ?', id);
}

export async function getBudgetSpendForPeriod(
  currency: CurrencyCode,
  period: BudgetPeriod,
  categoryId: string | null,
  reference: Date = new Date(),
): Promise<number> {
  const bounds = budgetPeriodBounds(period, reference);
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ total: number | null }>(
    `SELECT SUM(amount) AS total FROM transactions
     WHERE type = 'expense' AND currency = ? AND date >= ? AND date < ?
       AND (? IS NULL OR category_id = ?)`,
    currency,
    bounds.start,
    bounds.end,
    categoryId,
    categoryId,
  );
  return row?.total ?? 0;
}

export function budgetStartDateLabel(startDate: string): string {
  return parseISODate(startDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
