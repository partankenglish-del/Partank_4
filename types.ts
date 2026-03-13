export type Category = 'food' | 'transport' | 'rent' | 'shopping' | 'entertainment' | 'others';

export interface Expense {
  id: string;
  amount: number;
  category: Category;
  date: string;
  description: string;
}

export interface Budget {
  category: Category;
  amount: number;
}

export interface Income {
  id: string;
  amount: number;
  date: string;
  description: string;
}

export interface AppState {
  expenses: Expense[];
  incomes: Income[];
  budgets: Record<Category, number>;
  currency: string;
  baseIncome: number;
}
