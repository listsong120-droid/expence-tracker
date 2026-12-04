import * as SQLite from 'expo-sqlite';
import { runMigrations } from './migrations';

const DATABASE_NAME = 'spendly.db';

let connection: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * Single shared connection. Opening is memoised so concurrent callers during
 * boot never race two migrations against the same file.
 */
export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!connection) {
    connection = (async () => {
      const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
      await db.execAsync('PRAGMA journal_mode = WAL;');
      await db.execAsync('PRAGMA foreign_keys = ON;');
      await runMigrations(db);
      return db;
    })();
  }
  return connection;
}

/** Wraps a multi-statement write so partial failures roll back cleanly. */
export async function withTransaction<T>(task: (db: SQLite.SQLiteDatabase) => Promise<T>): Promise<T> {
  const db = await getDatabase();
  let result: T | undefined;
  await db.withTransactionAsync(async () => {
    result = await task(db);
  });
  return result as T;
}

/**
 * Drops every table and re-seeds the demo-free defaults. Used by
 * "Reset application data" which also clears onboarding state.
 */
export async function resetDatabase(): Promise<void> {
  const db = await getDatabase();
  await db.execAsync('PRAGMA foreign_keys = OFF;');
  await db.execAsync(`
    DROP TABLE IF EXISTS goal_contributions;
    DROP TABLE IF EXISTS recurring_transactions;
    DROP TABLE IF EXISTS transactions;
    DROP TABLE IF EXISTS budgets;
    DROP TABLE IF EXISTS savings_goals;
    DROP TABLE IF EXISTS categories;
    DROP TABLE IF EXISTS accounts;
    DROP TABLE IF EXISTS users;
    DROP TABLE IF EXISTS preferences;
  `);
  await db.execAsync('PRAGMA user_version = 0;');
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await runMigrations(db);
}
