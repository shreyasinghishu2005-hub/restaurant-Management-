'use client';

import React, { useEffect, useState } from 'react';
import { Truck, CheckCircle2, Plus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatINR } from '@/lib/api';

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [pos, setPos] = useState<any[]>([]);
  const [comparison, setComparison] = useState<any[]>([]);
  const [ingredients, setIngredients] = useState<any[]>([]);
  const [supForm, setSupForm] = useState({ supplierName: '', contactPerson: '', phone: '', email: '', paymentTerms: 'NET_15' });
  const [poForm, setPoForm] = useState({ supplierId: '', ingredientId: '', quantity: 5000, unitPrice: 0.45 });
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [s, p, comp, ing] = await Promise.all([
      apiFetch('/suppliers'),
      apiFetch('/suppliers/purchase-orders'),
      apiFetch('/suppliers/price-comparison'),
      apiFetch('/inventory/ingredients'),
    ]);
    setSuppliers(s);
    setPos(p);
    setComparison(comp);
    setIngredients(ing);
    if (s[0] && !poForm.supplierId) setPoForm((x) => ({ ...x, supplierId: s[0].id }));
    if (ing[0] && !poForm.ingredientId) setPoForm((x) => ({ ...x, ingredientId: ing[0].id }));
  };

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  const addSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/suppliers', { method: 'POST', body: JSON.stringify(supForm) });
    setSupForm({ supplierName: '', contactPerson: '', phone: '', email: '', paymentTerms: 'NET_15' });
    setMsg('Supplier registered!');
    load();
  };

  const createPO = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/suppliers/purchase-orders', {
      method: 'POST',
      body: JSON.stringify({
        supplierId: poForm.supplierId,
        items: [{ ingredientId: poForm.ingredientId, quantity: poForm.quantity, unitPrice: poForm.unitPrice }],
      }),
    });
    setMsg('Purchase Order issued!');
    load();
  };

  const receivePO = async (id: string) => {
    await apiFetch(`/suppliers/purchase-orders/${id}/receive`, { method: 'PATCH', body: JSON.stringify({}) });
    setMsg('PO received & branch inventory automatically restocked!');
    load();
  };

  const payPO = async (id: string) => {
    await apiFetch(`/suppliers/purchase-orders/${id}/pay`, { method: 'PATCH' });
    setMsg('PO marked PAID and recorded in Expense ledger!');
    load();
  };

  return (
    <AppShell
      title="Suppliers & Purchase Orders"
      subtitle="Vendor directory · Material price comparison · Purchase orders · Delivery receiving (auto stock-in) & payment status"
    >
      {msg && (
        <div className="glass-panel rounded-2xl px-4 py-3 mb-4 text-xs text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline">Close</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <form onSubmit={addSupplier} className="glass-panel rounded-3xl p-5 space-y-3">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-rose-300" /> Register Supplier
          </h2>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <input required placeholder="Supplier Company" value={supForm.supplierName} onChange={(e) => setSupForm({ ...supForm, supplierName: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
            <input required placeholder="Contact Person" value={supForm.contactPerson} onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
            <input required placeholder="Phone" value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
            <input placeholder="Email" value={supForm.email} onChange={(e) => setSupForm({ ...supForm, email: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
          </div>
          <button className="glass-btn-primary px-4 py-2 rounded-xl text-xs">Save Supplier</button>
        </form>

        <form onSubmit={createPO} className="glass-panel rounded-3xl p-5 space-y-3">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
            <Truck className="w-4 h-4 text-amber-300" /> Issue Purchase Order
          </h2>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <select value={poForm.supplierId} onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })} className="glass-input rounded-xl px-3 py-2">
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.supplierName}</option>
              ))}
            </select>
            <select value={poForm.ingredientId} onChange={(e) => setPoForm({ ...poForm, ingredientId: e.target.value })} className="glass-input rounded-xl px-3 py-2">
              {ingredients.map((i) => (
                <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
              ))}
            </select>
            <input type="number" placeholder="Quantity" value={poForm.quantity} onChange={(e) => setPoForm({ ...poForm, quantity: Number(e.target.value) })} className="glass-input rounded-xl px-3 py-2" />
            <input type="number" step="0.01" placeholder="Unit Price" value={poForm.unitPrice} onChange={(e) => setPoForm({ ...poForm, unitPrice: Number(e.target.value) })} className="glass-input rounded-xl px-3 py-2" />
          </div>
          <button className="glass-btn-primary px-4 py-2 rounded-xl text-xs">Create Purchase Order</button>
        </form>
      </div>

      {/* Material Price Comparison */}
      <div className="glass-panel rounded-3xl p-5 mb-6">
        <h2 className="font-bold text-white mb-3">Material Price Comparison Across Suppliers</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {comparison.map((c) => (
            <div key={c.ingredientId} className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs space-y-1.5">
              <div className="font-bold text-white">
                {c.ingredientName} (per {c.unit})
              </div>
              {c.offers.map((of: any) => (
                <div key={of.supplierId} className="flex justify-between">
                  <span className={of.isBestPrice ? 'text-emerald-200 font-semibold' : 'text-slate-300'}>
                    {of.supplierName} {of.isBestPrice ? '★ Best Rate' : ''}
                  </span>
                  <span className="text-amber-200">
                    {formatINR(of.unitPrice)} · {of.leadTimeDays}d lead
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Purchase Orders List */}
      <div className="glass-panel rounded-3xl p-5 overflow-x-auto">
        <h2 className="font-bold text-white mb-3">Purchase Orders &amp; Delivery Tracking</h2>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/15 text-slate-300">
              <th className="py-2 pr-4">PO #</th>
              <th className="py-2 pr-4">Supplier</th>
              <th className="py-2 pr-4">Total</th>
              <th className="py-2 pr-4">Delivery Status</th>
              <th className="py-2 pr-4">Payment</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {pos.map((po) => (
              <tr key={po.id} className="border-b border-white/10">
                <td className="py-2.5 pr-4 font-bold text-white">{po.poNumber}</td>
                <td className="py-2.5 pr-4">{po.supplier?.supplierName}</td>
                <td className="py-2.5 pr-4 font-bold text-amber-200">{formatINR(po.totalAmount)}</td>
                <td className="py-2.5 pr-4">{po.status}</td>
                <td className="py-2.5 pr-4">{po.paymentStatus}</td>
                <td className="py-2.5 flex gap-2">
                  {po.status !== 'DELIVERED' && (
                    <button onClick={() => receivePO(po.id)} className="glass-btn-primary px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" /> Receive Stock
                    </button>
                  )}
                  {po.paymentStatus !== 'PAID' && (
                    <button onClick={() => payPO(po.id)} className="glass-btn-subtle px-2.5 py-1 rounded-lg">
                      Mark Paid
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
