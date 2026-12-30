'use client';

import React, { useEffect, useState } from 'react';
import { BarChart3, PieChart, Award } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatINR } from '@/lib/api';

export default function ReportsPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch('/reports/analytics').then(setData).catch(() => {});
  }, []);

  if (!data) {
    return (
      <AppShell title="Reports & Business Analytics" subtitle="Loading analytics...">
        <div className="glass-panel rounded-3xl p-8 text-sm text-slate-300">Fetching cross-branch analytics...</div>
      </AppShell>
    );
  }

  const maxDaily = Math.max(1, ...(data.dailySales || []).map((d: any) => d.sales));
  const maxCat = Math.max(1, ...(data.categoryRevenue || []).map((c: any) => c.revenue));

  return (
    <AppShell
      title="Reports & Business Analytics"
      subtitle="Sales trends · Category revenue · Item-wise performance · Payment methods · GST tax summary · Staff & Customer retention"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Daily Sales Trend */}
        <div className="glass-panel rounded-3xl p-6 space-y-3">
          <h2 className="font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-amber-300" /> Daily Sales Velocity
          </h2>
          <div className="space-y-2.5">
            {data.dailySales.map((d: any) => (
              <div key={d.date} className="text-xs">
                <div className="flex justify-between mb-1">
                  <span className="text-slate-300">{d.date} ({d.orders} orders)</span>
                  <span className="font-bold text-amber-200">{formatINR(d.sales)}</span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-300 to-amber-300"
                    style={{ width: `${(d.sales / maxDaily) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category-wise Revenue */}
        <div className="glass-panel rounded-3xl p-6 space-y-3">
          <h2 className="font-bold text-white flex items-center gap-2">
            <PieChart className="w-5 h-5 text-rose-300" /> Category-Wise Revenue
          </h2>
          <div className="space-y-2.5">
            {data.categoryRevenue.map((c: any) => (
              <div key={c.category} className="text-xs">
                <div className="flex justify-between mb-1">
                  <span className="text-white font-semibold">{c.category} ({c.itemsSold} items)</span>
                  <span className="font-bold text-rose-200">{formatINR(c.revenue)}</span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-300 to-pink-400"
                    style={{ width: `${(c.revenue / maxCat) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Payment, Tax & Customer Retention */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
        <div className="glass-panel rounded-3xl p-5 space-y-2">
          <h3 className="font-bold text-white text-sm">Payment Breakdown</h3>
          {data.paymentBreakdown.map((p: any) => (
            <div key={p.method} className="flex justify-between text-xs p-2 rounded-xl bg-white/5">
              <span>{p.method}</span>
              <span className="font-bold text-emerald-200">{formatINR(p.amount)}</span>
            </div>
          ))}
        </div>

        <div className="glass-panel rounded-3xl p-5 space-y-2">
          <h3 className="font-bold text-white text-sm">GST Tax Report</h3>
          <div className="text-xs space-y-1.5">
            <div className="flex justify-between p-2 rounded-xl bg-white/5">
              <span>CGST Collected (2.5%)</span>
              <span className="font-bold text-amber-200">{formatINR(data.taxSummary.cgst)}</span>
            </div>
            <div className="flex justify-between p-2 rounded-xl bg-white/5">
              <span>SGST Collected (2.5%)</span>
              <span className="font-bold text-amber-200">{formatINR(data.taxSummary.sgst)}</span>
            </div>
            <div className="flex justify-between p-2 rounded-xl bg-white/10 font-bold text-white">
              <span>Total Tax Payable</span>
              <span>{formatINR(data.taxSummary.totalTax)}</span>
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5 space-y-2">
          <h3 className="font-bold text-white text-sm flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-300" /> Customer Retention
          </h3>
          <div className="text-3xl font-black text-emerald-300">
            {data.customerRetention.retentionRatePercent}%
          </div>
          <p className="text-xs text-slate-300">
            {data.customerRetention.repeatCustomers} repeat guests out of {data.customerRetention.totalCustomers} profiles
          </p>
        </div>
      </div>

      {/* Item Sales & Staff Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-3xl p-5">
          <h3 className="font-bold text-white mb-3">Item-Wise Sales Leaderboard</h3>
          <div className="space-y-1.5 text-xs max-h-60 overflow-y-auto">
            {data.itemSales.map((i: any) => (
              <div key={i.name} className="flex justify-between p-2 rounded-xl bg-white/5">
                <span className="text-white">{i.name} ({i.quantity} sold)</span>
                <span className="font-bold text-amber-200">{formatINR(i.revenue)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-5">
          <h3 className="font-bold text-white mb-3">Staff Performance Index</h3>
          <div className="space-y-1.5 text-xs max-h-60 overflow-y-auto">
            {data.staffPerformance.map((s: any) => (
              <div key={s.name} className="flex justify-between p-2 rounded-xl bg-white/5">
                <span className="text-white">{s.name} ({s.designation})</span>
                <span className="font-bold text-rose-200">{s.score} ★</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
