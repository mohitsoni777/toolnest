"use client";

/**
 * Browser storage shared by the budget planner, the expense tracker and the finance dashboard,
 * so a budget or an expense entered in one place shows up in the others on the same device.
 */
import { useLocalStorageState } from "@/hooks/useLocalStorageState";
import { DEFAULT_BUDGET, type BudgetItem, type ExpenseEntry } from "./ledger";

export const STORE_KEYS = {
  currency: "finance:currency",
  budget: "finance:budget",
  expenses: "finance:expenses",
  customCategories: "finance:custom-categories",
  spendingLimit: "finance:spending-limit",
} as const;

const NO_EXPENSES: ExpenseEntry[] = [];
const NO_CATEGORIES: string[] = [];

type Store<T> = [T, (next: T | ((prev: T) => T)) => void, () => void];

export function useCurrency(): Store<string> {
  return useLocalStorageState<string>(STORE_KEYS.currency, "USD");
}

export function useBudget(): Store<BudgetItem[]> {
  return useLocalStorageState<BudgetItem[]>(STORE_KEYS.budget, DEFAULT_BUDGET);
}

export function useExpenses(): Store<ExpenseEntry[]> {
  return useLocalStorageState<ExpenseEntry[]>(STORE_KEYS.expenses, NO_EXPENSES);
}

export function useCustomCategories(): Store<string[]> {
  return useLocalStorageState<string[]>(STORE_KEYS.customCategories, NO_CATEGORIES);
}

export function useSpendingLimit(): Store<number | null> {
  return useLocalStorageState<number | null>(STORE_KEYS.spendingLimit, null);
}
