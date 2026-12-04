import type { BudgetWithProgress, CategorySpend, CurrencyCode, Insight, MonthlySummary } from '../../types';
import { formatCurrency } from '../../utils/currency';

interface InsightInput {
  currency: CurrencyCode;
  summary: MonthlySummary;
  categories: CategorySpend[];
  previousCategories: CategorySpend[];
  budgets: BudgetWithProgress[];
}

/**
 * Deterministic insights: every sentence is derived from stored transactions.
 * No sentence is produced when the underlying data does not exist.
 */
export function buildInsights({
  currency,
  summary,
  categories,
  previousCategories,
  budgets,
}: InsightInput): Insight[] {
  const insights: Insight[] = [];

  if (summary.expense === 0 && summary.income === 0) {
    return [
      {
        id: 'no-data',
        tone: 'neutral',
        title: 'No activity yet this month',
        detail: 'Add your first transaction to unlock spending insights.',
        icon: 'sparkles',
      },
    ];
  }

  const top = categories[0];
  if (top) {
    insights.push({
      id: 'top-category',
      tone: 'neutral',
      title: `${top.name} is your biggest category`,
      detail: `${formatCurrency(top.amount, currency)} across ${top.transactions} transaction${
        top.transactions === 1 ? '' : 's'
      } (${Math.round(top.percentage)}% of spending).`,
      icon: top.icon,
    });
  }

  let biggestSwing: { category: CategorySpend; change: number } | null = null;
  for (const category of categories) {
    const previous = previousCategories.find((item) => item.categoryId === category.categoryId);
    if (!previous || previous.amount <= 0) continue;
    const change = ((category.amount - previous.amount) / previous.amount) * 100;
    if (!biggestSwing || Math.abs(change) > Math.abs(biggestSwing.change)) {
      biggestSwing = { category, change };
    }
  }

  if (biggestSwing && Math.abs(biggestSwing.change) >= 5) {
    const up = biggestSwing.change > 0;
    insights.push({
      id: 'category-swing',
      tone: up ? 'negative' : 'positive',
      title: `${biggestSwing.category.name} spending ${up ? 'increased' : 'decreased'} by ${Math.abs(
        Math.round(biggestSwing.change),
      )}%`,
      detail: `${formatCurrency(biggestSwing.category.amount, currency)} this month versus ${formatCurrency(
        previousCategories.find((item) => item.categoryId === biggestSwing?.category.categoryId)?.amount ?? 0,
        currency,
      )} last month.`,
      icon: up ? 'trending-up' : 'trending-down',
    });
  }

  const highestBudget = [...budgets].sort((a, b) => b.percentage - a.percentage)[0];
  if (highestBudget && highestBudget.percentage >= 70) {
    const used = Math.min(999, Math.round(highestBudget.percentage));
    insights.push({
      id: 'budget-usage',
      tone: used >= 100 ? 'negative' : used >= 90 ? 'warning' : 'neutral',
      title:
        used >= 100
          ? `${highestBudget.name} is over budget`
          : `You have used ${used}% of ${highestBudget.name}`,
      detail:
        used >= 100
          ? `${formatCurrency(Math.abs(highestBudget.remaining), currency)} over your ${formatCurrency(
              highestBudget.amount,
              currency,
            )} limit.`
          : `${formatCurrency(highestBudget.remaining, currency)} left of ${formatCurrency(
              highestBudget.amount,
              currency,
            )}.`,
      icon: 'gauge',
    });
  }

  if (summary.income > 0) {
    const rate = (summary.savings / summary.income) * 100;
    insights.push({
      id: 'savings-rate',
      tone: rate >= 20 ? 'positive' : rate < 0 ? 'negative' : 'neutral',
      title:
        rate >= 0
          ? `You kept ${Math.round(rate)}% of your income`
          : `You spent ${Math.abs(Math.round(rate))}% more than you earned`,
      detail:
        rate >= 0
          ? `${formatCurrency(summary.savings, currency)} saved out of ${formatCurrency(
              summary.income,
              currency,
            )} earned this month.`
          : `${formatCurrency(Math.abs(summary.savings), currency)} shortfall this month.`,
      icon: 'piggy-bank',
    });
  }

  if (summary.previousExpense > 0) {
    const change = summary.percentageChange;
    insights.push({
      id: 'month-over-month',
      tone: change <= 0 ? 'positive' : 'negative',
      title: `Total spending is ${Math.abs(Math.round(change))}% ${change <= 0 ? 'lower' : 'higher'} than last month`,
      detail: `${formatCurrency(summary.expense, currency)} so far this month versus ${formatCurrency(
        summary.previousExpense,
        currency,
      )} last month.`,
      icon: change <= 0 ? 'arrow-down-right' : 'arrow-up-right',
    });
  }

  return insights;
}
