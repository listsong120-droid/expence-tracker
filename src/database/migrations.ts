import type * as SQLite from 'expo-sqlite';
import { DEFAULT_CATEGORIES } from '../constants/categories';
import { nowISO } from '../utils/id';
import { SCHEMA_SQL } from './schema';

type Migration = (db: SQLite.SQLiteDatabase) => Promise<void>;

const V1_SEED: Migration = async (db) => {
  const createdAt = nowISO();

  const categoryStatement = await db.prepareAsync(
    `INSERT OR IGNORE INTO categories (id, name, icon, color, type, is_default, created_at)
     VALUES ($id, $name, $icon, $color, $type, 1, $createdAt)`,
  );
  try {
    for (const category of DEFAULT_CATEGORIES) {
      await categoryStatement.executeAsync({
        $id: category.id,
        $name: category.name,
        $icon: category.icon,
        $color: category.color,
        $type: category.type,
        $createdAt: createdAt,
      });
    }
  } finally {
    await categoryStatement.finalizeAsync();
  }

  // A currency-agnostic starter account so the first transaction is one tap away.
  await db.runAsync(
    `INSERT OR IGNORE INTO accounts (id, name, type, opening_balance, currency, color, icon, archived, created_at)
     VALUES ('acc_cash', 'Cash', 'cash', 0, 'INR', '#B8F36B', 'wallet', 0, ?)`,
    createdAt,
  );

  await db.runAsync(
    `INSERT OR IGNORE INTO users (id, name, email, avatar_color, created_at)
     VALUES ('user_local', 'Spendly User', NULL, '#7C8CF8', ?)`,
    createdAt,
  );
};

/** Ordered list of migrations — index 0 upgrades user_version 0 → 1. */
const MIGRATIONS: Migration[] = [
  async (db) => {
    await db.execAsync(SCHEMA_SQL);
    await V1_SEED(db);
  },
  async (db) => {
    // Future migrations are appended here; existing data is preserved.
    await db.execAsync('SELECT 1;');
  },
];

export const DATABASE_VERSION = MIGRATIONS.length;

export async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;

  while (version < MIGRATIONS.length) {
    const migration = MIGRATIONS[version];
    await migration(db);
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version};`);
  }
}
