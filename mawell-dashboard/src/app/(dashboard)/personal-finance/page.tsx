'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import PageHeader from '@/components/PageHeader';
import FinanceFilterBar from '@/components/FinanceFilterBar';
import CategoryPieChart from '@/components/CategoryPieChart';
import FinanceSlipThumb from '@/components/FinanceSlipThumb';
import { User, Plus, Pencil, Trash2, TrendingUp, TrendingDown } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, parseISO } from 'date-fns';
import { transactionsToCategoryPie } from '@/lib/finance-charts';
import {
  defaultDateFilter,
  filterTransactionsByDate,
  yearsFromTransactions,
  type DateFilterState,
} from '@/lib/transaction-date-filter';

const categories = ['รายได้', 'ค่าใช้จ่าย', 'ลงทุน', 'อื่นๆ'];
interface Transaction {
  id: number;
  date: string;
  description: string;
  category: string;
  amount: number;
  type: 'income' | 'expense';
  slipPath?: string | null;
}

async function fetchPersonalTransactions(): Promise<Transaction[]> {
  const res = await fetch('/api/personal-finance');
  return res.json() as Promise<Transaction[]>;
}

export default function PersonalFinancePage() {
  const slipInputRef = useRef<HTMLInputElement>(null);
  const [slipFile, setSlipFile] = useState<File | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    description: '',
    category: 'รายได้',
    amount: '',
    type: 'income' as 'income' | 'expense',
  });
  const [loading, setLoading] = useState(true);
  const [dateFilter, setDateFilter] = useState<DateFilterState>(defaultDateFilter);

  const filteredTransactions = useMemo(
    () => filterTransactionsByDate(transactions, dateFilter),
    [transactions, dateFilter]
  );

  const yearOptions = useMemo(() => yearsFromTransactions(transactions), [transactions]);

  useEffect(() => {
    let cancelled = false;
    fetchPersonalTransactions()
      .then((data) => {
        if (!cancelled) setTransactions(data);
      })
      .catch((error) => console.error('Failed to load transactions:', error))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function refreshList() {
    try {
      const data = await fetchPersonalTransactions();
      setTransactions(data);
    } catch (error) {
      console.error('Failed to load transactions:', error);
    }
  }

  function resetFormFields() {
    setFormData({
      date: format(new Date(), 'yyyy-MM-dd'),
      description: '',
      category: 'รายได้',
      amount: '',
      type: 'income',
    });
    setSlipFile(null);
    if (slipInputRef.current) slipInputRef.current.value = '';
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    resetFormFields();
  }

  function openAddForm() {
    setEditingId(null);
    resetFormFields();
    setShowForm(true);
  }

  function startEdit(t: Transaction) {
    setEditingId(t.id);
    setFormData({
      date: t.date.slice(0, 10),
      description: t.description,
      category: t.category,
      amount: String(t.amount),
      type: t.type,
    });
    setSlipFile(null);
    if (slipInputRef.current) slipInputRef.current.value = '';
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('date', formData.date);
      fd.append('description', formData.description);
      fd.append('category', formData.category);
      fd.append('amount', formData.amount);
      fd.append('type', formData.type);
      if (slipFile) fd.append('slip', slipFile);
      if (editingId != null) {
        fd.append('id', String(editingId));
        await fetch('/api/personal-finance', { method: 'PATCH', body: fd });
      } else {
        await fetch('/api/personal-finance', { method: 'POST', body: fd });
      }
      closeForm();
      await refreshList();
    } catch (error) {
      console.error('Failed to save transaction:', error);
    }
  }

  async function handleDelete(id: number) {
    try {
      await fetch(`/api/personal-finance?id=${id}`, { method: 'DELETE' });
      await refreshList();
    } catch (error) {
      console.error('Failed to delete transaction:', error);
    }
  }

  const totalIncome = filteredTransactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = filteredTransactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = totalIncome - totalExpense;

  const monthlyData = filteredTransactions.reduce((acc: Record<string, { income: number; expense: number }>, t) => {
    const month = format(parseISO(t.date), 'MMM yyyy');
    if (!acc[month]) acc[month] = { income: 0, expense: 0 };
    if (t.type === 'income') acc[month].income += t.amount;
    else acc[month].expense += t.amount;
    return acc;
  }, {});

  const chartData = Object.entries(monthlyData).map(([month, data]) => ({
    month,
    income: data.income,
    expense: data.expense,
  }));

  const categoryData = transactionsToCategoryPie(filteredTransactions);

  return (
    <div>
      <PageHeader
        title="การเงินส่วนตัว"
        description="บันทึกรายรับ–รายจ่ายส่วนบุคคล แยกจากบริษัทชัดเจน"
        action={
          <button
            type="button"
            onClick={() => (showForm ? closeForm() : openAddForm())}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--color-primary-hover)]"
          >
            <Plus className="h-4 w-4" />
            {showForm ? 'ปิดฟอร์ม' : 'เพิ่มรายการ'}
          </button>
        }
      />

      <FinanceFilterBar filter={dateFilter} onChange={setDateFilter} yearOptions={yearOptions} />

      <div className="mb-6 grid grid-cols-1 gap-5 md:grid-cols-3">
        <div className="dash-card p-5 md:p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-2xl bg-gradient-to-br from-teal-400/18 to-sky-400/12 p-2.5 ring-1 ring-teal-400/25 shadow-sm shadow-sky-500/10">
              <TrendingUp className="h-5 w-5 text-teal-700" />
            </div>
            <span className="text-sm text-slate-600/90">รายรับ</span>
          </div>
          <p className="text-2xl font-bold text-teal-700">
            ฿{totalIncome.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="dash-card p-5 md:p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-2xl bg-gradient-to-br from-rose-400/20 to-red-400/12 p-2.5 ring-1 ring-rose-300/35 shadow-sm shadow-rose-500/10">
              <TrendingDown className="h-5 w-5 text-rose-700" />
            </div>
            <span className="text-sm text-slate-600/90">รายจ่าย</span>
          </div>
          <p className="text-2xl font-bold text-rose-700">
            ฿{totalExpense.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="dash-card p-5 md:p-6">
          <div className="mb-2 flex items-center gap-3">
            <div className="rounded-2xl bg-gradient-to-br from-[var(--color-primary-soft)] to-indigo-200/35 p-2.5 ring-1 ring-[var(--color-primary)]/25 shadow-sm shadow-indigo-500/10">
              <User className="h-5 w-5 text-[var(--color-primary)]" />
            </div>
            <span className="text-sm text-slate-600/90">คงเหลือ</span>
          </div>
          <p
            className={`text-2xl font-bold ${balance >= 0 ? 'text-[var(--color-primary)]' : 'text-rose-700'}`}
          >
            ฿{balance.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="mb-6 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="dash-card p-5 md:p-6">
          <h3 className="mb-4 font-semibold text-indigo-950/90">รายรับ-รายจ่าย รายเดือน</h3>
          <div className="chart-well recharts-font-scope min-h-chart min-w-0 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 12, right: 8, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#c7d2fe" vertical={false} opacity={0.65} />
                <XAxis
                  dataKey="month"
                  tick={{ fontSize: 11, fill: '#6366a8' }}
                  axisLine={{ stroke: '#c7d2fe' }}
                />
                <YAxis tick={{ fontSize: 11, fill: '#6366a8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value) => `฿${Number(value).toLocaleString()}`}
                  contentStyle={{
                    fontFamily: 'var(--font-noto-thai), "Noto Sans Thai", ui-sans-serif, system-ui, sans-serif',
                    borderRadius: 14,
                    border: '1px solid rgb(199 210 254 / 0.65)',
                    boxShadow: '0 12px 28px -8px rgb(0 0 191 / 0.1), 0 4px 12px -4px rgb(244 63 94 / 0.06)',
                  }}
                />
                <Bar dataKey="income" fill="#0d9488" name="รายรับ" radius={[10, 10, 4, 4]} maxBarSize={44} />
                <Bar dataKey="expense" fill="#e11d48" name="รายจ่าย" radius={[10, 10, 4, 4]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="dash-card p-5 md:p-6">
          <h3 className="mb-4 font-semibold text-indigo-950/90">แยกตามหมวดหมู่</h3>
          <CategoryPieChart data={categoryData} />
        </div>
      </div>

      {/* Add Form */}
      {showForm && (
        <div className="mb-6 dash-card p-5 md:p-6">
          <h3 className="mb-4 font-semibold text-indigo-950/90">
            {editingId != null ? 'แก้ไขรายการ' : 'เพิ่มรายการใหม่'}
          </h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="dash-field w-full text-sm"
              required
            />
            <input
              type="text"
              placeholder="รายละเอียด"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="dash-field w-full text-sm"
              required
            />
            <select
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              className="dash-field w-full text-sm"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <input
              type="number"
              placeholder="จำนวนเงิน"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="dash-field w-full text-sm"
              required
              min="0"
              step="0.01"
            />
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value as 'income' | 'expense' })}
              className="dash-field w-full text-sm"
            >
              <option value="income">รายรับ</option>
              <option value="expense">รายจ่าย</option>
            </select>
            <div className="md:col-span-5">
              <label className="text-sm font-medium text-slate-600">
                {editingId != null ? 'เปลี่ยนสลิป (เลือกไฟล์ใหม่เท่านั้น — ไม่เลือก = คงของเดิม)' : 'แนบสลิป (ถ้ามี)'}
              </label>
              <input
                ref={slipInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => setSlipFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-sm text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-100/70 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-900/80"
              />
            </div>
            <div className="md:col-span-5 flex gap-2">
              <button
                type="submit"
                className="rounded-xl px-4 py-2 text-sm font-medium text-white shadow-md shadow-indigo-900/25 transition hover:opacity-95"
                style={{ backgroundColor: '#0000BF' }}
              >
                บันทึก
              </button>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-xl border border-indigo-200/45 bg-indigo-100/35 px-4 py-2 text-sm font-medium text-indigo-900/75 transition hover:bg-indigo-100/55"
              >
                ยกเลิก
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Transaction List */}
      <div className="dash-card p-5 md:p-6">
        <h3 className="mb-4 font-semibold text-indigo-950/90">รายการทั้งหมด</h3>
        {loading ? (
          <div className="py-8 text-center text-slate-500">Loading...</div>
        ) : filteredTransactions.length === 0 ? (
          <div className="py-8 text-center text-slate-500">
            {transactions.length === 0 ? 'ยังไม่มีรายการ' : 'ไม่มีรายการในช่วงที่เลือก'}
          </div>
        ) : (
          <div className="dash-list-well max-h-[min(28rem,60vh)] overflow-y-auto overflow-x-hidden p-3 overscroll-contain backdrop-blur-sm">
            <div className="space-y-3">
            {filteredTransactions.map((t) => (
              <div key={t.id} className="dash-row flex items-center justify-between p-3">
                <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                  {t.slipPath ? <FinanceSlipThumb scope="personal" rel={t.slipPath} /> : null}
                  <span className="shrink-0 text-sm text-slate-500">{format(parseISO(t.date), 'dd MMM yyyy')}</span>
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800">{t.description}</p>
                    <span className="text-xs text-slate-500">{t.category}</span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2 sm:gap-4">
                  <span className={`font-semibold ${t.type === 'income' ? 'text-teal-700' : 'text-rose-700'}`}>
                    {t.type === 'income' ? '+' : '-'}฿{t.amount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(t)}
                    className="p-1 text-slate-400 hover:text-[var(--color-primary)] transition-colors"
                    title="แก้ไข"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(t.id)}
                    className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                    title="ลบ"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
