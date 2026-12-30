'use client';

import React, { useEffect, useState } from 'react';
import { CreditCard, Receipt, RotateCcw, Calculator, Plus, Minus } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatINR } from '@/lib/api';

export default function PosBillingPage() {
  const [menu, setMenu] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [unpaidOrders, setUnpaidOrders] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [reconcil, setReconcil] = useState<any>(null);
  const [cart, setCart] = useState<Array<{ item: any; qty: number }>>([]);
  const [selectedTableId, setSelectedTableId] = useState('');
  const [orderType, setOrderType] = useState('DINE_IN');
  const [couponCode, setCouponCode] = useState('');
  const [paySplit1, setPaySplit1] = useState({ method: 'UPI', amount: '' });
  const [paySplit2, setPaySplit2] = useState({ method: 'CASH', amount: '' });
  const [openingCash, setOpeningCash] = useState('2000');
  const [countedCash, setCountedCash] = useState('');
  const [activeInvoice, setActiveInvoice] = useState<any>(null);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [m, t, o, inv, rec] = await Promise.all([
      apiFetch('/menu/items'),
      apiFetch('/tables'),
      apiFetch('/orders'),
      apiFetch('/billing/invoices'),
      apiFetch('/billing/reconciliation'),
    ]);
    setMenu(m.filter((x: any) => x.isAvailable));
    setTables(t);
    setUnpaidOrders(o.filter((x: any) => x.paymentStatus !== 'PAID' && x.status !== 'CANCELLED'));
    setInvoices(inv);
    setReconcil(rec);
  };

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  const addCart = (item: any) => {
    setCart((p) => {
      const idx = p.findIndex((c) => c.item.id === item.id);
      if (idx >= 0) {
        const copy = [...p];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
        return copy;
      }
      return [...p, { item, qty: 1 }];
    });
  };

  const subtotal = cart.reduce((s, c) => s + Number(c.item.effectivePrice) * c.qty, 0);
  const gst = Number((subtotal * 0.05).toFixed(2));
  const total = Number((subtotal + gst).toFixed(2));

  const createAndPayPos = async () => {
    if (cart.length === 0) return;
    try {
      const created = await apiFetch('/orders', {
        method: 'POST',
        body: JSON.stringify({
          orderType,
          tableId: selectedTableId || undefined,
          customerName: 'POS Walk-in',
          sendToKitchenImmediately: true,
          items: cart.map((c) => ({ menuItemId: c.item.id, quantity: c.qty })),
        }),
      });
      await settleOrder(created);
      setCart([]);
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const settleOrder = async (order: any) => {
    const a1 = paySplit1.amount ? Number(paySplit1.amount) : order.totalAmount;
    const payments = [{ method: paySplit1.method, amount: a1 }];
    if (paySplit2.amount && Number(paySplit2.amount) > 0) {
      payments.push({ method: paySplit2.method, amount: Number(paySplit2.amount) });
    }
    const res = await apiFetch('/billing/checkout', {
      method: 'POST',
      body: JSON.stringify({
        orderId: order.id,
        couponCode: couponCode || undefined,
        payments,
      }),
    });
    setActiveInvoice(res.invoice);
    setPaySplit1({ ...paySplit1, amount: '' });
    setPaySplit2({ ...paySplit2, amount: '' });
    setCouponCode('');
    setMsg(`Order ${order.orderNumber} settled & GST invoice generated!`);
    load();
  };

  const refundOrder = async (orderId: string, amount: number) => {
    const reason = window.prompt('Refund reason:', 'Customer complaint / item return');
    if (!reason) return;
    await apiFetch('/billing/refund', {
      method: 'POST',
      body: JSON.stringify({ orderId, amount, method: 'UPI', reason }),
    });
    setMsg('Refund recorded and audited');
    load();
  };

  const submitReconcil = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch('/billing/reconciliation', {
      method: 'POST',
      body: JSON.stringify({
        openingCash: Number(openingCash),
        countedCash: Number(countedCash || 0),
        notes: 'End-of-shift cashier tally',
      }),
    });
    setMsg(`Cash reconciliation saved! Variance: ${formatINR(res.variance)}`);
    load();
  };

  return (
    <AppShell
      title="Cashier POS, GST Billing & Cash Reconciliation"
      subtitle="Fast order entry, CGST/SGST automatic invoicing, split payments (Cash/UPI/Card/Online), refunds & daily cash tally"
    >
      {msg && (
        <div className="glass-panel rounded-2xl px-4 py-3 mb-4 text-xs text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline">Close</button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* Quick POS Menu */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-5">
          <h2 className="font-bold text-white mb-3">Quick POS Menu</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {menu.map((m) => (
              <button
                key={m.id}
                onClick={() => addCart(m)}
                className="glass-card rounded-2xl p-3 text-left"
              >
                <div className="text-xs font-bold text-white truncate">{m.name}</div>
                <div className="text-[11px] text-amber-200 mt-1">{formatINR(m.effectivePrice)}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Billing Terminal */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-5 space-y-3">
          <h2 className="font-bold text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-rose-300" /> POS Cart &amp; Split Payment
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <select value={orderType} onChange={(e) => setOrderType(e.target.value)} className="glass-input rounded-xl px-3 py-2 text-xs">
              <option value="DINE_IN">Dine-in</option>
              <option value="TAKEAWAY">Takeaway</option>
              <option value="HOME_DELIVERY">Delivery</option>
            </select>
            <select value={selectedTableId} onChange={(e) => setSelectedTableId(e.target.value)} className="glass-input rounded-xl px-3 py-2 text-xs">
              <option value="">No Table</option>
              {tables.map((t) => (
                <option key={t.id} value={t.id}>
                  Table {t.tableNumber}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5 max-h-40 overflow-y-auto">
            {cart.map((c) => (
              <div key={c.item.id} className="flex justify-between items-center text-xs bg-white/5 p-2 rounded-xl">
                <span>{c.item.name}</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() =>
                      setCart((p) => p.map((x) => (x.item.id === c.item.id ? { ...x, qty: x.qty - 1 } : x)).filter((x) => x.qty > 0))
                    }
                    className="glass-btn-subtle p-1 rounded"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span>{c.qty}</span>
                  <button onClick={() => addCart(c.item)} className="glass-btn-subtle p-1 rounded">
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <input
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value)}
            placeholder="Promo / Loyalty Coupon (e.g. BLOOM20)"
            className="glass-input w-full rounded-xl px-3 py-2 text-xs uppercase"
          />

          <div className="grid grid-cols-2 gap-2 text-xs">
            <select value={paySplit1.method} onChange={(e) => setPaySplit1({ ...paySplit1, method: e.target.value })} className="glass-input rounded-xl px-2.5 py-2">
              <option value="UPI">Split 1: UPI</option>
              <option value="CASH">Split 1: Cash</option>
              <option value="CARD">Split 1: Card</option>
              <option value="ONLINE">Split 1: Online</option>
            </select>
            <input
              type="number"
              placeholder={`Amount (${total})`}
              value={paySplit1.amount}
              onChange={(e) => setPaySplit1({ ...paySplit1, amount: e.target.value })}
              className="glass-input rounded-xl px-2.5 py-2"
            />
            <select value={paySplit2.method} onChange={(e) => setPaySplit2({ ...paySplit2, method: e.target.value })} className="glass-input rounded-xl px-2.5 py-2">
              <option value="CASH">Split 2 (Opt): Cash</option>
              <option value="UPI">Split 2: UPI</option>
              <option value="CARD">Split 2: Card</option>
            </select>
            <input
              type="number"
              placeholder="Split 2 Amount"
              value={paySplit2.amount}
              onChange={(e) => setPaySplit2({ ...paySplit2, amount: e.target.value })}
              className="glass-input rounded-xl px-2.5 py-2"
            />
          </div>

          <div className="text-xs space-y-1 border-t border-white/15 pt-2">
            <div className="flex justify-between text-slate-300">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>CGST (2.5%) + SGST (2.5%)</span>
              <span>{formatINR(gst)}</span>
            </div>
            <div className="flex justify-between font-bold text-white text-sm">
              <span>Grand Total</span>
              <span className="text-amber-200">{formatINR(total)}</span>
            </div>
          </div>

          <button disabled={cart.length === 0} onClick={createAndPayPos} className="glass-btn-primary w-full py-2.5 rounded-xl text-xs disabled:opacity-40">
            Bill, Generate GST Invoice &amp; Settle
          </button>
        </div>
      </div>

      {/* Unpaid Open Bills + Cash Reconciliation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        <div className="lg:col-span-7 glass-panel rounded-3xl p-5">
          <h2 className="font-bold text-white mb-3">Open Bills Awaiting Settlement</h2>
          <div className="space-y-2.5">
            {unpaidOrders.length === 0 ? (
              <p className="text-xs text-slate-300">All active orders are settled.</p>
            ) : (
              unpaidOrders.map((o) => (
                <div key={o.id} className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-sm text-white">
                      {o.orderNumber} {o.table ? `· Table ${o.table.tableNumber}` : ''}
                    </div>
                    <div className="text-xs text-slate-300">
                      {o.customerName || 'Guest'} · {o.status}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-extrabold text-amber-200">{formatINR(o.totalAmount)}</span>
                    <button onClick={() => settleOrder(o)} className="glass-btn-primary px-3.5 py-1.5 rounded-xl text-xs">
                      Settle Bill
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <form onSubmit={submitReconcil} className="lg:col-span-5 glass-panel rounded-3xl p-5 space-y-3">
          <h2 className="font-bold text-white flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-300" /> Daily Cash Reconciliation
          </h2>
          {reconcil && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-white/5">Cash Sales: {formatINR(reconcil.today.cashSales)}</div>
              <div className="p-2.5 rounded-xl bg-white/5">UPI Sales: {formatINR(reconcil.today.upiSales)}</div>
              <div className="p-2.5 rounded-xl bg-white/5">Card Sales: {formatINR(reconcil.today.cardSales)}</div>
              <div className="p-2.5 rounded-xl bg-white/5 text-rose-200">Refunds: {formatINR(reconcil.today.refundsTotal)}</div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              value={openingCash}
              onChange={(e) => setOpeningCash(e.target.value)}
              placeholder="Opening Drawer Cash"
              className="glass-input rounded-xl px-3 py-2 text-xs"
            />
            <input
              required
              type="number"
              value={countedCash}
              onChange={(e) => setCountedCash(e.target.value)}
              placeholder="Counted Physical Cash"
              className="glass-input rounded-xl px-3 py-2 text-xs"
            />
          </div>
          <button className="glass-btn-primary w-full py-2 rounded-xl text-xs">Close Shift &amp; Reconcile</button>
        </form>
      </div>

      {/* Invoices & Refund */}
      <div className="glass-panel rounded-3xl p-5 overflow-x-auto">
        <h2 className="font-bold text-white flex items-center gap-2 mb-3">
          <Receipt className="w-5 h-5 text-amber-300" /> Recent GST Invoices &amp; Refunds
        </h2>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/15 text-slate-300">
              <th className="py-2 pr-4">Invoice #</th>
              <th className="py-2 pr-4">Order</th>
              <th className="py-2 pr-4">Subtotal</th>
              <th className="py-2 pr-4">CGST + SGST</th>
              <th className="py-2 pr-4">Grand Total</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {invoices.slice(0, 10).map((inv) => (
              <tr key={inv.id} className="border-b border-white/10">
                <td className="py-2.5 pr-4 font-bold text-white">{inv.invoiceNumber}</td>
                <td className="py-2.5 pr-4">{inv.order?.orderNumber}</td>
                <td className="py-2.5 pr-4">{formatINR(inv.subtotal)}</td>
                <td className="py-2.5 pr-4">
                  {formatINR(inv.cgst)} + {formatINR(inv.sgst)}
                </td>
                <td className="py-2.5 pr-4 font-bold text-emerald-200">{formatINR(inv.grandTotal)}</td>
                <td className="py-2.5 flex gap-2">
                  <button onClick={() => setActiveInvoice(inv)} className="glass-btn-subtle px-2.5 py-1 rounded-lg">
                    View Bill
                  </button>
                  <button
                    onClick={() => refundOrder(inv.orderId, inv.grandTotal)}
                    className="glass-btn-subtle px-2.5 py-1 rounded-lg text-rose-200 inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Refund
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {activeInvoice && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl p-6 max-w-sm w-full space-y-3 text-xs">
            <div className="text-center border-b border-white/15 pb-3">
              <div className="text-base font-bold text-white">Petal &amp; Plate Bistro</div>
              <div className="text-amber-200 font-semibold">{activeInvoice.invoiceNumber}</div>
              <div className="text-slate-300">GSTIN: 07AABCP1234F1Z5</div>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatINR(activeInvoice.subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span>Discount</span>
                <span>-{formatINR(activeInvoice.discount)}</span>
              </div>
              <div className="flex justify-between">
                <span>CGST (2.5%)</span>
                <span>{formatINR(activeInvoice.cgst)}</span>
              </div>
              <div className="flex justify-between">
                <span>SGST (2.5%)</span>
                <span>{formatINR(activeInvoice.sgst)}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-white border-t border-white/15 pt-2">
                <span>Grand Total</span>
                <span className="text-amber-200">{formatINR(activeInvoice.grandTotal)}</span>
              </div>
            </div>
            <button onClick={() => setActiveInvoice(null)} className="glass-btn-primary w-full py-2 rounded-xl">
              Done / Close Receipt
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
