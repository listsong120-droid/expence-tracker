import { useCallback, useEffect, useMemo, useState } from 'react';
import { getDashboard, getInsights, getStatistics } from '../database/repositories/analytics';
import { listTransactions } from '../database/repositories/transactions';
import { useAppStore } from '../store/useAppStore';
import type { DashboardData, Insight, StatisticsData, Transaction, TransactionFilters, TrendRange } from '../types';

interface QueryState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong loading your data.';
}

export function useDashboard(range: TrendRange) {
  const currency = useAppStore((state) => state.preferences.currency);
  const revision = useAppStore((state) => state.revision);
  const [state, setState] = useState<QueryState<DashboardData>>({ data: null, loading: true, error: null });

  const load = useCallback(async () => {
    try {
      const data = await getDashboard(range, currency);
      setState({ data, loading: false, error: null });
    } catch (error) {
      setState((current) => ({ ...current, loading: false, error: message(error) }));
    }
  }, [currency, range]);

  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true }));
    load().finally(() => {
      if (!active) return;
    });
    return () => {
      active = false;
    };
  }, [load, revision]);

  return { ...state, refresh: load };
}

export function useTransactionList(filters: TransactionFilters) {
  const revision = useAppStore((state) => state.revision);
  const [state, setState] = useState<QueryState<Transaction[]>>({ data: null, loading: true, error: null });
  const filtersKey = useMemo(() => JSON.stringify(filters), [filters]);

  const load = useCallback(async () => {
    try {
      const data = await listTransactions(filters);
      setState({ data, loading: false, error: null });
    } catch (error) {
      setState((current) => ({ ...current, loading: false, error: message(error) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtersKey]);

  useEffect(() => {
    setState((current) => ({ ...current, loading: true }));
    load();
  }, [load, revision]);

  return { ...state, refresh: load };
}

export function useStatistics() {
  const currency = useAppStore((state) => state.preferences.currency);
  const revision = useAppStore((state) => state.revision);
  const [state, setState] = useState<QueryState<StatisticsData>>({ data: null, loading: true, error: null });

  const load = useCallback(async () => {
    try {
      const data = await getStatistics(currency);
      setState({ data, loading: false, error: null });
    } catch (error) {
      setState((current) => ({ ...current, loading: false, error: message(error) }));
    }
  }, [currency]);

  useEffect(() => {
    setState((current) => ({ ...current, loading: true }));
    load();
  }, [load, revision]);

  return { ...state, refresh: load };
}

export function useInsights() {
  const currency = useAppStore((state) => state.preferences.currency);
  const revision = useAppStore((state) => state.revision);
  const [state, setState] = useState<QueryState<Insight[]>>({ data: null, loading: true, error: null });

  const load = useCallback(async () => {
    try {
      const data = await getInsights(currency);
      setState({ data, loading: false, error: null });
    } catch (error) {
      setState((current) => ({ ...current, loading: false, error: message(error) }));
    }
  }, [currency]);

  useEffect(() => {
    setState((current) => ({ ...current, loading: true }));
    load();
  }, [load, revision]);

  return { ...state, refresh: load };
}
