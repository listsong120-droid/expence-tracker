import { getDatabase } from '../database';
import type { Category, CategoryType } from '../../types';
import { createId, nowISO } from '../../utils/id';

interface CategoryRow {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: string;
  is_default: number;
  created_at: string;
}

function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    color: row.color,
    type: row.type as CategoryType,
    isDefault: row.is_default === 1,
    createdAt: row.created_at,
  };
}

export async function listCategories(type?: CategoryType): Promise<Category[]> {
  const db = await getDatabase();
  const rows = type
    ? await db.getAllAsync<CategoryRow>(
        'SELECT * FROM categories WHERE type = ? ORDER BY is_default DESC, name ASC',
        type,
      )
    : await db.getAllAsync<CategoryRow>('SELECT * FROM categories ORDER BY type DESC, is_default DESC, name ASC');
  return rows.map(mapCategory);
}

export async function getCategory(id: string): Promise<Category | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<CategoryRow>('SELECT * FROM categories WHERE id = ?', id);
  return row ? mapCategory(row) : null;
}

export interface CategoryInput {
  name: string;
  icon: string;
  color: string;
  type: CategoryType;
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  const db = await getDatabase();
  const id = createId('cat');
  await db.runAsync(
    'INSERT INTO categories (id, name, icon, color, type, is_default, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)',
    id,
    input.name.trim(),
    input.icon,
    input.color,
    input.type,
    nowISO(),
  );
  const category = await getCategory(id);
  if (!category) throw new Error('Category could not be created.');
  return category;
}

export async function updateCategory(id: string, input: CategoryInput): Promise<Category> {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE categories SET name = ?, icon = ?, color = ?, type = ? WHERE id = ?',
    input.name.trim(),
    input.icon,
    input.color,
    input.type,
    id,
  );
  const category = await getCategory(id);
  if (!category) throw new Error('Category not found.');
  return category;
}

export async function categoryUsage(id: string): Promise<{ transactions: number; budgets: number }> {
  const db = await getDatabase();
  const transactions = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM transactions WHERE category_id = ?',
    id,
  );
  const budgets = await db.getFirstAsync<{ total: number }>(
    'SELECT COUNT(*) AS total FROM budgets WHERE category_id = ?',
    id,
  );
  return { transactions: transactions?.total ?? 0, budgets: budgets?.total ?? 0 };
}

/** Moves every reference to another category so a delete never orphans history. */
export async function reassignCategory(fromId: string, toId: string): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE transactions SET category_id = ? WHERE category_id = ?', toId, fromId);
    await db.runAsync('UPDATE budgets SET category_id = ? WHERE category_id = ?', toId, fromId);
  });
}

export async function deleteCategory(id: string): Promise<void> {
  const usage = await categoryUsage(id);
  if (usage.transactions > 0 || usage.budgets > 0) {
    throw new Error(
      `This category is used by ${usage.transactions} transaction(s). Reassign them before deleting.`,
    );
  }
  const db = await getDatabase();
  await db.runAsync('DELETE FROM categories WHERE id = ?', id);
}

export async function replaceAndDeleteCategory(id: string, replacementId: string): Promise<void> {
  if (id === replacementId) throw new Error('Pick a different category to move transactions to.');
  await reassignCategory(id, replacementId);
  const db = await getDatabase();
  await db.runAsync('DELETE FROM categories WHERE id = ?', id);
}
