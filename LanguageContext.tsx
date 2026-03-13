import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

type Language = 'en' | 'ar';

interface Translation {
  dashboard: string;
  expenses: string;
  budgets: string;
  settings: string;
  totalBalance: string;
  monthlyIncome: string;
  setIncome: string;
  incomePlaceholder: string;
  aiAdvice: string;
  getAiAdvice: string;
  loadingAi: string;
  monthlySpending: string;
  remainingBudget: string;
  addExpense: string;
  addIncome: string;
  incomeSource: string;
  aiChat: string;
  chatPlaceholder: string;
  send: string;
  aiAssistant: string;
  category: string;
  amount: string;
  date: string;
  description: string;
  save: string;
  cancel: string;
  recentTransactions: string;
  spendingByCategory: string;
  noExpenses: string;
  language: string;
  currency: string;
  food: string;
  transport: string;
  rent: string;
  shopping: string;
  entertainment: string;
  others: string;
  budget: string;
  spent: string;
  remaining: string;
  edit: string;
  delete: string;
  confirmDelete: string;
}

const translations: Record<Language, Translation> = {
  en: {
    dashboard: 'Dashboard',
    expenses: 'Expenses',
    budgets: 'Budgets',
    settings: 'Settings',
    totalBalance: 'Total Balance',
    monthlyIncome: 'Monthly Income',
    setIncome: 'Set Monthly Income',
    incomePlaceholder: 'Enter your monthly income',
    aiAdvice: 'AI Financial Advice',
    getAiAdvice: 'Generate AI Advice',
    loadingAi: 'Analyzing your spending...',
    monthlySpending: 'Monthly Spending',
    remainingBudget: 'Remaining Budget',
    addExpense: 'Add Expense',
    addIncome: 'Add Income',
    incomeSource: 'Income Source',
    aiChat: 'AI Chat',
    chatPlaceholder: 'Ask me anything about your finances...',
    send: 'Send',
    aiAssistant: 'Financial Assistant',
    category: 'Category',
    amount: 'Amount',
    date: 'Date',
    description: 'Description',
    save: 'Save',
    cancel: 'Cancel',
    recentTransactions: 'Recent Transactions',
    spendingByCategory: 'Spending by Category',
    noExpenses: 'No expenses found.',
    language: 'Language',
    currency: 'Currency',
    food: 'Food',
    transport: 'Transport',
    rent: 'Rent',
    shopping: 'Shopping',
    entertainment: 'Entertainment',
    others: 'Others',
    budget: 'Budget',
    spent: 'Spent',
    remaining: 'Remaining',
    edit: 'Edit',
    delete: 'Delete',
    confirmDelete: 'Are you sure you want to delete this?',
  },
  ar: {
    dashboard: 'لوحة التحكم',
    expenses: 'المصروفات',
    budgets: 'الميزانيات',
    settings: 'الإعدادات',
    totalBalance: 'إجمالي الرصيد',
    monthlyIncome: 'الدخل الشهري',
    setIncome: 'تحديد الدخل الشهري',
    incomePlaceholder: 'أدخل دخلك الشهري',
    aiAdvice: 'نصيحة الذكاء الاصطناعي',
    getAiAdvice: 'الحصول على نصيحة',
    loadingAi: 'جاري تحليل مصروفاتك...',
    monthlySpending: 'المصروفات الشهرية',
    remainingBudget: 'الميزانية المتبقية',
    addExpense: 'إضافة مصروف',
    addIncome: 'إضافة دخل',
    incomeSource: 'مصدر الدخل',
    aiChat: 'دردشة الذكاء الاصطناعي',
    chatPlaceholder: 'اسألني أي شيء عن أمورك المالية...',
    send: 'إرسال',
    aiAssistant: 'المساعد المالي',
    category: 'الفئة',
    amount: 'المبلغ',
    date: 'التاريخ',
    description: 'الوصف',
    save: 'حفظ',
    cancel: 'إلغاء',
    recentTransactions: 'أحدث العمليات',
    spendingByCategory: 'المصروفات حسب الفئة',
    noExpenses: 'لا توجد مصروفات.',
    language: 'اللغة',
    currency: 'العملة',
    food: 'طعام',
    transport: 'مواصلات',
    rent: 'سكن',
    shopping: 'تسوق',
    entertainment: 'ترفيه',
    others: 'أخرى',
    budget: 'الميزانية',
    spent: 'تم صرفه',
    remaining: 'المتبقي',
    edit: 'تعديل',
    delete: 'حذف',
    confirmDelete: 'هل أنت متأكد من الحذف؟',
  }
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translation;
  isRTL: boolean;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('app_lang');
    return (saved as Language) || 'ar';
  });

  useEffect(() => {
    localStorage.setItem('app_lang', language);
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  const value = {
    language,
    setLanguage,
    t: translations[language],
    isRTL: language === 'ar'
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used within LanguageProvider');
  return context;
}
