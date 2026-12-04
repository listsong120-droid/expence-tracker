import { create } from 'zustand';
import { resetDatabase, getDatabase } from '../database/database';
import { listAccounts } from '../database/repositories/accounts';
import { listBudgetsWithProgress } from '../database/repositories/budgets';
import { listCategories } from '../database/repositories/categories';
import { listGoals } from '../database/repositories/goals';
import {
  DEFAULT_PREFERENCES,
  getPreferences,
  getUserProfile,
  patchPreferences,
  updateUserName,
} from '../database/repositories/preferences';
import { processDueRecurring } from '../database/repositories/recurring';
import type { Account, BudgetWithProgress, Category, Preferences, SavingsGoal, UserProfile } from '../types';

interface AppState {
  ready: boolean;
  bootError: string | null;
  preferences: Preferences;
  user: UserProfile | null;
  accounts: Account[];
  categories: Category[];
  budgets: BudgetWithProgress[];
  goals: SavingsGoal[];
  revision: number;
  bootstrap: () => Promise<void>;
  reload: () => Promise<void>;
  setPreferences: (patch: Partial<Preferences>) => Promise<void>;
  saveUserName: (name: string) => Promise<void>;
  resetApplication: () => Promise<void>;
}

const EMPTY_USER: UserProfile = {
  id: 'user_local',
  name: 'Spendly User',
  email: null,
  avatarColor: '#7C8CF8',
  createdAt: new Date().toISOString(),
};

export const useAppStore = create<AppState>((set, get) => ({
  ready: false,
  bootError: null,
  preferences: { ...DEFAULT_PREFERENCES },
  user: null,
  accounts: [],
  categories: [],
  budgets: [],
  goals: [],
  revision: 0,

  bootstrap: async () => {
    try {
      await getDatabase();
      const preferences = await getPreferences();

      // Materialise any recurring entries that fell due while the app was closed
      // before aggregates are read, so budgets and balances are already current.
      await processDueRecurring();

      const [user, accounts, categories, budgets, goals] = await Promise.all([
        getUserProfile(),
        listAccounts(),
        listCategories(),
        listBudgetsWithProgress(preferences.currency),
        listGoals(preferences.currency),
      ]);

      set({
        ready: true,
        bootError: null,
        preferences,
        user,
        accounts,
        categories,
        budgets,
        goals,
        revision: get().revision + 1,
      });
    } catch (error) {
      set({
        ready: true,
        bootError: error instanceof Error ? error.message : 'The local database could not be opened.',
      });
    }
  },

  reload: async () => {
    const preferences = get().preferences;
    const [accounts, categories, budgets, goals] = await Promise.all([
      listAccounts(),
      listCategories(),
      listBudgetsWithProgress(preferences.currency),
      listGoals(preferences.currency),
    ]);
    set({ accounts, categories, budgets, goals, revision: get().revision + 1 });
  },

  setPreferences: async (patch) => {
    const next = await patchPreferences(patch);
    set({ preferences: next });
    if (patch.currency || patch.themeMode) {
      await get().reload();
    }
  },

  saveUserName: async (name) => {
    const user = get().user ?? EMPTY_USER;
    await updateUserName(user.id, name);
    set({ user: { ...user, name: name.trim() || 'Spendly User' } });
  },

  resetApplication: async () => {
    await resetDatabase();
    set({
      preferences: { ...DEFAULT_PREFERENCES },
      user: EMPTY_USER,
      accounts: [],
      categories: [],
      budgets: [],
      goals: [],
      ready: false,
      bootError: null,
      revision: get().revision + 1,
    });
    await get().bootstrap();
  },
}));
