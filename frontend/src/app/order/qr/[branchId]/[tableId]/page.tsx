'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { QrCode, ShoppingBag, Plus, Minus, CheckCircle2, Sparkles } from 'lucide-react';
import { apiFetch, formatINR } from '@/lib/api';

export default function QrTableOrderingPage() {
  const params = useParams<{ branchId: string; tableId: string }>();
  const [data, setData] = useState<any>(null);
  const [cart, setCart] = useState<Array<{ item: any; qty: number; note?: string }>>([]);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [placedOrder, setPlacedOrder] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!params?.branchId || !params?.tableId) return;
    apiFetch(`/tables/public-qr/${params.branchId}/${params.tableId}`, { skipAuth: true })
      .then(setData)
      .catch((err) => setError(err.message));
  }, [params]);

  const add = (item: any) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.item.id === item.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
        return copy;
      }
      return [...prev, { item, qty: 1 }];
    });
  };

  const subtotal = cart.reduce((s, c) => s + Number(c.item.effectivePrice || c.item.price) * c.qty, 0);
  const totalWithGst = Number((subtotal * 1.05).toFixed(2));

  const placeQrOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const ord = await apiFetch('/consumer/orders', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({
          branchId: params.branchId,
          tableId: params.tableId,
          orderType: 'QR_ORDERING',
          customerName: guestName || `Table ${data?.table?.tableNumber} Guest`,
          customerPhone: guestPhone || '+91 98999 00001',
          paymentMethod,
          items: cart.map((c) => ({ menuItemId: c.item.id, quantity: c.qty, specialInstructions: c.note })),
        }),
      });
      setPlacedOrder(ord);
      setCart([]);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="glass-panel rounded-3xl p-8 max-w-md text-center space-y-3">
          <p className="text-rose-200 font-semibold">{error}</p>
          <Link href="/customer" className="glass-btn-primary inline-block px-5 py-2 rounded-xl text-sm">
            Go to Full Menu
          </Link>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass-panel rounded-3xl px-8 py-5 text-sm text-rose-100">
          Loading Table QR Menu...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-4 py-6 pb-44 max-w-5xl mx-auto">
      <header className="glass-panel rounded-3xl p-5 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-300 to-amber-200 text-slate-950 flex items-center justify-center">
            <QrCode className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs text-rose-200 font-semibold uppercase tracking-wider">
              Smart QR Table Ordering · {data.branch.name}
            </div>
            <h1 className="text-xl font-bold text-white">
              {data.restaurant.name} — Table {data.table.tableNumber}
            </h1>
          </div>
        </div>
        <Link href="/customer" className="glass-btn-subtle px-4 py-2 rounded-xl text-xs">
          Full Website
        </Link>
      </header>

      {placedOrder ? (
        <div className="glass-panel rounded-3xl p-8 text-center max-w-lg mx-auto space-y-4">
          <CheckCircle2 className="w-14 h-14 text-emerald-300 mx-auto" />
          <h2 className="text-2xl font-bold text-white">Order Sent to Kitchen!</h2>
          <p className="text-sm text-slate-300">
            Order <span className="text-amber-200 font-bold">{placedOrder.orderNumber}</span> for Table{' '}
            {data.table.tableNumber} is now queued on our Kitchen Display System.
          </p>
          <button onClick={() => setPlacedOrder(null)} className="glass-btn-primary px-6 py-2.5 rounded-xl text-sm">
            Order More Dishes
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {data.menuItems.map((m: any) => (
              <div key={m.id} className="glass-card rounded-3xl p-4 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between gap-2 mb-1">
                    <h3 className="font-bold text-sm text-white">{m.name}</h3>
                    <span className="text-amber-200 text-xs font-bold">{formatINR(m.effectivePrice)}</span>
                  </div>
                  <p className="text-xs text-slate-300 mb-3">{m.description}</p>
                </div>
                <button onClick={() => add(m)} className="glass-btn-primary py-2 rounded-xl text-xs flex items-center justify-center gap-1">
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={placeQrOrder} className="lg:col-span-5 glass-panel rounded-3xl p-5 space-y-3 sticky top-6">
            <h2 className="font-bold text-white flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-rose-300" /> Table {data.table.tableNumber} Cart
            </h2>
            {cart.map((c) => (
              <div key={c.item.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-white/5">
                <span className="text-white">{c.item.name}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCart((p) =>
                        p.map((x) => (x.item.id === c.item.id ? { ...x, qty: x.qty - 1 } : x)).filter((x) => x.qty > 0),
                      )
                    }
                    className="glass-btn-subtle p-1 rounded"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span>{c.qty}</span>
                  <button type="button" onClick={() => add(c.item)} className="glass-btn-subtle p-1 rounded">
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
            <input
              required
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Your Name"
              className="glass-input w-full rounded-xl px-3.5 py-2 text-xs"
            />
            <input
              required
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              placeholder="Phone for WhatsApp Bill"
              className="glass-input w-full rounded-xl px-3.5 py-2 text-xs"
            />
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="glass-input w-full rounded-xl px-3 py-2 text-xs"
            >
              <option value="UPI">Instant UPI Pay</option>
              <option value="CARD">Card Payment</option>
              <option value="PAY_AT_COUNTER">Pay Later at Table / Counter</option>
            </select>
            <div className="flex justify-between font-bold text-white text-sm pt-2 border-t border-white/15">
              <span className="flex items-center gap-1">
                <Sparkles className="w-4 h-4 text-amber-300" /> Total (incl. GST)
              </span>
              <span className="text-amber-200">{formatINR(totalWithGst)}</span>
            </div>
            <button
              type="submit"
              disabled={cart.length === 0}
              className="glass-btn-primary w-full py-3 rounded-xl text-sm disabled:opacity-40"
            >
              Place Table QR Order
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
