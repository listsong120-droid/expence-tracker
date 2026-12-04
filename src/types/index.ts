export type TransactionType = 'expense' | 'income' | 'transfer';
export type CategoryType = 'expense' | 'income';
export type AccountType = 'cash' | 'bank' | 'savings' | 'credit' | 'custom';
export type BudgetPeriod = 'monthly' | 'weekly';
export type RecurrenceFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type ThemeMode = 'dark' | 'light' | 'system';
export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED' | 'JPY';
export type SortOption = 'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc';

export interface UserProfile {
  id: string;
  name: string;
  email: string | null;
  avatarColor: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: CategoryType;
  isDefault: boolean;
  createdAt: string;
}

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  openingBalance: number;
  currentBalance: number;
  currency: CurrencyCode;
  color: string;
  icon: string;
  archived: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  accountId: string;
  toAccountId: string | null;
  categoryId: string | null;
  merchant: string;
  description: string;
  notes: string;
  date: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
  recurringId: string | null;
  accountName?: string;
  toAccountName?: string;
  categoryName?: string;
  categoryIcon?: string;
  categoryColor?: string;
}

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  accountId: string;
  toAccountId?: string | null;
  categoryId?: string | null;
  merchant?: string;
  description?: string;
  notes?: string;
  date: string;
  recurringId?: string | null;
}

export interface TransactionFilters {
  search?: string;
  types?: TransactionType[];
  categoryIds?: string[];
  accountIds?: string[];
  startDate?: string;
  endDate?: string;
  sort?: SortOption;
  limit?: number;
  offset?: number;
}

export interface Budget {
  id: string;
  name: string;
  categoryId: string | null;
  amount: number;
  period: BudgetPeriod;
  currency: CurrencyCode;
  startDate: string;
  createdAt: string;
}

export interface BudgetWithProgress extends Budget {
  spent: number;
  remaining: number;
  percentage: number;
  periodStart: string;
  periodEnd: string;
  categoryName: string | null;
  categoryColor: string | null;
  categoryIcon: string | null;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string | null;
  color: string;
  icon: string;
  currency: CurrencyCode;
  createdAt: string;
}

export interface GoalContribution {
  id: string;
  goalId: string;
  amount: number;
  note: string;
  date: string;
  createdAt: string;
}

export interface RecurringTransaction {
  id: string;
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  accountId: string;
  toAccountId: string | null;
  categoryId: string | null;
  merchant: string;
  description: string;
  frequency: RecurrenceFrequency;
  startDate: string;
  endDate: string | null;
  nextRunDate: string;
  lastRunDate: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface RecurringInput {
  type: TransactionType;
  amount: number;
  currency: CurrencyCode;
  accountId: string;
  toAccountId?: string | null;
  categoryId?: string | null;
  merchant?: string;
  description?: string;
  frequency: RecurrenceFrequency;
  startDate: string;
  endDate?: string | null;
}

export interface Preferences {
  onboardingComplete: boolean;
  currency: CurrencyCode;
  themeMode: ThemeMode;
  language: string;
  userName: string;
  trackingFocus: string[];
  notificationsEnabled: boolean;
  biometricEnabled: boolean;
  hideBalances: boolean;
  lastBudgetNotice: Record<string, string>;
}

export interface CategorySpend {
  categoryId: string;
  name: string;
  color: string;
  icon: string;
  amount: number;
  percentage: number;
  transactions: number;
}

export interface PeriodTotals {
  income: number;
  expense: number;
  savings: number;
  label: string;
}

export interface MonthlySummary {
  income: number;
  expense: number;
  savings: number;
  previousIncome: number;
  previousExpense: number;
  percentageChange: number;
  monthLabel: string;
}

export interface TrendPoint {
  label: string;
  value: number;
  key: string;
}

export interface SeriesPoint {
  key: string;
  label: string;
  value: number;
  secondary?: number;
}

export interface DashboardData {
  totalBalance: number;
  otherCurrencyBalances: { currency: CurrencyCode; amount: number }[];
  summary: MonthlySummary;
  trend: TrendPoint[];
  trendTotal: number;
  trendPreviousTotal: number;
  categories: CategorySpend[];
  recent: Transaction[];
  budgets: BudgetWithProgress[];
  budgetLimit: number;
  budgetSpent: number;
  primaryGoal: SavingsGoal | null;
}

export interface Insight {
  id: string;
  tone: 'positive' | 'negative' | 'neutral' | 'warning';
  title: string;
  detail: string;
  icon: string;
}

export interface StatisticsData {
  expenseTotal: number;
  incomeTotal: number;
  netCashflow: number;
  averageDaily: number;
  highestExpense: Transaction | null;
  lowestExpense: Transaction | null;
  categories: CategorySpend[];
  incomeSources: CategorySpend[];
  cashflow: { key: string; label: string; income: number; expense: number }[];
  monthlyIncome: TrendPoint[];
  monthlyExpense: TrendPoint[];
}

export type TrendRange = '7d' | '30d' | '6m' | '1y';

export interface CsvRow {
  id: string;
  date: string;
  type: string;
  amount: string;
  currency: string;
  category: string;
  account: string;
  description: string;
  notes: string;
}

export interface ImportPreviewRow {
  line: number;
  date: string;
  type: TransactionType | null;
  amount: number | null;
  currency: string;
  category: string;
  account: string;
  description: string;
  notes: string;
  duplicate: boolean;
  error: string | null;
}
