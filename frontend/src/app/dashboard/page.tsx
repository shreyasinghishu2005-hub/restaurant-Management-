'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  IndianRupee,
  ClipboardList,
  Clock,
  CheckCircle2,
  UtensilsCrossed,
  Users,
  Wallet,
  TrendingUp,
  AlertTriangle,
  UserCheck,
  Plus,
  Building2,
  BarChart3,
  ChefHat,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatINR } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function DashboardPage() {
  const { hasPermission, refreshUser } = useAuth();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  const [showBranchModal, setShowBranchModal] = useState(false);
  const [branchForm, setBranchForm] = useState({ name: '', code: '', location: '', phone: '' });

  const load = () => {
    apiFetch('/reports/dashboard')
      .then(setData)
      .catch((err) => setError(err.message));
  };

  useEffect(() => {
    load();
  }, []);

  const createBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/restaurants/branches', {
        method: 'POST',
        body: JSON.stringify(branchForm),
      });
      setShowBranchModal(false);
      setBranchForm({ name: '', code: '', location: '', phone: '' });
      await refreshUser();
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const k = data?.kpis;

  const kpiCards = k
    ? [
        { label: "Today's Total Sales", value: formatINR(k.todaysSales), icon: IndianRupee, tone: 'text-amber-200' },
        { label: 'Total Orders', value: k.totalOrdersCount, icon: ClipboardList, tone: 'text-white' },
        { label: 'Pending Orders', value: k.pendingOrdersCount, icon: Clock, tone: 'text-rose-200' },
        { label: 'Completed Orders', value: k.completedOrdersCount, icon: CheckCircle2, tone: 'text-emerald-200' },
        { label: 'Active / Occupied Tables', value: `${k.activeTables} / ${k.totalTables}`, icon: UtensilsCrossed, tone: 'text-amber-200' },
        { label: 'Available Tables', value: k.availableTables, icon: UtensilsCrossed, tone: 'text-emerald-200' },
        { label: 'Total Customers', value: k.totalCustomers, icon: Users, tone: 'text-rose-200' },
        { label: "Today's Expenses", value: formatINR(k.todaysExpenses), icon: Wallet, tone: 'text-orange-200' },
        { label: 'Estimated Profit', value: formatINR(k.estimatedProfit), icon: TrendingUp, tone: 'text-emerald-300' },
        { label: 'Low-Stock & Expiry Alerts', value: `${k.lowStockAlertsCount} low · ${k.expiringAlertsCount} exp`, icon: AlertTriangle, tone: 'text-rose-300' },
        { label: 'Staff Attendance Today', value: `${k.staffPresentToday} / ${k.totalStaff}`, icon: UserCheck, tone: 'text-cyan-200' },
      ]
    : [];

  return (
    <AppShell
      title="Owner & Admin Command Center"
      subtitle="Real-time sales, kitchen velocity, multi-branch KPIs, stock health & quick operational controls"
    >
      {error && (
        <div className="glass-panel rounded-2xl p-4 mb-4 border-rose-400/40 text-rose-200 text-sm">
          {error}
        </div>
      )}

      {/* Quick Actions */}
      <div className="glass-panel rounded-3xl p-4 mb-6 flex flex-wrap items-center gap-2.5">
        <span className="text-xs font-bold uppercase tracking-wider text-rose-200 mr-2">Quick Actions:</span>
        <Link href="/pos" className="glass-btn-primary px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5" /> Create New Order
        </Link>
        <Link href="/menu" className="glass-btn-subtle px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5 text-emerald-300" /> Add Menu Item
        </Link>
        <Link href="/staff" className="glass-btn-subtle px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-amber-200" /> Add Employee
        </Link>
        <Link href="/tables" className="glass-btn-subtle px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5">
          <UtensilsCrossed className="w-3.5 h-3.5 text-rose-200" /> Manage Tables
        </Link>
        <Link href="/reports" className="glass-btn-subtle px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5">
          <BarChart3 className="w-3.5 h-3.5 text-cyan-200" /> View Reports
        </Link>
        {hasPermission('branches:manage') && (
          <button
            onClick={() => setShowBranchModal(true)}
            className="glass-btn-subtle px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5"
          >
            <Building2 className="w-3.5 h-3.5 text-emerald-300" /> Manage Branches
          </button>
        )}
      </div>

      {/* 11+ KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="glass-card rounded-3xl p-5 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-300 font-medium">{card.label}</div>
                <div className={`text-xl font-extrabold mt-1 ${card.tone}`}>{card.value}</div>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center">
                <Icon className={`w-5 h-5 ${card.tone}`} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* Best-Selling Food Items */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-white flex items-center gap-2">
              <ChefHat className="w-5 h-5 text-amber-300" /> Best-Selling Food Items
            </h2>
            <Link href="/menu" className="text-xs text-rose-200 hover:underline">
              Edit Menu →
            </Link>
          </div>
          <div className="space-y-3">
            {(data?.bestSellingItems || []).map((item: any, idx: number) => (
              <div key={item.name} className="p-3 rounded-2xl bg-white/5 border border-white/10">
                <div className="flex justify-between text-xs font-semibold text-white mb-1.5">
                  <span>
                    #{idx + 1} {item.name}
                  </span>
                  <span className="text-amber-200">
                    {item.quantity} sold · {formatINR(item.revenue)}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rose-300 to-amber-300"
                    style={{
                      width: `${Math.min(
                        100,
                        (item.quantity / Math.max(1, data?.bestSellingItems?.[0]?.quantity || 1)) * 100,
                      )}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Multi-Branch Comparison & Low Stock Alerts */}
        <div className="lg:col-span-7 space-y-6">
          <div className="glass-panel rounded-3xl p-6">
            <h2 className="font-bold text-white flex items-center gap-2 mb-4">
              <Building2 className="w-5 h-5 text-emerald-300" /> Multi-Branch Revenue Comparison
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(data?.branchComparison || []).map((b: any) => (
                <div key={b.branchId} className="glass-card rounded-2xl p-4">
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-sm text-white">{b.branchName}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-emerald-200">{b.code}</span>
                  </div>
                  <div className="text-lg font-extrabold text-amber-200">{formatINR(b.revenue)}</div>
                  <div className="text-xs text-slate-300 mt-0.5">{b.ordersCount} orders tracked</div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-300" /> Low-Stock &amp; Expiry Alerts
              </h2>
              <Link href="/inventory" className="text-xs text-emerald-200 hover:underline">
                Restock Now →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(data?.lowStockAlerts || []).map((ing: any) => (
                <div key={ing.id} className="p-3 rounded-2xl bg-rose-500/15 border border-rose-300/30 text-xs">
                  <div className="font-bold text-rose-100">{ing.name}</div>
                  <div className="text-rose-200/90 mt-0.5">
                    Stock: {ing.availableStock} {ing.unit} (Reorder ≤ {ing.reorderLevel})
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Live Orders */}
      <div className="glass-panel rounded-3xl p-6 overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-white">Recent Live Orders</h2>
          <Link href="/orders" className="text-xs text-amber-200 hover:underline">
            Manage All Orders →
          </Link>
        </div>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/15 text-slate-300">
              <th className="py-2.5 pr-4">Order #</th>
              <th className="py-2.5 pr-4">Type</th>
              <th className="py-2.5 pr-4">Guest</th>
              <th className="py-2.5 pr-4">Branch</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 pr-4">Payment</th>
              <th className="py-2.5 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {(data?.recentOrders || []).map((o: any) => (
              <tr key={o.id} className="border-b border-white/10 text-slate-100">
                <td className="py-3 pr-4 font-bold">{o.orderNumber}</td>
                <td className="py-3 pr-4">{o.orderType}</td>
                <td className="py-3 pr-4">{o.customerName || 'Walk-in'}</td>
                <td className="py-3 pr-4">{o.branch?.name || 'HQ'}</td>
                <td className="py-3 pr-4">
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-amber-200">{o.status}</span>
                </td>
                <td className="py-3 pr-4">{o.paymentStatus}</td>
                <td className="py-3 text-right font-bold text-emerald-200">{formatINR(o.totalAmount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showBranchModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={createBranch} className="glass-panel rounded-3xl p-6 max-w-md w-full space-y-4">
            <h3 className="text-lg font-bold text-white">Add New Restaurant Branch</h3>
            <input
              required
              placeholder="Branch Name (e.g. CyberHub Lounge)"
              value={branchForm.name}
              onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
              className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
            />
            <input
              required
              placeholder="Branch Code (e.g. CH-03)"
              value={branchForm.code}
              onChange={(e) => setBranchForm({ ...branchForm, code: e.target.value })}
              className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
            />
            <input
              required
              placeholder="Location / City"
              value={branchForm.location}
              onChange={(e) => setBranchForm({ ...branchForm, location: e.target.value })}
              className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
            />
            <input
              required
              placeholder="Branch Phone"
              value={branchForm.phone}
              onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })}
              className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
            />
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setShowBranchModal(false)} className="glass-btn-subtle px-4 py-2 rounded-xl text-xs">
                Cancel
              </button>
              <button className="glass-btn-primary px-5 py-2 rounded-xl text-xs">Create Branch</button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
