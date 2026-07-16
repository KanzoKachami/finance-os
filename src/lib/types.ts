export type DebtType = "bank" | "person" | "supplier";
export type DebtStatus = "active" | "closed" | "in_dispute";

export interface Debt {
  id: string;
  title: string;
  type: DebtType;
  principal: number;
  remaining: number;
  interestRate: number;
  openedAt: string;
  lastPaymentAt: string | null;
  nextPaymentDue: string | null;
  minPayment: number;
  status: DebtStatus;
  priority: number;
  hasCourtCase: boolean;
  hasEnforcement: boolean;
  hasAgreement: boolean;
  comment: string | null;
}

export interface Payment {
  id: string;
  debtId: string;
  amount: number;
  paidAt: string;
  note: string | null;
}

export interface CalendarEvent {
  id: string;
  type: string;
  title: string;
  date: string;
  amount: number;
  isRecurring: boolean;
}

export type AssetType = "cash" | "card" | "savings" | "receivable" | "car" | "property" | "other";
export type AssetLiquidity = "low" | "medium" | "high";

export interface Asset {
  id: string;
  type: AssetType;
  title: string;
  value: number;
  valuedAt: string;
  liquidity: AssetLiquidity;
}

export interface UserProfile {
  id: string;
  name: string;
  monthlyIncome: number;
  safetyCushionTarget: number;
}

export type GoalHorizon = "now" | "year" | "mid" | "long";

export interface Goal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string | null;
  horizon: GoalHorizon;
}

export type BudgetCategoryGroup = "mandatory" | "planned" | "variable" | "reserve";

export interface BudgetCategory {
  id: string;
  name: string;
  group: BudgetCategoryGroup;
}

export interface BudgetEntry {
  id: string;
  categoryId: string;
  month: number;
  year: number;
  planned: number;
  actual: number;
}
