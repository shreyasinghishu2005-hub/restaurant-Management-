'use client';

import React, { useEffect, useState } from 'react';
import { HeartHandshake, Ticket, Star, Cake, Plus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatINR } from '@/lib/api';

export default function CrmPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<any>({ averageRating: 5, items: [] });
  const [custForm, setCustForm] = useState({ name: '', phone: '', email: '', birthday: '', favoriteFood: '', membershipTier: 'SILVER' });
  const [couponForm, setCouponForm] = useState({ code: '', discountType: 'PERCENT', discountValue: 15, minOrderAmount: 300 });
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [c, cp, fb] = await Promise.all([
      apiFetch('/crm/customers'),
      apiFetch('/crm/coupons'),
      apiFetch('/crm/feedback'),
    ]);
    setCustomers(c);
    setCoupons(cp);
    setFeedback(fb);
  };

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  const addCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/crm/customers', { method: 'POST', body: JSON.stringify(custForm) });
    setCustForm({ name: '', phone: '', email: '', birthday: '', favoriteFood: '', membershipTier: 'SILVER' });
    setMsg('Customer added to CRM!');
    load();
  };

  const addCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/crm/coupons', { method: 'POST', body: JSON.stringify(couponForm) });
    setCouponForm({ code: '', discountType: 'PERCENT', discountValue: 15, minOrderAmount: 300 });
    setMsg('Promo coupon activated!');
    load();
  };

  return (
    <AppShell
      title="Customer Relationship Management (CRM)"
      subtitle="Guest profiles · Order history · Loyalty points · Membership tiers · Coupons · Birthday offers & Feedback"
    >
      {msg && (
        <div className="glass-panel rounded-2xl px-4 py-3 mb-4 text-xs text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline">Close</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <form onSubmit={addCustomer} className="glass-panel rounded-3xl p-5 space-y-3">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
            <HeartHandshake className="w-4 h-4 text-rose-300" /> Add Customer Profile
          </h2>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <input required placeholder="Name" value={custForm.name} onChange={(e) => setCustForm({ ...custForm, name: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
            <input required placeholder="Phone" value={custForm.phone} onChange={(e) => setCustForm({ ...custForm, phone: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
            <input placeholder="Favorite Dish" value={custForm.favoriteFood} onChange={(e) => setCustForm({ ...custForm, favoriteFood: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
            <input type="date" placeholder="Birthday" value={custForm.birthday} onChange={(e) => setCustForm({ ...custForm, birthday: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
          </div>
          <button className="glass-btn-primary px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Save Customer
          </button>
        </form>

        <form onSubmit={addCoupon} className="glass-panel rounded-3xl p-5 space-y-3">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
            <Ticket className="w-4 h-4 text-amber-300" /> Create Coupon / Offer
          </h2>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <input required placeholder="Code (FESTIVE25)" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value })} className="glass-input rounded-xl px-3 py-2 uppercase" />
            <select value={couponForm.discountType} onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })} className="glass-input rounded-xl px-3 py-2">
              <option value="PERCENT">% Off</option>
              <option value="FLAT">Flat INR Off</option>
            </select>
            <input type="number" placeholder="Discount Value" value={couponForm.discountValue} onChange={(e) => setCouponForm({ ...couponForm, discountValue: Number(e.target.value) })} className="glass-input rounded-xl px-3 py-2" />
            <input type="number" placeholder="Min Order INR" value={couponForm.minOrderAmount} onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: Number(e.target.value) })} className="glass-input rounded-xl px-3 py-2" />
          </div>
          <button className="glass-btn-primary px-4 py-2 rounded-xl text-xs">Create Coupon</button>
        </form>
      </div>

      {/* Customers Table */}
      <div className="glass-panel rounded-3xl p-5 overflow-x-auto mb-6">
        <h2 className="font-bold text-white mb-3">Customer Segments &amp; Loyalty Ledger</h2>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/15 text-slate-300">
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Phone</th>
              <th className="py-2 pr-4">Tier / Segment</th>
              <th className="py-2 pr-4">Favorite Food</th>
              <th className="py-2 pr-4">Loyalty Points</th>
              <th className="py-2 pr-4">Lifetime Spend</th>
              <th className="py-2">Birthday Offer</th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className="border-b border-white/10">
                <td className="py-2.5 pr-4 font-bold text-white">{c.name}</td>
                <td className="py-2.5 pr-4">{c.phone}</td>
                <td className="py-2.5 pr-4">
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-amber-200">
                    {c.membershipTier} · {c.segment}
                  </span>
                </td>
                <td className="py-2.5 pr-4">{c.favoriteFood || '—'}</td>
                <td className="py-2.5 pr-4 font-bold text-emerald-200">{c.loyaltyPoints} pts</td>
                <td className="py-2.5 pr-4">{formatINR(c.totalSpent)} ({c.ordersCount} orders)</td>
                <td className="py-2.5">
                  {c.isBirthdayToday ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-400/25 text-rose-100 inline-flex items-center gap-1">
                      <Cake className="w-3 h-3" /> Birthday Today!
                    </span>
                  ) : (
                    c.birthday || '—'
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Coupons & Feedback */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="glass-panel rounded-3xl p-5 space-y-2.5">
          <h2 className="font-bold text-white text-sm">Active Coupons</h2>
          {coupons.map((cp) => (
            <div key={cp.id} className="p-3 rounded-2xl bg-white/5 flex justify-between text-xs">
              <span className="font-bold text-amber-200">{cp.code}</span>
              <span>
                {cp.discountType === 'PERCENT' ? `${cp.discountValue}% off` : `${formatINR(cp.discountValue)} off`} (Min {formatINR(cp.minOrderAmount)}) · Used {cp.usageCount}×
              </span>
            </div>
          ))}
        </div>

        <div className="glass-panel rounded-3xl p-5 space-y-2.5">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
            <Star className="w-4 h-4 text-amber-300" /> Guest Feedback ({feedback.averageRating} ★ avg)
          </h2>
          {(feedback.items || []).map((f: any) => (
            <div key={f.id} className="p-3 rounded-2xl bg-white/5 text-xs">
              <div className="font-bold text-white">
                {f.customerName} · {f.rating} ★
              </div>
              <div className="text-slate-300 mt-0.5">{f.comment}</div>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
