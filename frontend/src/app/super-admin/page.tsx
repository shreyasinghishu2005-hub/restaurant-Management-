'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, Building2, CreditCard, LifeBuoy, Plus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatINR } from '@/lib/api';

export default function SuperAdminSaasPage() {
  const [data, setData] = useState<any>(null);
  const [tenantForm, setTenantForm] = useState({
    name: '',
    address: '',
    phone: '',
    email: '',
    ownerName: '',
    ownerEmail: '',
    subscriptionPlan: 'PRO_MULTI_BRANCH',
    subscriptionCycle: 'MONTHLY',
    monthlyFee: 4999,
  });
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch('/saas/overview')
      .then(setData)
      .catch((e) => setMsg(e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const createTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/saas/tenants', { method: 'POST', body: JSON.stringify(tenantForm) });
    setTenantForm({
      name: '',
      address: '',
      phone: '',
      email: '',
      ownerName: '',
      ownerEmail: '',
      subscriptionPlan: 'PRO_MULTI_BRANCH',
      subscriptionCycle: 'MONTHLY',
      monthlyFee: 4999,
    });
    setMsg('New SaaS restaurant tenant provisioned with branch & owner login!');
    load();
  };

  const toggleStatus = async (id: string, isActive: boolean) => {
    await apiFetch(`/saas/tenants/${id}/status`, { method: 'PATCH', body: JSON.stringify({ isActive }) });
    load();
  };

  const resolveTicket = async (id: string) => {
    await apiFetch(`/saas/tickets/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'RESOLVED' }) });
    load();
  };

  const m = data?.metrics;

  return (
    <AppShell
      title="SaaS Super Admin Control Panel"
      subtitle="Multi-tenant restaurant onboarding · Activate/suspend subscriptions · Billing plans · Usage analytics & Support tickets"
    >
      {msg && (
        <div className="glass-panel rounded-2xl px-4 py-3 mb-4 text-xs text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline">Close</button>
        </div>
      )}

      {m && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
          <div className="glass-card rounded-3xl p-4">
            <div className="text-xs text-slate-300">Total Restaurants</div>
            <div className="text-2xl font-black text-white mt-1">{m.totalTenants}</div>
          </div>
          <div className="glass-card rounded-3xl p-4">
            <div className="text-xs text-slate-300">Active Tenants</div>
            <div className="text-2xl font-black text-emerald-300 mt-1">{m.activeTenants}</div>
          </div>
          <div className="glass-card rounded-3xl p-4">
            <div className="text-xs text-slate-300">Platform MRR</div>
            <div className="text-2xl font-black text-amber-200 mt-1">{formatINR(m.monthlyRecurringRevenue)}</div>
          </div>
          <div className="glass-card rounded-3xl p-4">
            <div className="text-xs text-slate-300">Total SaaS Collected</div>
            <div className="text-2xl font-black text-rose-200 mt-1">{formatINR(m.totalSaasCollected)}</div>
          </div>
          <div className="glass-card rounded-3xl p-4">
            <div className="text-xs text-slate-300">Platform Orders</div>
            <div className="text-2xl font-black text-cyan-200 mt-1">{m.totalPlatformOrders}</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <form onSubmit={createTenant} className="lg:col-span-5 glass-panel rounded-3xl p-5 space-y-2.5">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5 mb-2">
            <Plus className="w-4 h-4 text-rose-300" /> Onboard New Restaurant Tenant
          </h2>
          <input required placeholder="Restaurant Name" value={tenantForm.name} onChange={(e) => setTenantForm({ ...tenantForm, name: e.target.value })} className="glass-input w-full rounded-xl px-3 py-2 text-xs" />
          <input required placeholder="Address / City" value={tenantForm.address} onChange={(e) => setTenantForm({ ...tenantForm, address: e.target.value })} className="glass-input w-full rounded-xl px-3 py-2 text-xs" />
          <div className="grid grid-cols-2 gap-2">
            <input required placeholder="Phone" value={tenantForm.phone} onChange={(e) => setTenantForm({ ...tenantForm, phone: e.target.value })} className="glass-input rounded-xl px-3 py-2 text-xs" />
            <input required type="email" placeholder="Rest. Email" value={tenantForm.email} onChange={(e) => setTenantForm({ ...tenantForm, email: e.target.value })} className="glass-input rounded-xl px-3 py-2 text-xs" />
            <input required placeholder="Owner Name" value={tenantForm.ownerName} onChange={(e) => setTenantForm({ ...tenantForm, ownerName: e.target.value })} className="glass-input rounded-xl px-3 py-2 text-xs" />
            <input required type="email" placeholder="Owner Login Email" value={tenantForm.ownerEmail} onChange={(e) => setTenantForm({ ...tenantForm, ownerEmail: e.target.value })} className="glass-input rounded-xl px-3 py-2 text-xs" />
            <select value={tenantForm.subscriptionPlan} onChange={(e) => setTenantForm({ ...tenantForm, subscriptionPlan: e.target.value })} className="glass-input rounded-xl px-3 py-2 text-xs">
              <option value="STARTER">Starter (1 Branch)</option>
              <option value="GROWTH">Growth</option>
              <option value="PRO_MULTI_BRANCH">Pro Multi-Branch</option>
              <option value="ENTERPRISE">Enterprise AI</option>
            </select>
            <select value={tenantForm.subscriptionCycle} onChange={(e) => setTenantForm({ ...tenantForm, subscriptionCycle: e.target.value })} className="glass-input rounded-xl px-3 py-2 text-xs">
              <option value="MONTHLY">Monthly</option>
              <option value="YEARLY">Yearly</option>
            </select>
          </div>
          <button className="glass-btn-primary w-full py-2.5 rounded-xl text-xs">Provision Restaurant Account</button>
        </form>

        <div className="lg:col-span-7 glass-panel rounded-3xl p-5 overflow-x-auto">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5 mb-3">
            <Building2 className="w-4 h-4 text-emerald-300" /> Active Restaurant Tenants
          </h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/15 text-slate-300">
                <th className="py-2 pr-3">Restaurant</th>
                <th className="py-2 pr-3">Plan / Cycle</th>
                <th className="py-2 pr-3">Usage</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">Control</th>
              </tr>
            </thead>
            <tbody>
              {(data?.tenants || []).map((t: any) => (
                <tr key={t.id} className="border-b border-white/10">
                  <td className="py-2.5 pr-3">
                    <div className="font-bold text-white">{t.name}</div>
                    <div className="text-[11px] text-slate-300">{t.email}</div>
                  </td>
                  <td className="py-2.5 pr-3">
                    {t.subscriptionPlan} · {formatINR(t.monthlyFee)}/mo
                  </td>
                  <td className="py-2.5 pr-3">
                    {t._count?.branches} branches · {t._count?.orders} orders
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] ${t.isActive ? 'bg-emerald-400/20 text-emerald-100' : 'bg-rose-400/20 text-rose-100'}`}>
                      {t.isActive ? 'ACTIVE' : 'SUSPENDED'}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <button
                      onClick={() => toggleStatus(t.id, !t.isActive)}
                      className="glass-btn-subtle px-2.5 py-1 rounded-lg"
                    >
                      {t.isActive ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SaaS Payments & Support Tickets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-panel rounded-3xl p-5 space-y-2">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-amber-300" /> Subscription Payment Tracking
          </h2>
          {(data?.payments || []).map((p: any) => (
            <div key={p.id} className="p-3 rounded-2xl bg-white/5 flex justify-between text-xs">
              <span>{p.restaurant?.name} · {p.planName} ({p.billingCycle})</span>
              <span className="font-bold text-emerald-200">{formatINR(p.amount)} · {p.status}</span>
            </div>
          ))}
        </div>

        <div className="glass-panel rounded-3xl p-5 space-y-2">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
            <LifeBuoy className="w-4 h-4 text-rose-300" /> Tenant Support Tickets
          </h2>
          {(data?.tickets || []).map((tk: any) => (
            <div key={tk.id} className="p-3 rounded-2xl bg-white/5 text-xs flex justify-between items-center gap-2">
              <div>
                <div className="font-bold text-white">{tk.subject} ({tk.restaurant?.name})</div>
                <div className="text-slate-300">{tk.description}</div>
              </div>
              {tk.status !== 'RESOLVED' ? (
                <button onClick={() => resolveTicket(tk.id)} className="glass-btn-primary px-3 py-1 rounded-lg shrink-0">
                  Resolve
                </button>
              ) : (
                <span className="text-emerald-300 font-bold">RESOLVED</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
