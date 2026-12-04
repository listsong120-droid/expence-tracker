import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { TransactionForm } from '../../components/forms/TransactionForm';
import type { TransactionType } from '../../types';

export default function AddTransactionScreen() {
  const params = useLocalSearchParams<{ type?: string }>();
  const initialType: TransactionType =
    params.type === 'income' || params.type === 'transfer' ? params.type : 'expense';

  return <TransactionForm mode="create" initialType={initialType} />;
}
