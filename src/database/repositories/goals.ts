import { getDatabase } from '../database';
import type { CurrencyCode, GoalContribution, SavingsGoal } from '../../types';
import { createId, nowISO } from '../../utils/id';

interface GoalRow {
  id: string;
  title: string;
  target_amount: number;
  target_date: string | null;
  color: string;
  icon: string;
  currency: string;
  created_at: string;
  current_amount: number;
}

const GOAL_SELECT = `
  SELECT g.*,
    COALESCE((SELECT SUM(gc.amount) FROM goal_contributions gc WHERE gc.goal_id = g.id), 0) AS current_amount
  FROM savings_goals g
`;

function mapGoal(row: GoalRow): SavingsGoal {
  return {
    id: row.id,
    title: row.title,
    targetAmount: row.target_amount,
    currentAmount: row.current_amount ?? 0,
    targetDate: row.target_date,
    color: row.color,
    icon: row.icon,
    currency: row.currency as CurrencyCode,
    createdAt: row.created_at,
  };
}

export async function listGoals(currency?: CurrencyCode): Promise<SavingsGoal[]> {
  const db = await getDatabase();
  const rows = currency
    ? await db.getAllAsync<GoalRow>(`${GOAL_SELECT} WHERE g.currency = ? ORDER BY g.created_at ASC`, currency)
    : await db.getAllAsync<GoalRow>(`${GOAL_SELECT} ORDER BY g.created_at ASC`);
  return rows.map(mapGoal);
}

export async function getGoal(id: string): Promise<SavingsGoal | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<GoalRow>(`${GOAL_SELECT} WHERE g.id = ?`, id);
  return row ? mapGoal(row) : null;
}

export interface GoalInput {
  title: string;
  targetAmount: number;
  targetDate: string | null;
  color: string;
  icon: string;
  currency: CurrencyCode;
}

export async function createGoal(input: GoalInput): Promise<SavingsGoal> {
  if (!input.title.trim()) throw new Error('Give your goal a name.');
  if (!Number.isFinite(input.targetAmount) || input.targetAmount <= 0) {
    throw new Error('Enter a target amount.');
  }
  const db = await getDatabase();
  const id = createId('goal');
  await db.runAsync(
    `INSERT INTO savings_goals (id, title, target_amount, target_date, color, icon, currency, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.title.trim(),
    input.targetAmount,
    input.targetDate,
    input.color,
    input.icon,
    input.currency,
    nowISO(),
  );
  const goal = await getGoal(id);
  if (!goal) throw new Error('Goal could not be created.');
  return goal;
}

export async function updateGoal(id: string, input: GoalInput): Promise<SavingsGoal> {
  if (!input.title.trim()) throw new Error('Give your goal a name.');
  if (!Number.isFinite(input.targetAmount) || input.targetAmount <= 0) {
    throw new Error('Enter a target amount.');
  }
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE savings_goals SET title = ?, target_amount = ?, target_date = ?, color = ?, icon = ?, currency = ? WHERE id = ?`,
    input.title.trim(),
    input.targetAmount,
    input.targetDate,
    input.color,
    input.icon,
    input.currency,
    id,
  );
  const goal = await getGoal(id);
  if (!goal) throw new Error('Goal not found.');
  return goal;
}

export async function deleteGoal(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM savings_goals WHERE id = ?', id);
}

export async function addContribution(
  goalId: string,
  amount: number,
  note = '',
  date: string = new Date().toISOString().slice(0, 10),
): Promise<void> {
  if (!Number.isFinite(amount) || amount === 0) throw new Error('Enter an amount.');
  if (amount < 0) {
    const goal = await getGoal(goalId);
    if (goal && goal.currentAmount + amount < 0) {
      throw new Error('You cannot withdraw more than you have saved.');
    }
  }
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO goal_contributions (id, goal_id, amount, note, date, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    createId('contrib'),
    goalId,
    amount,
    note.trim(),
    date,
    nowISO(),
  );
}

export async function listContributions(goalId: string): Promise<GoalContribution[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    goal_id: string;
    amount: number;
    note: string;
    date: string;
    created_at: string;
  }>('SELECT * FROM goal_contributions WHERE goal_id = ? ORDER BY date DESC, created_at DESC', goalId);
  return rows.map((row) => ({
    id: row.id,
    goalId: row.goal_id,
    amount: row.amount,
    note: row.note,
    date: row.date,
    createdAt: row.created_at,
  }));
}
