import { getDatabase } from '../database';
import type {
  CategorySpend,
  CurrencyCode,
  DashboardData,
  Insight,
  MonthlySummary,
  StatisticsData,
  Transaction,
  TrendPoint,
  TrendRange,
} from '../../types';
import {
  addDays,
  addMonths,
  formatWeekday,
  monthLabel,
  parseISODate,
  startOfMonth,
  startOfNextMonth,
  toISODate,
} from '../../utils/date';
import { buildInsights } from '../../features/analytics/insights';
import { getBalancesByCurrency } from './accounts';
import { listBudgetsWithProgress } from './budgets';
import { listGoals } from './goals';
import { listRecentTransactions } from './transactions';

interface TrendRow {
  date: string;
  total: number;
}

export function monthBounds(reference: Date = new Date()): { start: string; end: string } {
  return {
    start: toISODate(startOfMonth(reference)),
    end: toISODate(startOfNextMonth(reference)),
  };
}

async function sumForType(
  type: 'income' | 'expense',
  currency: CurrencyCode,
  start: string,
  end: string,
): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ total: number | null }>(
    `SELECT SUM(amount) AS total FROM transactions
     WHERE type = ? AND currency = ? AND date >= ? AND date < ?`,
    type,
    currency,
    start,
    end,
  );
  return row?.total ?? 0;
}

export async function getMonthlySummary(
  currency: CurrencyCode,
  reference: Date = new Date(),
): Promise<MonthlySummary> {
  const current = monthBounds(reference);
  const previousStart = toISODate(addMonths(startOfMonth(reference), -1));

  const [income, expense, previousIncome, previousExpense] = await Promise.all([
    sumForType('income', currency, current.start, current.end),
    sumForType('expense', currency, current.start, current.end),
    sumForType('income', currency, previousStart, current.start),
    sumForType('expense', currency, previousStart, current.start),
  ]);

  const percentageChange =
    previousExpense > 0
      ? ((expense - previousExpense) / previousExpense) * 100
      : expense > 0
        ? 100
        : 0;

  return {
    income,
    expense,
    savings: income - expense,
    previousIncome,
    previousExpense,
    percentageChange,
    monthLabel: monthLabel(reference),
  };
}

interface TrendResult {
  points: TrendPoint[];
  total: number;
  previousTotal: number;
  start: string;
  end: string;
}

export async function getTrend(range: TrendRange, currency: CurrencyCode): Promise<TrendResult> {
  const db = await getDatabase();
  const today = new Date();
  const isDaily = range === '7d' || range === '30d';
  const days = range === '7d' ? 7 : 30;
  const months = range === '6m' ? 6 : 12;

  const start = isDaily
    ? toISODate(addDays(today, -(days - 1)))
    : toISODate(startOfMonth(addMonths(today, -(months - 1))));
  const end = toISODate(addDays(today, 1));

  const rows = await db.getAllAsync<TrendRow>(
    `SELECT date, SUM(amount) AS total FROM transactions
     WHERE type = 'expense' AND currency = ? AND date >= ? AND date < ?
     GROUP BY date ORDER BY date ASC`,
    currency,
    start,
    end,
  );

  const byDate = new Map<string, number>();
  const byMonth = new Map<string, number>();
  for (const row of rows) {
    byDate.set(row.date, (byDate.get(row.date) ?? 0) + row.total);
    const key = row.date.slice(0, 7);
    byMonth.set(key, (byMonth.get(key) ?? 0) + row.total);
  }

  const points: TrendPoint[] = [];
  if (isDaily) {
    for (let index = 0; index < days; index += 1) {
      const date = addDays(parseISODate(start), index);
      const iso = toISODate(date);
      points.push({
        key: iso,
        label: range === '7d' ? formatWeekday(iso) : `${date.getDate()}`,
        value: byDate.get(iso) ?? 0,
      });
    }
  } else {
    for (let index = 0; index < months; index += 1) {
      const date = addMonths(startOfMonth(addMonths(today, -(months - 1))), index);
      const key = toISODate(date).slice(0, 7);
      points.push({
        key,
        label: monthLabel(date).split(' ')[0],
        value: byMonth.get(key) ?? 0,
      });
    }
  }

  const previousStart = isDaily
    ? toISODate(addDays(parseISODate(start), -days))
    : toISODate(addMonths(parseISODate(start), -months));
  const previousTotal = await sumForType('expense', currency, previousStart, start);
  const total = points.reduce((sum, point) => sum + point.value, 0);

  return { points, total, previousTotal, start, end };
}

export async function getCategoryBreakdown(
  currency: CurrencyCode,
  start: string,
  end: string,
  type: 'expense' | 'income' = 'expense',
): Promise<CategorySpend[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: string | null;
    name: string | null;
    color: string | null;
    icon: string | null;
    total: number;
    txns: number;
  }>(
    `SELECT t.category_id AS id, c.name AS name, c.color AS color, c.icon AS icon,
            SUM(t.amount) AS total, COUNT(*) AS txns
     FROM transactions t
     LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.type = ? AND t.currency = ? AND t.date >= ? AND t.date < ?
     GROUP BY t.category_id
     ORDER BY total DESC`,
    type,
    currency,
    start,
    end,
  );

  const grandTotal = rows.reduce((sum, row) => sum + row.total, 0);
  return rows.map((row) => ({
    categoryId: row.id ?? 'uncategorised',
    name: row.name ?? 'Uncategorised',
    color: row.color ?? '#90A4AE',
    icon: row.icon ?? 'shapes',
    amount: row.total,
    percentage: grandTotal > 0 ? (row.total / grandTotal) * 100 : 0,
    transactions: row.txns,
  }));
}

export async function getDashboard(
  range: TrendRange,
  currency: CurrencyCode,
  recentLimit = 5,
): Promise<DashboardData> {
  const current = monthBounds();

  const [balances, summary, trend, categories, recent, budgets, goals] = await Promise.all([
    getBalancesByCurrency(),
    getMonthlySummary(currency),
    getTrend(range, currency),
    getCategoryBreakdown(currency, current.start, current.end, 'expense'),
    listRecentTransactions(recentLimit),
    listBudgetsWithProgress(currency),
    listGoals(currency),
  ]);

  const otherCurrencyBalances = Object.entries(balances)
    .filter(([code, amount]) => code !== currency && Math.abs(amount) > 0.001)
    .map(([code, amount]) => ({ currency: code as CurrencyCode, amount }));

  const monthlyBudgets = budgets.filter((budget) => budget.period === 'monthly');
  const budgetSource = monthlyBudgets.length > 0 ? monthlyBudgets : budgets;

  const primaryGoal =
    goals.find((goal) => goal.currentAmount < goal.targetAmount) ?? goals[0] ?? null;

  return {
    totalBalance: balances[currency] ?? 0,
    otherCurrencyBalances,
    summary,
    trend: trend.points,
    trendTotal: trend.total,
    trendPreviousTotal: trend.previousTotal,
    categories,
    recent,
    budgets,
    budgetLimit: budgetSource.reduce((sum, budget) => sum + budget.amount, 0),
    budgetSpent: budgetSource.reduce((sum, budget) => sum + budget.spent, 0),
    primaryGoal,
  };
}

interface MonthlyTypeRow {
  month: string;
  type: string;
  total: number;
}

export async function getStatistics(
  currency: CurrencyCode,
  range: TrendRange = '30d',
): Promise<StatisticsData> {
  const db = await getDatabase();
  const current = monthBounds();
  const historyStart = toISODate(startOfMonth(addMonths(new Date(), -5)));

  const [incomeTotal, expenseTotal, categories, incomeSources, historyRows] = await Promise.all([
    sumForType('income', currency, current.start, current.end),
    sumForType('expense', currency, current.start, current.end),
    getCategoryBreakdown(currency, current.start, current.end, 'expense'),
    getCategoryBreakdown(currency, current.start, current.end, 'income'),
    db.getAllAsync<MonthlyTypeRow>(
      `SELECT substr(date, 1, 7) AS month, type, SUM(amount) AS total
       FROM transactions
       WHERE currency = ? AND date >= ? AND type IN ('income', 'expense')
       GROUP BY month, type
       ORDER BY month ASC`,
      currency,
      historyStart,
    ),
  ]);

  const highest = await db.getFirstAsync<{
    id: string;
    amount: number;
    date: string;
    merchant: string;
    description: string;
    category_name: string | null;
  }>(
    `SELECT t.id, t.amount, t.date, t.merchant, t.description, c.name AS category_name
     FROM transactions t LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.type = 'expense' AND t.currency = ? AND t.date >= ? AND t.date < ?
     ORDER BY t.amount DESC LIMIT 1`,
    currency,
    current.start,
    current.end,
  );

  const lowest = await db.getFirstAsync<{
    id: string;
    amount: number;
    date: string;
    merchant: string;
    description: string;
    category_name: string | null;
  }>(
    `SELECT t.id, t.amount, t.date, t.merchant, t.description, c.name AS category_name
     FROM transactions t LEFT JOIN categories c ON c.id = t.category_id
     WHERE t.type = 'expense' AND t.currency = ? AND t.date >= ? AND t.date < ?
     ORDER BY t.amount ASC LIMIT 1`,
    currency,
    current.start,
    current.end,
  );

  const historyMap = new Map<string, { income: number; expense: number }>();
  for (const row of historyRows) {
    const entry = historyMap.get(row.month) ?? { income: 0, expense: 0 };
    if (row.type === 'income') entry.income += row.total;
    else entry.expense += row.total;
    historyMap.set(row.month, entry);
  }

  const cashflow: StatisticsData['cashflow'] = [];
  for (let index = 0; index < 6; index += 1) {
    const date = addMonths(startOfMonth(new Date()), index - 5);
    const key = toISODate(date).slice(0, 7);
    const entry = historyMap.get(key) ?? { income: 0, expense: 0 };
    cashflow.push({ key, label: monthLabel(date).split(' ')[0], ...entry });
  }

  const elapsedDays = new Date().getDate();
  const avgDaily = expenseTotal / Math.max(1, elapsedDays);

  const toTransaction = (
    row: {
      id: string;
      amount: number;
      date: string;
      merchant: string;
      description: string;
      category_name: string | null;
    } | null,
    category?: CategorySpend,
  ): Transaction | null => {
    if (!row) return null;
    return {
      id: row.id,
      type: 'expense',
      amount: row.amount,
      currency,
      accountId: '',
      toAccountId: null,
      categoryId: null,
      merchant: row.merchant,
      description: row.description,
      notes: '',
      date: row.date,
      createdAt: '',
      updatedAt: '',
      recurringId: null,
      categoryName: row.category_name ?? category?.name ?? 'Uncategorised',
    };
  };

  void range;

  return {
    expenseTotal,
    incomeTotal,
    netCashflow: incomeTotal - expenseTotal,
    averageDaily: avgDaily,
    highestExpense: toTransaction(highest ?? null),
    lowestExpense: toTransaction(lowest ?? null),
    categories,
    incomeSources,
    cashflow,
    monthlyIncome: cashflow.map((entry) => ({ key: entry.key, label: entry.label, value: entry.income })),
    monthlyExpense: cashflow.map((entry) => ({ key: entry.key, label: entry.label, value: entry.expense })),
  };
}

export async function getInsights(currency: CurrencyCode): Promise<Insight[]> {
  const current = monthBounds();
  const previousStart = toISODate(addMonths(startOfMonth(new Date()), -1));

  const [summary, categories, previousCategories, budgets] = await Promise.all([
    getMonthlySummary(currency),
    getCategoryBreakdown(currency, current.start, current.end, 'expense'),
    getCategoryBreakdown(currency, previousStart, current.start, 'expense'),
    listBudgetsWithProgress(currency),
  ]);

  return buildInsights({ currency, summary, categories, previousCategories, budgets });
}
