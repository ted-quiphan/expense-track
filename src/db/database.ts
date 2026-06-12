import * as SQLite from 'expo-sqlite';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string | null;
  currency: string; // e.g. USD, EUR, VND
  language: string; // e.g. en, vi
  timezone?: string | null;
  createdAt: string;
}

export interface Budget {
  id: string;
  userId: string;
  category: string;
  budgetAmount: number;
  month: number; // 1 to 12
  year: number;
}

export interface Expense {
  id: string;
  userId: string;
  productName: string;
  category: string;
  amount: number;
  quantity: number;
  totalAmount: number;
  notes?: string | null;
  date: string;
  localImagePath?: string | null;
  cloudImageUrl?: string | null;
  thumbnailUrl?: string | null;
  merchant?: string | null;
  location?: string | null;
  paymentMethod?: string | null;
  createdAt: string;
  updatedAt: string;
  isDeleted: number; // 0 for false, 1 for true
  synced: number; // 0 for false, 1 for true
  originalAmount?: number | null;
  originalCurrency?: string | null;
}

export const getDatabase = async () => {
  return await SQLite.openDatabaseAsync('expense_tracker.db');
};

export const initDatabase = async () => {
  const db = await getDatabase();
  
  // 1. Enable WAL mode and create tables if not exists
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      avatar TEXT,
      currency TEXT DEFAULT 'VND',
      language TEXT DEFAULT 'vi',
      timezone TEXT,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY NOT NULL,
      userId TEXT NOT NULL,
      category TEXT NOT NULL,
      budgetAmount REAL NOT NULL,
      month INTEGER NOT NULL,
      year INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY NOT NULL,
      userId TEXT NOT NULL,
      productName TEXT NOT NULL,
      category TEXT NOT NULL,
      amount REAL NOT NULL,
      notes TEXT,
      date TEXT NOT NULL,
      localImagePath TEXT,
      cloudImageUrl TEXT,
      synced INTEGER DEFAULT 0
    );
  `);

  // 2. Perform Migrations / Add missing columns to expenses table
  const migrations = [
    { column: 'quantity', sql: 'ALTER TABLE expenses ADD COLUMN quantity INTEGER DEFAULT 1;' },
    { column: 'totalAmount', sql: 'ALTER TABLE expenses ADD COLUMN totalAmount REAL DEFAULT 0;' },
    { column: 'thumbnailUrl', sql: 'ALTER TABLE expenses ADD COLUMN thumbnailUrl TEXT;' },
    { column: 'merchant', sql: 'ALTER TABLE expenses ADD COLUMN merchant TEXT;' },
    { column: 'location', sql: 'ALTER TABLE expenses ADD COLUMN location TEXT;' },
    { column: 'paymentMethod', sql: 'ALTER TABLE expenses ADD COLUMN paymentMethod TEXT;' },
    { column: 'createdAt', sql: 'ALTER TABLE expenses ADD COLUMN createdAt TEXT;' },
    { column: 'updatedAt', sql: 'ALTER TABLE expenses ADD COLUMN updatedAt TEXT;' },
    { column: 'isDeleted', sql: 'ALTER TABLE expenses ADD COLUMN isDeleted INTEGER DEFAULT 0;' },
    { column: 'originalAmount', sql: 'ALTER TABLE expenses ADD COLUMN originalAmount REAL;' },
    { column: 'originalCurrency', sql: 'ALTER TABLE expenses ADD COLUMN originalCurrency TEXT;' },
  ];

  for (const migration of migrations) {
    try {
      await db.execAsync(migration.sql);
      console.log(`Migration applied: added ${migration.column} column`);
    } catch (e) {
      // Column likely already exists, which is normal on subsequent runs
    }
  }

  // Populate totalAmount if it was just added and is 0
  try {
    await db.execAsync('UPDATE expenses SET totalAmount = amount WHERE totalAmount = 0 OR totalAmount IS NULL;');
    await db.execAsync("UPDATE expenses SET quantity = 1 WHERE quantity IS NULL;");
    await db.execAsync("UPDATE expenses SET isDeleted = 0 WHERE isDeleted IS NULL;");
    await db.execAsync("UPDATE expenses SET createdAt = date WHERE createdAt IS NULL;");
    await db.execAsync("UPDATE expenses SET updatedAt = date WHERE updatedAt IS NULL;");
    await db.execAsync("UPDATE expenses SET originalAmount = amount WHERE originalAmount IS NULL;");
    await db.execAsync("UPDATE expenses SET originalCurrency = 'USD' WHERE originalCurrency IS NULL;");
  } catch (e) {
    console.error('Failed to run default values migration:', e);
  }
};

// ================= USER HELPERS =================

export const getUser = async (id: string): Promise<User | null> => {
  const db = await getDatabase();
  return await db.getFirstAsync<User>('SELECT * FROM users WHERE id = ?;', [id]);
};

export const insertUser = async (user: User): Promise<void> => {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO users (id, name, email, avatar, currency, language, timezone, createdAt) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET 
      name = excluded.name,
      avatar = excluded.avatar,
      currency = excluded.currency,
      language = excluded.language,
      timezone = excluded.timezone;`,
    [
      user.id,
      user.name,
      user.email,
      user.avatar || null,
      user.currency,
      user.language,
      user.timezone || null,
      user.createdAt,
    ]
  );
};

// ================= BUDGET HELPERS =================

export const getBudgets = async (userId: string, month: number, year: number): Promise<Budget[]> => {
  const db = await getDatabase();
  return await db.getAllAsync<Budget>(
    'SELECT * FROM budgets WHERE userId = ? AND month = ? AND year = ?;',
    [userId, month, year]
  );
};

export const insertBudget = async (budget: Budget): Promise<void> => {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO budgets (id, userId, category, budgetAmount, month, year) 
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET budgetAmount = excluded.budgetAmount;`,
    [budget.id, budget.userId, budget.category, budget.budgetAmount, budget.month, budget.year]
  );
};

export const deleteBudget = async (id: string): Promise<void> => {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM budgets WHERE id = ?;', [id]);
};

// ================= EXPENSE HELPERS =================

export const getAllExpenses = async (): Promise<Expense[]> => {
  const db = await getDatabase();
  // We only fetch active, non-deleted expenses for the local UI
  return await db.getAllAsync<Expense>('SELECT * FROM expenses WHERE isDeleted = 0 ORDER BY date DESC;');
};

export const getExpenseById = async (id: string): Promise<Expense | null> => {
  const db = await getDatabase();
  return await db.getFirstAsync<Expense>('SELECT * FROM expenses WHERE id = ?;', [id]);
};

export const insertExpense = async (expense: Expense): Promise<void> => {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO expenses (
      id, userId, productName, category, amount, quantity, totalAmount, notes, date, 
      localImagePath, cloudImageUrl, thumbnailUrl, merchant, location, paymentMethod, 
      createdAt, updatedAt, isDeleted, synced, originalAmount, originalCurrency
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      expense.id,
      expense.userId,
      expense.productName,
      expense.category,
      expense.amount,
      expense.quantity,
      expense.totalAmount,
      expense.notes || null,
      expense.date,
      expense.localImagePath || null,
      expense.cloudImageUrl || null,
      expense.thumbnailUrl || null,
      expense.merchant || null,
      expense.location || null,
      expense.paymentMethod || null,
      expense.createdAt,
      expense.updatedAt,
      expense.isDeleted,
      expense.synced,
      expense.originalAmount !== undefined && expense.originalAmount !== null ? expense.originalAmount : expense.amount,
      expense.originalCurrency || 'USD',
    ]
  );
};

export const updateExpense = async (expense: Expense): Promise<void> => {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE expenses SET 
      productName = ?, category = ?, amount = ?, quantity = ?, totalAmount = ?, notes = ?, date = ?, 
      localImagePath = ?, cloudImageUrl = ?, thumbnailUrl = ?, merchant = ?, location = ?, paymentMethod = ?, 
      createdAt = ?, updatedAt = ?, isDeleted = ?, synced = ?, originalAmount = ?, originalCurrency = ?
     WHERE id = ?`,
    [
      expense.productName,
      expense.category,
      expense.amount,
      expense.quantity,
      expense.totalAmount,
      expense.notes || null,
      expense.date,
      expense.localImagePath || null,
      expense.cloudImageUrl || null,
      expense.thumbnailUrl || null,
      expense.merchant || null,
      expense.location || null,
      expense.paymentMethod || null,
      expense.createdAt,
      expense.updatedAt,
      expense.isDeleted,
      expense.synced,
      expense.originalAmount !== undefined && expense.originalAmount !== null ? expense.originalAmount : expense.amount,
      expense.originalCurrency || 'USD',
      expense.id,
    ]
  );
};

// Soft delete expense locally (mark isDeleted = 1 and synced = 0 for the cloud sync)
export const deleteExpense = async (id: string): Promise<void> => {
  const db = await getDatabase();
  await db.runAsync('UPDATE expenses SET isDeleted = 1, synced = 0, updatedAt = ? WHERE id = ?;', [
    new Date().toISOString(),
    id
  ]);
};

// Hard delete an expense (used after cloud sync confirms deletion, or if it was never synced)
export const hardDeleteExpense = async (id: string): Promise<void> => {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM expenses WHERE id = ?;', [id]);
};

export const getUnsyncedExpenses = async (): Promise<Expense[]> => {
  const db = await getDatabase();
  return await db.getAllAsync<Expense>('SELECT * FROM expenses WHERE synced = 0;');
};

export const markExpenseAsSynced = async (id: string, cloudImageUrl?: string, thumbnailUrl?: string): Promise<void> => {
  const db = await getDatabase();
  if (cloudImageUrl || thumbnailUrl) {
    await db.runAsync(
      `UPDATE expenses SET 
        synced = 1, 
        cloudImageUrl = COALESCE(?, cloudImageUrl),
        thumbnailUrl = COALESCE(?, thumbnailUrl)
       WHERE id = ?`,
      [cloudImageUrl || null, thumbnailUrl || null, id]
    );
  } else {
    await db.runAsync('UPDATE expenses SET synced = 1 WHERE id = ?;', [id]);
  }
};
