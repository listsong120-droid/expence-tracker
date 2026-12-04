import { getDatabase } from '../database';
import type { Preferences, UserProfile } from '../../types';
import { DEFAULT_CURRENCY } from '../../utils/currency';

const PREFERENCES_KEY = 'app_preferences';

export const DEFAULT_PREFERENCES: Preferences = {
  onboardingComplete: false,
  currency: DEFAULT_CURRENCY,
  themeMode: 'dark',
  language: 'English',
  userName: '',
  trackingFocus: [],
  notificationsEnabled: false,
  biometricEnabled: false,
  hideBalances: false,
  lastBudgetNotice: {},
};

export async function getPreferences(): Promise<Preferences> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM preferences WHERE key = ?',
    PREFERENCES_KEY,
  );
  if (!row) return { ...DEFAULT_PREFERENCES };
  try {
    const parsed = JSON.parse(row.value) as Partial<Preferences>;
    return { ...DEFAULT_PREFERENCES, ...parsed, lastBudgetNotice: parsed.lastBudgetNotice ?? {} };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export async function savePreferences(preferences: Preferences): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO preferences (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    PREFERENCES_KEY,
    JSON.stringify(preferences),
  );
}

export async function patchPreferences(patch: Partial<Preferences>): Promise<Preferences> {
  const current = await getPreferences();
  const next = { ...current, ...patch, lastBudgetNotice: { ...current.lastBudgetNotice, ...patch.lastBudgetNotice } };
  await savePreferences(next);
  return next;
}

export async function getScopedValue<T>(key: string, fallback: T): Promise<T> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM preferences WHERE key = ?', key);
  if (!row) return fallback;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return fallback;
  }
}

export async function setScopedValue(key: string, value: unknown): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO preferences (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    key,
    JSON.stringify(value),
  );
}

export async function getUserProfile(): Promise<UserProfile> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{
    id: string;
    name: string;
    email: string | null;
    avatar_color: string;
    created_at: string;
  }>('SELECT * FROM users ORDER BY created_at ASC LIMIT 1');

  if (!row) {
    return {
      id: 'user_local',
      name: 'Spendly User',
      email: null,
      avatarColor: '#7C8CF8',
      createdAt: new Date().toISOString(),
    };
  }

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    avatarColor: row.avatar_color,
    createdAt: row.created_at,
  };
}

export async function updateUserName(userId: string, name: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE users SET name = ? WHERE id = ?', name.trim(), userId);
}
