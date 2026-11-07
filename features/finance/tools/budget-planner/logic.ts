/** Budget math lives in the shared ledger module so the finance dashboard uses exactly the same rules. */
export {
  BUDGET_GROUPS,
  DEFAULT_BUDGET,
  budgetChecks,
  budgetToCsvRows,
  normalizeBudget,
  rowsToBudget,
  rule503020,
  summarizeBudget,
  type BudgetItem,
  type BudgetSummary,
} from "../../_shared/finance-p0-1/ledger";
