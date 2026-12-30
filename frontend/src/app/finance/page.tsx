'use client';

import React, { useEffect, useState } from 'react';
import { Wallet, TrendingUp, Plus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatINR } from '@/lib/api';

const EXP_CATS = ['SALARIES', 'ELECTRICITY', 'WATER', 'RENT', 'RAW_MATERIAL', 'MAINTENANCE', 'DELIVERY', 'MARKETING'];

export default function FinancePage() {
  const [pnl, setPnl] = useState<any>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [form, setForm] = useState({ category: 'ELECTRICITY', title: '', amount: 500, paymentMethod: 'BANK' });
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [p, ex] = await Promise.all([apiFetch('/finance/pnl'), apiFetch('/finance/expenses')]);
    setPnl(p);
    setExpenses(ex);
  };

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/finance/expenses', { method: 'POST', body: JSON.stringify(form) });
    setForm({ ...form, title: '' });
    setMsg('Expense recorded & Net Profit recalculated!');
    load();
  };

  return (
    <AppShell
      title="Expenses & Net Profit (P&L) Control"
      subtitle="Salaries · Electricity · Water · Rent · Raw Materials · Maintenance · Delivery · Marketing · Net Profit = Revenue − Total Expenses"
    >
      {msg && (
        <div className="glass-panel rounded-2xl px-4 py-3 mb-4 text-xs text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline">Close</button>
        </div>
      )}

      {pnl && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="glass-card rounded-3xl p-5">
            <div className="text-xs text-slate-300">Gross Sales (Excl. Tax)</div>
            <div className="text-2xl font-black text-white mt-1">{formatINR(pnl.grossSales)}</div>
            <div className="text-[11px] text-rose-200 mt-1">
              Discounts: {formatINR(pnl.totalDiscounts)} · Refunds: {formatINR(pnl.refundsTotal)}
            </div>
          </div>
          <div className="glass-card rounded-3xl p-5">
            <div className="text-xs text-slate-300">Net Revenue</div>
            <div className="text-2xl font-black text-amber-200 mt-1">{formatINR(pnl.netRevenue)}</div>
            <div className="text-[11px] text-slate-300 mt-1">GST Collected: {formatINR(pnl.taxesCollected)}</div>
          </div>
          <div className="glass-card rounded-3xl p-5">
            <div className="text-xs text-slate-300">Total Expenses (COGS + OpEx)</div>
            <div className="text-2xl font-black text-rose-300 mt-1">{formatINR(pnl.totalExpenses)}</div>
            <div className="text-[11px] text-slate-300 mt-1">
              BOM Food Cost: {formatINR(pnl.estimatedFoodCost)} · OpEx: {formatINR(pnl.recordedExpensesTotal)}
            </div>
          </div>
          <div className="glass-card rounded-3xl p-5 border-emerald-300/35">
            <div className="text-xs text-slate-300 flex items-center gap-1">
              <TrendingUp className="w-4 h-4 text-emerald-300" /> Net Profit ({pnl.profitMarginPercent}%)
            </div>
            <div className={`text-2xl font-black mt-1 ${pnl.netProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
              {formatINR(pnl.netProfit)}
            </div>
            <div className="text-[11px] text-slate-300 mt-1">
              Monthly Payroll Run-rate: {formatINR(pnl.monthlySalaryRunRate)}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={addExpense} className="lg:col-span-5 glass-panel rounded-3xl p-5 space-y-3">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
            <Wallet className="w-4 h-4 text-rose-300" /> Record Operating Expense
          </h2>
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="glass-input w-full rounded-xl px-3 py-2 text-xs">
            {EXP_CATS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input required placeholder="Expense Description" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="glass-input w-full rounded-xl px-3 py-2 text-xs" />
          <div className="grid grid-cols-2 gap-2">
            <input required type="number" placeholder="Amount INR" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} className="glass-input rounded-xl px-3 py-2 text-xs" />
            <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })} className="glass-input rounded-xl px-3 py-2 text-xs">
              <option value="BANK">Bank Transfer</option>
              <option value="UPI">UPI</option>
              <option value="CASH">Petty Cash</option>
              <option value="CARD">Corporate Card</option>
            </select>
          </div>
          <button className="glass-btn-primary w-full py-2.5 rounded-xl text-xs inline-flex items-center justify-center gap-1.5">
            <Plus className="w-4 h-4" /> Record Expense
          </button>
        </form>

        <div className="lg:col-span-7 glass-panel rounded-3xl p-5 overflow-x-auto">
          <h2 className="font-bold text-white mb-3">Expense Ledger</h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/15 text-slate-300">
                <th className="py-2 pr-4">Date</th>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4">Title</th>
                <th className="py-2 pr-4">Mode</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((ex) => (
                <tr key={ex.id} className="border-b border-white/10">
                  <td className="py-2 pr-4">{ex.expenseDate}</td>
                  <td className="py-2 pr-4"><span className="px-2 py-0.5 rounded-full bg-white/10 text-amber-200">{ex.category}</span></td>
                  <td className="py-2 pr-4 text-white">{ex.title}</td>
                  <td className="py-2 pr-4">{ex.paymentMethod}</td>
                  <td className="py-2 text-right font-bold text-rose-200">{formatINR(ex.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
