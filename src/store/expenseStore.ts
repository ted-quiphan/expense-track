import { create } from 'zustand';
import { 
  Expense, 
  Budget, 
  getAllExpenses, 
  insertExpense, 
  deleteExpense as dbDeleteExpense, 
  updateExpense as dbUpdateExpense,
  getBudgets as dbGetBudgets,
  insertBudget as dbInsertBudget,
  deleteBudget as dbDeleteBudget
} from '../db/database';

interface FilterState {
  searchQuery: string;
  category: string; // 'All' or specific category
  paymentMethod: string; // 'All' or specific
  dateStart: string | null;
  dateEnd: string | null;
  amountMin: number | null;
  amountMax: number | null;
  sortBy: 'newest' | 'oldest' | 'highest' | 'lowest';
}

interface ExpenseState {
  expenses: Expense[];
  budgets: Budget[];
  isLoading: boolean;
  error: string | null;
  filters: FilterState;
  
  loadExpenses: () => Promise<void>;
  addExpense: (expense: Expense) => Promise<void>;
  removeExpense: (id: string) => Promise<void>;
  updateExpense: (expense: Expense) => Promise<void>;
  
  loadBudgets: (userId: string, month: number, year: number) => Promise<void>;
  saveBudget: (budget: Budget) => Promise<void>;
  removeBudget: (id: string) => Promise<void>;
  
  setFilters: (filters: Partial<FilterState>) => void;
  resetFilters: () => void;
  getFilteredExpenses: () => Expense[];
}

const initialFilters: FilterState = {
  searchQuery: '',
  category: 'All',
  paymentMethod: 'All',
  dateStart: null,
  dateEnd: null,
  amountMin: null,
  amountMax: null,
  sortBy: 'newest',
};

export const useExpenseStore = create<ExpenseState>((set, get) => ({
  expenses: [],
  budgets: [],
  isLoading: false,
  error: null,
  filters: initialFilters,

  loadExpenses: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await getAllExpenses();
      set({ expenses: data, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  addExpense: async (expense: Expense) => {
    try {
      await insertExpense(expense);
      // Re-load to ensure ordering and database consistency
      const data = await getAllExpenses();
      set({ expenses: data });
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  removeExpense: async (id: string) => {
    try {
      await dbDeleteExpense(id);
      // Re-load to filter out the soft-deleted item
      const data = await getAllExpenses();
      set({ expenses: data });
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  updateExpense: async (expense: Expense) => {
    try {
      await dbUpdateExpense(expense);
      const data = await getAllExpenses();
      set({ expenses: data });
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  loadBudgets: async (userId: string, month: number, year: number) => {
    set({ isLoading: true, error: null });
    try {
      const data = await dbGetBudgets(userId, month, year);
      set({ budgets: data, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  saveBudget: async (budget: Budget) => {
    try {
      await dbInsertBudget(budget);
      // Reload budgets
      const data = await dbGetBudgets(budget.userId, budget.month, budget.year);
      set({ budgets: data });
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  removeBudget: async (id: string) => {
    try {
      const budgetToDelete = get().budgets.find(b => b.id === id);
      await dbDeleteBudget(id);
      if (budgetToDelete) {
        const data = await dbGetBudgets(budgetToDelete.userId, budgetToDelete.month, budgetToDelete.year);
        set({ budgets: data });
      }
    } catch (error: any) {
      set({ error: error.message });
    }
  },

  setFilters: (newFilters) => {
    set((state) => ({
      filters: { ...state.filters, ...newFilters },
    }));
  },

  resetFilters: () => {
    set({ filters: initialFilters });
  },

  getFilteredExpenses: () => {
    const { expenses, filters } = get();
    
    let filtered = [...expenses];

    // 1. Text Search (Name, Merchant, Notes)
    if (filters.searchQuery.trim() !== '') {
      const query = filters.searchQuery.toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.productName.toLowerCase().includes(query) ||
          (e.merchant && e.merchant.toLowerCase().includes(query)) ||
          (e.notes && e.notes.toLowerCase().includes(query))
      );
    }

    // 2. Category Filter
    if (filters.category !== 'All') {
      filtered = filtered.filter((e) => e.category === filters.category);
    }

    // 3. Payment Method Filter
    if (filters.paymentMethod !== 'All') {
      filtered = filtered.filter((e) => e.paymentMethod === filters.paymentMethod);
    }

    // 4. Date Range Filter
    if (filters.dateStart) {
      const start = new Date(filters.dateStart);
      filtered = filtered.filter((e) => new Date(e.date) >= start);
    }
    if (filters.dateEnd) {
      const end = new Date(filters.dateEnd);
      // End of day adjustment
      end.setHours(23, 59, 59, 999);
      filtered = filtered.filter((e) => new Date(e.date) <= end);
    }

    // 5. Amount Range Filter
    if (filters.amountMin !== null) {
      filtered = filtered.filter((e) => e.totalAmount >= (filters.amountMin as number));
    }
    if (filters.amountMax !== null) {
      filtered = filtered.filter((e) => e.totalAmount <= (filters.amountMax as number));
    }

    // 6. Sorting
    filtered.sort((a, b) => {
      if (filters.sortBy === 'newest') {
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      }
      if (filters.sortBy === 'oldest') {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
      }
      if (filters.sortBy === 'highest') {
        return b.totalAmount - a.totalAmount;
      }
      if (filters.sortBy === 'lowest') {
        return a.totalAmount - b.totalAmount;
      }
      return 0;
    });

    return filtered;
  },
}));
