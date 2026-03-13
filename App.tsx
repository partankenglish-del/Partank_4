/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  ReceiptText, 
  Wallet, 
  Settings, 
  Plus, 
  Trash2, 
  TrendingDown, 
  TrendingUp,
  PieChart as PieChartIcon,
  ChevronRight,
  ChevronLeft,
  X,
  Languages,
  DollarSign,
  Sparkles,
  ArrowUpCircle,
  MessageSquare,
  Send
} from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend 
} from 'recharts';
import { format, subMonths, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';
import { LanguageProvider, useLanguage } from './LanguageContext';
import { cn, formatCurrency } from './utils';
import { Expense, Category, Budget, Income } from './types';

const CATEGORIES: Category[] = ['food', 'transport', 'rent', 'shopping', 'entertainment', 'others'];

const CATEGORY_COLORS: Record<Category, string> = {
  food: '#F59E0B',
  transport: '#3B82F6',
  rent: '#10B981',
  shopping: '#8B5CF6',
  entertainment: '#EF4444',
  others: '#6B7280',
};

function AppContent() {
  const { t, language, setLanguage, isRTL } = useLanguage();
  const [activeTab, setActiveTab] = useState<'dashboard' | 'expenses' | 'budgets' | 'settings' | 'aiChat'>('dashboard');
  const [expenses, setExpenses] = useState<Expense[]>(() => {
    const saved = localStorage.getItem('expenses');
    return saved ? JSON.parse(saved) : [];
  });
  const [incomes, setIncomes] = useState<Income[]>(() => {
    const saved = localStorage.getItem('incomes');
    return saved ? JSON.parse(saved) : [];
  });
  const [baseIncome, setBaseIncome] = useState<number>(() => {
    const saved = localStorage.getItem('baseIncome');
    return saved ? Number(saved) : 0;
  });
  const [aiAdvice, setAiAdvice] = useState<string>('');
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [showIncomeModal, setShowIncomeModal] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'model', text: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);

  useEffect(() => {
    if (baseIncome === 0) {
      setShowIncomeModal(true);
    }
  }, [baseIncome]);

  useEffect(() => {
    localStorage.setItem('baseIncome', baseIncome.toString());
  }, [baseIncome]);

  useEffect(() => {
    localStorage.setItem('incomes', JSON.stringify(incomes));
  }, [incomes]);
  const [budgets, setBudgets] = useState<Record<Category, number>>(() => {
    const saved = localStorage.getItem('budgets');
    return saved ? JSON.parse(saved) : {
      food: 2000,
      transport: 1000,
      rent: 5000,
      shopping: 1500,
      entertainment: 1000,
      others: 1000,
    };
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isIncomeModalOpen, setIsIncomeModalOpen] = useState(false);
  const [newExpense, setNewExpense] = useState<Partial<Expense>>({
    category: 'food',
    date: new Date().toISOString().split('T')[0],
  });
  const [newIncome, setNewIncome] = useState<Partial<Income>>({
    date: new Date().toISOString().split('T')[0],
  });

  useEffect(() => {
    localStorage.setItem('expenses', JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem('budgets', JSON.stringify(budgets));
  }, [budgets]);

  const totalSpending = useMemo(() => expenses.reduce((sum, e) => sum + e.amount, 0), [expenses]);
  
  const totalIncome = useMemo(() => {
    const extraIncome = incomes.reduce((sum, i) => sum + i.amount, 0);
    return baseIncome + extraIncome;
  }, [baseIncome, incomes]);

  const currentMonthSpending = useMemo(() => {
    const start = startOfMonth(new Date());
    const end = endOfMonth(new Date());
    return expenses
      .filter(e => isWithinInterval(new Date(e.date), { start, end }))
      .reduce((sum, e) => sum + e.amount, 0);
  }, [expenses]);

  const categoryData = useMemo(() => {
    return CATEGORIES.map(cat => ({
      name: t[cat],
      value: expenses.filter(e => e.category === cat).reduce((sum, e) => sum + e.amount, 0),
      color: CATEGORY_COLORS[cat]
    })).filter(d => d.value > 0);
  }, [expenses, t]);

  const budgetData = useMemo(() => {
    return CATEGORIES.map(cat => {
      const spent = expenses
        .filter(e => e.category === cat && isWithinInterval(new Date(e.date), { 
          start: startOfMonth(new Date()), 
          end: endOfMonth(new Date()) 
        }))
        .reduce((sum, e) => sum + e.amount, 0);
      return {
        category: cat,
        name: t[cat],
        budget: budgets[cat],
        spent,
        percent: Math.min((spent / budgets[cat]) * 100, 100)
      };
    });
  }, [expenses, budgets, t]);

  const handleAddExpense = () => {
    if (!newExpense.amount || !newExpense.category || !newExpense.date) return;
    
    const expense: Expense = {
      id: Math.random().toString(36).substr(2, 9),
      amount: Number(newExpense.amount),
      category: newExpense.category as Category,
      date: newExpense.date,
      description: newExpense.description || '',
    };
    
    setExpenses([expense, ...expenses]);
    setIsModalOpen(false);
    setNewExpense({ category: 'food', date: new Date().toISOString().split('T')[0] });
  };

  const handleAddIncome = () => {
    if (!newIncome.amount || !newIncome.date) return;
    
    const incomeEntry: Income = {
      id: Math.random().toString(36).substr(2, 9),
      amount: Number(newIncome.amount),
      date: newIncome.date,
      description: newIncome.description || '',
    };
    
    setIncomes([incomeEntry, ...incomes]);
    setIsIncomeModalOpen(false);
    setNewIncome({ date: new Date().toISOString().split('T')[0] });
  };

  const handleDeleteExpense = (id: string) => {
    setExpenses(expenses.filter(e => e.id !== id));
  };

  const getAiAdvice = async () => {
    setIsLoadingAi(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const prompt = `As a financial advisor, analyze this monthly data:
        Income: ${totalIncome}
        Total Spending: ${currentMonthSpending}
        Categories: ${JSON.stringify(categoryData)}
        Budgets: ${JSON.stringify(budgetData)}
        
        Provide 3 concise, actionable tips in ${language === 'ar' ? 'Arabic' : 'English'}. 
        Focus on saving and staying within budget. Use a friendly tone.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });
      setAiAdvice(response.text || '');
    } catch (error) {
      console.error('AI Advice Error:', error);
      setAiAdvice(language === 'ar' ? 'عذراً، حدث خطأ أثناء جلب النصيحة.' : 'Sorry, an error occurred while fetching advice.');
    } finally {
      setIsLoadingAi(false);
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || isSendingChat) return;

    const userMessage = chatInput.trim();
    setChatMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setChatInput('');
    setIsSendingChat(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
      const chat = ai.chats.create({
        model: "gemini-3-flash-preview",
        config: {
          systemInstruction: `You are a helpful financial assistant for the ExpensePro app. 
          The user's current financial status:
          - Total Income: ${totalIncome}
          - Monthly Spending: ${currentMonthSpending}
          - Remaining Balance: ${totalIncome - currentMonthSpending}
          - Expenses: ${JSON.stringify(expenses.slice(0, 10))}
          
          Provide helpful, concise financial advice. Answer in ${language === 'ar' ? 'Arabic' : 'English'}.`,
        },
      });

      const response = await chat.sendMessage({ message: userMessage });
      setChatMessages(prev => [...prev, { role: 'model', text: response.text || '' }]);
    } catch (error) {
      console.error('Chat Error:', error);
      setChatMessages(prev => [...prev, { role: 'model', text: language === 'ar' ? 'عذراً، حدث خطأ.' : 'Sorry, an error occurred.' }]);
    } finally {
      setIsSendingChat(false);
    }
  };

  const NavItem = ({ id, icon: Icon, label }: { id: typeof activeTab, icon: any, label: string }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
        activeTab === id 
          ? "bg-black text-white shadow-lg" 
          : "text-gray-500 hover:bg-gray-100"
      )}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col font-sans pb-24">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-lg border-b border-gray-100 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center text-white">
            <Wallet size={18} />
          </div>
          <h1 className="text-lg font-bold tracking-tight">Partank</h1>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setLanguage(language === 'ar' ? 'en' : 'ar')}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex items-center gap-1"
          >
            <Languages size={18} />
            <span className="text-xs font-bold uppercase">{language === 'ar' ? 'EN' : 'AR'}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 overflow-y-auto">
        <div className="mb-6">
          <h2 className="text-xl font-bold text-gray-900">{t[activeTab]}</h2>
          <p className="text-gray-500 text-xs">{format(new Date(), 'EEEE, d MMMM yyyy')}</p>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Quick Actions */}
              <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                <button 
                  onClick={() => setIsIncomeModalOpen(true)}
                  className="flex-shrink-0 flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-3 rounded-2xl font-bold text-sm border border-blue-100 active:scale-95 transition-transform"
                >
                  <Plus size={18} />
                  {t.addIncome}
                </button>
                <button 
                  onClick={() => setActiveTab('aiChat')}
                  className="flex-shrink-0 flex items-center gap-2 bg-purple-50 text-purple-700 px-4 py-3 rounded-2xl font-bold text-sm border border-purple-100 active:scale-95 transition-transform"
                >
                  <Sparkles size={18} />
                  {t.aiChat}
                </button>
              </div>

              {/* Stats Grid - 2x2 for Mobile */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                  <p className="text-gray-500 text-[10px] uppercase font-bold tracking-wider mb-1">{t.monthlyIncome}</p>
                  <h3 className="text-lg font-bold truncate">{formatCurrency(totalIncome)}</h3>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                  <p className="text-gray-500 text-[10px] uppercase font-bold tracking-wider mb-1">{t.monthlySpending}</p>
                  <h3 className="text-lg font-bold text-red-600 truncate">{formatCurrency(currentMonthSpending)}</h3>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                  <p className="text-gray-500 text-[10px] uppercase font-bold tracking-wider mb-1">{t.totalBalance}</p>
                  <h3 className="text-lg font-bold text-emerald-600 truncate">{formatCurrency(totalIncome - currentMonthSpending)}</h3>
                </div>
                <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
                  <p className="text-gray-500 text-[10px] uppercase font-bold tracking-wider mb-1">{t.remainingBudget}</p>
                  <h3 className="text-lg font-bold truncate">
                    {formatCurrency(Math.max(0, totalIncome - currentMonthSpending))}
                  </h3>
                </div>
              </div>

              {/* AI Advice Card - Simplified */}
              <div className="bg-black text-white p-5 rounded-3xl shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <Sparkles size={80} />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-lg font-bold flex items-center gap-2">
                      <Sparkles className="text-yellow-400" size={20} />
                      {t.aiAdvice}
                    </h3>
                    <button 
                      onClick={getAiAdvice}
                      disabled={isLoadingAi}
                      className="text-xs font-bold bg-white/20 px-3 py-1.5 rounded-lg backdrop-blur-sm"
                    >
                      {isLoadingAi ? '...' : t.getAiAdvice}
                    </button>
                  </div>
                  {aiAdvice ? (
                    <p className="text-xs text-gray-300 leading-relaxed line-clamp-3">{aiAdvice}</p>
                  ) : (
                    <p className="text-xs text-gray-400 italic">{language === 'ar' ? 'اضغط للحصول على نصيحة مالية ذكية' : 'Tap to get smart financial advice'}</p>
                  )}
                </div>
              </div>

              {/* Charts Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                  <h3 className="font-bold mb-6 flex items-center gap-2">
                    <PieChartIcon size={18} />
                    {t.spendingByCategory}
                  </h3>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {categoryData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                          formatter={(value: number) => formatCurrency(value)}
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                        />
                        <Legend verticalAlign="bottom" height={36}/>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                  <h3 className="font-bold mb-6 flex items-center gap-2">
                    <TrendingUp size={18} />
                    {t.budget} vs {t.spent}
                  </h3>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={budgetData}>
                        <XAxis dataKey="name" axisLine={false} tickLine={false} />
                        <YAxis hide />
                        <Tooltip 
                          formatter={(value: number) => formatCurrency(value)}
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                        />
                        <Bar dataKey="spent" fill="#000" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="budget" fill="#E5E7EB" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Budget Progress Overview */}
              <div className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-bold text-sm">{t.budgets}</h3>
                  <button onClick={() => setActiveTab('budgets')} className="text-[10px] text-blue-600 font-bold uppercase">
                    {language === 'ar' ? 'تعديل' : 'Edit'}
                  </button>
                </div>
                <div className="space-y-3">
                  {budgetData.slice(0, 3).map((item) => (
                    <div key={item.category} className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-gray-500 font-medium">{item.name}</span>
                        <span className={cn(
                          "font-bold",
                          item.percent > 90 ? "text-red-600" : "text-emerald-600"
                        )}>
                          {item.percent.toFixed(0)}%
                        </span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div 
                          className={cn(
                            "h-full rounded-full transition-all duration-500",
                            item.percent > 90 ? "bg-red-500" : "bg-emerald-500"
                          )}
                          style={{ width: `${item.percent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Transactions */}
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-bold">{t.recentTransactions}</h3>
                  <button onClick={() => setActiveTab('expenses')} className="text-sm text-blue-600 font-medium hover:underline">
                    {language === 'ar' ? 'عرض الكل' : 'View All'}
                  </button>
                </div>
              <div className="space-y-3">
                {expenses.slice(0, 5).map((expense) => (
                  <div key={expense.id} className="flex items-center justify-between p-2 hover:bg-gray-50 rounded-xl transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full flex items-center justify-center text-white" style={{ backgroundColor: CATEGORY_COLORS[expense.category] }}>
                        <ReceiptText size={16} />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-900">{expense.description || t[expense.category]}</p>
                        <p className="text-[10px] text-gray-400">{format(new Date(expense.date), 'MMM d')}</p>
                      </div>
                    </div>
                    <p className="text-xs font-black text-red-600">-{formatCurrency(expense.amount)}</p>
                  </div>
                ))}
                  {expenses.length === 0 && (
                    <p className="text-center text-gray-500 py-8">{t.noExpenses}</p>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'expenses' && (
            <motion.div 
              key="expenses"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
            >
              <table className="w-full text-start">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-start">{t.date}</th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-start">{t.category}</th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-start">{t.description}</th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-end">{t.amount}</th>
                    <th className="px-6 py-4 text-sm font-semibold text-gray-600 text-center"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {expenses.map((expense) => (
                    <tr key={expense.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-sm text-gray-600">{format(new Date(expense.date), 'yyyy-MM-dd')}</td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 rounded-full text-xs font-medium text-white" style={{ backgroundColor: CATEGORY_COLORS[expense.category] }}>
                          {t[expense.category]}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900 font-medium">{expense.description || '-'}</td>
                      <td className="px-6 py-4 text-sm font-bold text-red-600 text-end">-{formatCurrency(expense.amount)}</td>
                      <td className="px-6 py-4 text-center">
                        <button 
                          onClick={() => handleDeleteExpense(expense.id)}
                          className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {expenses.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-gray-500">{t.noExpenses}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </motion.div>
          )}

          {activeTab === 'budgets' && (
            <motion.div 
              key="budgets"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="space-y-4"
            >
              {budgetData.map((item) => (
                <div key={item.category} className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100">
                  <div className="flex justify-between items-center mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-2xl flex items-center justify-center text-white" style={{ backgroundColor: CATEGORY_COLORS[item.category as Category] }}>
                        <Wallet size={20} />
                      </div>
                      <h4 className="font-bold text-sm">{item.name}</h4>
                    </div>
                    <div className="text-end">
                      <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{t.budget}</p>
                      <p className="font-bold text-sm">{formatCurrency(item.budget)}</p>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-[10px] font-bold">
                      <span className="text-gray-400">{t.spent}: {formatCurrency(item.spent)}</span>
                      <span className={cn(
                        item.percent > 90 ? "text-red-600" : "text-emerald-600"
                      )}>
                        {item.percent.toFixed(0)}%
                      </span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${item.percent}%` }}
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          item.percent > 90 ? "bg-red-500" : "bg-emerald-500"
                        )}
                      />
                    </div>
                    <div className="flex justify-between items-center pt-2">
                      <p className="text-[10px] text-gray-400">
                        {t.remaining}: {formatCurrency(Math.max(0, item.budget - item.spent))}
                      </p>
                      <div className="flex gap-2">
                        <input 
                          type="number"
                          value={budgets[item.category as Category]}
                          onChange={(e) => setBudgets({ ...budgets, [item.category]: Number(e.target.value) })}
                          className="w-16 bg-gray-50 border-none rounded-lg px-2 py-1 text-[10px] font-bold focus:ring-1 focus:ring-black"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </motion.div>
          )}

          {activeTab === 'aiChat' && (
            <motion.div 
              key="aiChat"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex flex-col h-[calc(100vh-180px)] bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 bg-gray-50 flex items-center gap-3">
                <div className="p-2 bg-black text-white rounded-lg">
                  <Sparkles size={20} />
                </div>
                <div>
                  <h3 className="font-bold">{t.aiAssistant}</h3>
                  <p className="text-xs text-emerald-600 font-medium">{language === 'ar' ? 'متصل الآن' : 'Online Now'}</p>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {chatMessages.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-50">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center">
                      <MessageSquare size={32} />
                    </div>
                    <p className="max-w-xs">{t.chatPlaceholder}</p>
                  </div>
                )}
                {chatMessages.map((msg, idx) => (
                  <div 
                    key={idx} 
                    className={cn(
                      "flex",
                      msg.role === 'user' ? "justify-end" : "justify-start"
                    )}
                  >
                    <div className={cn(
                      "max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed",
                      msg.role === 'user' 
                        ? "bg-black text-white rounded-tr-none" 
                        : "bg-gray-100 text-gray-900 rounded-tl-none"
                    )}>
                      {msg.text}
                    </div>
                  </div>
                ))}
                {isSendingChat && (
                  <div className="flex justify-start">
                    <div className="bg-gray-100 p-4 rounded-2xl rounded-tl-none">
                      <div className="flex gap-1">
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                        <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 border-t border-gray-100 bg-gray-50">
                <div className="relative">
                  <input 
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder={t.chatPlaceholder}
                    className="w-full bg-white border-2 border-gray-200 rounded-2xl px-6 py-4 pr-16 focus:border-black focus:ring-0 transition-all"
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={!chatInput.trim() || isSendingChat}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-3 bg-black text-white rounded-xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:hover:scale-100"
                  >
                    <Send size={20} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div 
              key="settings"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-4"
            >
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 space-y-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-gray-50 rounded-xl text-gray-600">
                      <ArrowUpCircle size={20} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold">{t.monthlyIncome}</h4>
                      <p className="text-[10px] text-gray-400">{t.setIncome}</p>
                    </div>
                  </div>
                  <input 
                    type="number"
                    value={baseIncome}
                    onChange={(e) => setBaseIncome(Number(e.target.value))}
                    className="w-24 bg-gray-50 border-none rounded-xl px-3 py-2 font-bold text-sm text-end focus:ring-1 focus:ring-black"
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-gray-50 rounded-xl text-gray-600">
                      <Languages size={20} />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold">{t.language}</h4>
                    </div>
                  </div>
                  <div className="flex bg-gray-50 p-1 rounded-xl">
                    <button 
                      onClick={() => setLanguage('en')}
                      className={cn("px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all", language === 'en' ? "bg-white shadow-sm text-black" : "text-gray-400")}
                    >
                      EN
                    </button>
                    <button 
                      onClick={() => setLanguage('ar')}
                      className={cn("px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all", language === 'ar' ? "bg-white shadow-sm text-black" : "text-gray-400")}
                    >
                      AR
                    </button>
                  </div>
                </div>

                <div className="pt-6 border-t border-gray-50">
                  <button 
                    onClick={() => {
                      if (window.confirm(t.confirmDelete)) {
                        setExpenses([]);
                        localStorage.removeItem('expenses');
                      }
                    }}
                    className="w-full py-3 text-red-500 font-bold text-xs border border-red-50 rounded-2xl hover:bg-red-50 transition-colors"
                  >
                    {language === 'ar' ? 'مسح كافة البيانات' : 'Clear All Data'}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-xl border-t border-gray-100 px-4 py-3 flex justify-between items-center z-40 pb-safe">
        <button onClick={() => setActiveTab('dashboard')} className={cn("flex flex-col items-center gap-1 p-2 rounded-xl transition-all", activeTab === 'dashboard' ? "text-black" : "text-gray-400")}>
          <LayoutDashboard size={22} className={activeTab === 'dashboard' ? "scale-110" : ""} />
          <span className="text-[10px] font-bold">{t.dashboard}</span>
        </button>
        <button onClick={() => setActiveTab('expenses')} className={cn("flex flex-col items-center gap-1 p-2 rounded-xl transition-all", activeTab === 'expenses' ? "text-black" : "text-gray-400")}>
          <ReceiptText size={22} className={activeTab === 'expenses' ? "scale-110" : ""} />
          <span className="text-[10px] font-bold">{t.expenses}</span>
        </button>
        
        <div className="relative -mt-12">
          <button 
            onClick={() => setIsModalOpen(true)}
            className="w-14 h-14 bg-black text-white rounded-full flex items-center justify-center shadow-2xl border-4 border-[#F8F9FA] active:scale-90 transition-transform"
          >
            <Plus size={32} />
          </button>
        </div>

        <button onClick={() => setActiveTab('budgets')} className={cn("flex flex-col items-center gap-1 p-2 rounded-xl transition-all", activeTab === 'budgets' ? "text-black" : "text-gray-400")}>
          <Wallet size={22} className={activeTab === 'budgets' ? "scale-110" : ""} />
          <span className="text-[10px] font-bold">{t.budgets}</span>
        </button>
        <button onClick={() => setActiveTab('settings')} className={cn("flex flex-col items-center gap-1 p-2 rounded-xl transition-all", activeTab === 'settings' ? "text-black" : "text-gray-400")}>
          <Settings size={22} className={activeTab === 'settings' ? "scale-110" : ""} />
          <span className="text-[10px] font-bold">{t.settings}</span>
        </button>
      </nav>

      {/* Income Onboarding Modal */}
      <AnimatePresence>
        {showIncomeModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              className="relative bg-white w-full max-w-md rounded-3xl shadow-2xl p-8 text-center"
            >
              <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <ArrowUpCircle size={40} />
              </div>
              <h3 className="text-2xl font-bold mb-2">{t.setIncome}</h3>
              <p className="text-gray-500 mb-8">{t.incomePlaceholder}</p>
              
              <input 
                type="number"
                placeholder="0.00"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === 'Enter') setShowIncomeModal(false);
                }}
                onChange={(e) => setBaseIncome(Number(e.target.value))}
                className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl px-6 py-4 text-2xl font-bold text-center focus:border-black focus:ring-0 transition-all mb-6"
              />
              
              <button 
                onClick={() => setShowIncomeModal(false)}
                className="w-full py-4 bg-black text-white font-bold rounded-2xl shadow-xl active:scale-95 transition-all"
              >
                {t.save}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Income Modal */}
      <AnimatePresence>
        {isIncomeModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsIncomeModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full max-w-lg bg-white rounded-t-[32px] sm:rounded-[32px] p-8 shadow-2xl overflow-hidden"
            >
              <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6 sm:hidden" />
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-xl font-black tracking-tight">{t.addIncome}</h3>
                <button onClick={() => setIsIncomeModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">{t.amount}</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-gray-400">EGP</span>
                    <input 
                      type="number"
                      placeholder="0"
                      autoFocus
                      value={newIncome.amount || ''}
                      onChange={(e) => setNewIncome({ ...newIncome, amount: Number(e.target.value) })}
                      className="w-full bg-gray-50 border-none rounded-2xl py-4 pl-14 pr-4 text-lg font-black focus:ring-2 focus:ring-black transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">{t.date}</label>
                  <input 
                    type="date"
                    value={newIncome.date}
                    onChange={(e) => setNewIncome({ ...newIncome, date: e.target.value })}
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-4 text-sm font-bold focus:ring-2 focus:ring-black transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">{t.incomeSource}</label>
                  <input 
                    type="text"
                    placeholder={language === 'ar' ? 'مصدر الدخل (مثلاً: حوافز)' : 'Income source (e.g. Bonus)'}
                    value={newIncome.description || ''}
                    onChange={(e) => setNewIncome({ ...newIncome, description: e.target.value })}
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-4 text-sm font-bold focus:ring-2 focus:ring-black transition-all"
                  />
                </div>

                <button 
                  onClick={handleAddIncome}
                  className="w-full bg-blue-600 text-white py-5 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/10 active:scale-[0.98]"
                >
                  {t.save}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Expense Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full max-w-lg bg-white rounded-t-[32px] sm:rounded-[32px] p-8 shadow-2xl overflow-hidden"
            >
              <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-6 sm:hidden" />
              <div className="flex justify-between items-center mb-8">
                <h3 className="text-xl font-black tracking-tight">{t.addExpense}</h3>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <X size={20} />
                </button>
              </div>
              
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">{t.amount}</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-black text-gray-400">EGP</span>
                    <input 
                      type="number"
                      placeholder="0"
                      autoFocus
                      value={newExpense.amount || ''}
                      onChange={(e) => setNewExpense({ ...newExpense, amount: Number(e.target.value) })}
                      className="w-full bg-gray-50 border-none rounded-2xl py-4 pl-14 pr-4 text-lg font-black focus:ring-2 focus:ring-black transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">{t.category}</label>
                  <div className="grid grid-cols-3 gap-2">
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setNewExpense({ ...newExpense, category: cat })}
                        className={cn(
                          "py-3 rounded-xl text-[10px] font-bold transition-all border-2",
                          newExpense.category === cat 
                            ? "border-black bg-black text-white" 
                            : "border-gray-100 text-gray-500 hover:border-gray-200"
                        )}
                      >
                        {t[cat]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">{t.date}</label>
                  <input 
                    type="date"
                    value={newExpense.date}
                    onChange={(e) => setNewExpense({ ...newExpense, date: e.target.value })}
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-4 text-sm font-bold focus:ring-2 focus:ring-black transition-all"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 ml-1">{t.description}</label>
                  <input 
                    type="text"
                    placeholder={language === 'ar' ? 'أين صرفت هذا المبلغ؟' : 'Where did you spend this?'}
                    value={newExpense.description || ''}
                    onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                    className="w-full bg-gray-50 border-none rounded-2xl py-4 px-4 text-sm font-bold focus:ring-2 focus:ring-black transition-all"
                  />
                </div>

                <button 
                  onClick={handleAddExpense}
                  className="w-full bg-black text-white py-5 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-gray-900 transition-all shadow-lg shadow-black/10 active:scale-[0.98]"
                >
                  {t.save}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
