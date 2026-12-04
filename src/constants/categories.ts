import type { Category } from '../types';

export interface DefaultCategorySeed {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: 'expense' | 'income';
}

/** Seeded on first launch. Users can edit, delete or extend these. */
export const DEFAULT_CATEGORIES: DefaultCategorySeed[] = [
  { id: 'cat_food', name: 'Food & Dining', icon: 'utensils', color: '#FF8A65', type: 'expense' },
  { id: 'cat_groceries', name: 'Groceries', icon: 'basket', color: '#81C784', type: 'expense' },
  { id: 'cat_transport', name: 'Transportation', icon: 'car', color: '#4FC3F7', type: 'expense' },
  { id: 'cat_shopping', name: 'Shopping', icon: 'bag', color: '#BA68C8', type: 'expense' },
  { id: 'cat_entertainment', name: 'Entertainment', icon: 'clapperboard', color: '#FFB74D', type: 'expense' },
  { id: 'cat_bills', name: 'Bills & Utilities', icon: 'receipt', color: '#64B5F6', type: 'expense' },
  { id: 'cat_health', name: 'Healthcare', icon: 'heart-pulse', color: '#4DD0E1', type: 'expense' },
  { id: 'cat_education', name: 'Education', icon: 'graduation-cap', color: '#9575CD', type: 'expense' },
  { id: 'cat_travel', name: 'Travel', icon: 'plane', color: '#4DB6AC', type: 'expense' },
  { id: 'cat_housing', name: 'Housing', icon: 'home', color: '#A1887F', type: 'expense' },
  { id: 'cat_personal', name: 'Personal Care', icon: 'sparkles', color: '#F06292', type: 'expense' },
  { id: 'cat_subscriptions', name: 'Subscriptions', icon: 'repeat', color: '#7986CB', type: 'expense' },
  { id: 'cat_other', name: 'Other', icon: 'shapes', color: '#90A4AE', type: 'expense' },
  { id: 'cat_salary', name: 'Salary', icon: 'briefcase', color: '#55D6A7', type: 'income' },
  { id: 'cat_freelance', name: 'Freelance', icon: 'laptop', color: '#4FC3F7', type: 'income' },
  { id: 'cat_business', name: 'Business', icon: 'building', color: '#7C8CF8', type: 'income' },
  { id: 'cat_investments', name: 'Investments', icon: 'trending-up', color: '#B8F36B', type: 'income' },
  { id: 'cat_gifts', name: 'Gifts', icon: 'gift', color: '#FFCA72', type: 'income' },
  { id: 'cat_other_income', name: 'Other Income', icon: 'plus-circle', color: '#90A4AE', type: 'income' },
];

export const CATEGORY_COLORS = [
  '#FF8A65',
  '#81C784',
  '#4FC3F7',
  '#BA68C8',
  '#FFB74D',
  '#64B5F6',
  '#4DD0E1',
  '#9575CD',
  '#4DB6AC',
  '#A1887F',
  '#F06292',
  '#7986CB',
  '#B8F36B',
  '#7C8CF8',
  '#FF7A90',
];

export const CATEGORY_ICONS = [
  'utensils',
  'basket',
  'car',
  'bag',
  'clapperboard',
  'receipt',
  'heart-pulse',
  'graduation-cap',
  'plane',
  'home',
  'sparkles',
  'repeat',
  'shapes',
  'briefcase',
  'laptop',
  'building',
  'trending-up',
  'gift',
  'plus-circle',
  'dumbbell',
  'coffee',
  'paw',
  'phone',
  'wifi',
];

export const ACCOUNT_TYPES = [
  { value: 'cash', label: 'Cash', icon: 'wallet' },
  { value: 'bank', label: 'Bank', icon: 'landmark' },
  { value: 'savings', label: 'Savings', icon: 'piggy-bank' },
  { value: 'credit', label: 'Credit Card', icon: 'credit-card' },
  { value: 'custom', label: 'Custom', icon: 'circle-wallet' },
] as const;

export function fallbackCategory(type: 'expense' | 'income'): Category {
  const source = DEFAULT_CATEGORIES.find(
    (item) => item.type === type && item.id === (type === 'expense' ? 'cat_other' : 'cat_other_income'),
  )!;
  return {
    id: source.id,
    name: source.name,
    icon: source.icon,
    color: source.color,
    type: source.type,
    isDefault: true,
    createdAt: new Date().toISOString(),
  };
}
