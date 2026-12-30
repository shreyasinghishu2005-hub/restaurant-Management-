'use client';

import React, { useEffect, useState } from 'react';
import { Printer, Scissors, GitMerge, XCircle, Plus, Tag } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatINR } from '@/lib/api';

const STATUS_TABS = ['ALL', 'NEW', 'ACCEPTED', 'SENT_TO_KOT', 'PREPARING', 'READY_TO_SERVE', 'COMPLETED', 'CANCELLED'];

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [menu, setMenu] = useState<any[]>([]);
  const [tables, setTables] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [msg, setMsg] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newOrder, setNewOrder] = useState({
    orderType: 'DINE_IN',
    tableId: '',
    customerName: '',
    customerPhone: '',
    deliveryAddress: '',
    notes: '',
    menuItemId: '',
    quantity: 1,
    specialInstructions: '',
  });
  const [mergePair, setMergePair] = useState({ primaryOrderId: '', secondaryOrderId: '' });

  const load = async () => {
    const [o, m, t] = await Promise.all([
      apiFetch(`/orders?status=${statusFilter}`),
      apiFetch('/menu/items'),
      apiFetch('/tables'),
    ]);
    setOrders(o);
    setMenu(m);
    setTables(t);
    if (m[0] && !newOrder.menuItemId) {
      setNewOrder((prev) => ({ ...prev, menuItemId: m[0].id }));
    }
  };

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, [statusFilter]);

  const advanceStatus = async (id: string, status: string) => {
    await apiFetch(`/orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    setMsg(`Order transitioned to ${status}`);
    load();
  };

  const cancelOrder = async (id: string) => {
    const reason = window.prompt('Enter cancellation reason:', 'Customer changed order');
    if (!reason) return;
    await apiFetch(`/orders/${id}/cancel`, { method: 'POST', body: JSON.stringify({ cancelReason: reason }) });
    setMsg('Order cancelled with audit trail');
    load();
  };

  const applyDiscount = async (id: string) => {
    const val = window.prompt('Discount amount in INR:', '50');
    if (!val) return;
    await apiFetch(`/orders/${id}/discount`, {
      method: 'PATCH',
      body: JSON.stringify({ discountAmount: Number(val), discountReason: 'Manager Goodwill' }),
    });
    load();
  };

  const reprint = async (id: string, docType: 'KOT' | 'BILL') => {
    const res = await apiFetch(`/orders/${id}/reprint`, { method: 'POST', body: JSON.stringify({ docType }) });
    setMsg(res.message);
    load();
  };

  const splitFirstItem = async (order: any) => {
    if (!order.items || order.items.length < 2) {
      setMsg('Order needs at least 2 items to split.');
      return;
    }
    await apiFetch('/orders/split', {
      method: 'POST',
      body: JSON.stringify({ orderId: order.id, itemIds: [order.items[0].id] }),
    });
    setMsg(`Split item "${order.items[0].itemName}" into new linked order!`);
    load();
  };

  const handleMerge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mergePair.primaryOrderId || !mergePair.secondaryOrderId) return;
    await apiFetch('/orders/merge', { method: 'POST', body: JSON.stringify(mergePair) });
    setMsg('Orders merged cleanly');
    setMergePair({ primaryOrderId: '', secondaryOrderId: '' });
    load();
  };

  const createOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/orders', {
      method: 'POST',
      body: JSON.stringify({
        orderType: newOrder.orderType,
        tableId: newOrder.tableId || undefined,
        customerName: newOrder.customerName || 'Walk-in Guest',
        customerPhone: newOrder.customerPhone || undefined,
        deliveryAddress: newOrder.deliveryAddress || undefined,
        notes: newOrder.notes,
        sendToKitchenImmediately: true,
        items: [
          {
            menuItemId: newOrder.menuItemId,
            quantity: newOrder.quantity,
            specialInstructions: newOrder.specialInstructions,
          },
        ],
      }),
    });
    setShowCreate(false);
    setMsg('New order created & routed to Kitchen KDS!');
    load();
  };

  return (
    <AppShell
      title="Order Management Hub"
      subtitle="Dine-in · Takeaway · Home Delivery · Online · QR Ordering — Split, Merge, Discounts, KOT & Bill Reprints"
    >
      {msg && (
        <div className="glass-panel rounded-2xl px-4 py-3 mb-4 text-xs text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline">Close</button>
        </div>
      )}

      <div className="glass-panel rounded-3xl p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                statusFilter === st ? 'glass-btn-primary' : 'glass-btn-subtle'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <button onClick={() => setShowCreate(true)} className="glass-btn-primary px-4 py-2 rounded-xl text-xs inline-flex items-center gap-1.5">
          <Plus className="w-4 h-4" /> New Order
        </button>
      </div>

      {/* Merge Orders Quick Bar */}
      <form onSubmit={handleMerge} className="glass-panel rounded-2xl p-3.5 mb-5 flex flex-wrap items-center gap-3 text-xs">
        <span className="font-semibold text-amber-200 flex items-center gap-1">
          <GitMerge className="w-4 h-4" /> Merge Two Open Orders:
        </span>
        <select
          value={mergePair.primaryOrderId}
          onChange={(e) => setMergePair({ ...mergePair, primaryOrderId: e.target.value })}
          className="glass-input rounded-xl px-3 py-1.5"
        >
          <option value="">Primary Order</option>
          {orders.filter((o) => o.status !== 'CANCELLED' && o.status !== 'COMPLETED').map((o) => (
            <option key={o.id} value={o.id}>
              {o.orderNumber} ({o.customerName || 'Guest'})
            </option>
          ))}
        </select>
        <select
          value={mergePair.secondaryOrderId}
          onChange={(e) => setMergePair({ ...mergePair, secondaryOrderId: e.target.value })}
          className="glass-input rounded-xl px-3 py-1.5"
        >
          <option value="">Secondary Order to Fold In</option>
          {orders.filter((o) => o.status !== 'CANCELLED' && o.status !== 'COMPLETED').map((o) => (
            <option key={o.id} value={o.id}>
              {o.orderNumber} ({o.customerName || 'Guest'})
            </option>
          ))}
        </select>
        <button className="glass-btn-subtle px-4 py-1.5 rounded-xl font-semibold">Merge Orders</button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {orders.map((o) => (
          <div key={o.id} className="glass-card rounded-3xl p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white text-base">{o.orderNumber}</span>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white/10 text-rose-200">{o.orderType}</span>
                  {o.table && (
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200">
                      Table {o.table.tableNumber}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  {o.customerName || 'Walk-in'} · Pay: {o.paymentStatus} · Reprints: {o.reprintCount}
                </div>
              </div>
              <div className="text-right">
                <div className="font-extrabold text-amber-200 text-base">{formatINR(o.totalAmount)}</div>
                <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-amber-300/20 text-amber-100 font-bold">
                  {o.status}
                </span>
              </div>
            </div>

            <div className="space-y-1 border-y border-white/10 py-2.5 text-xs">
              {o.items?.map((item: any) => (
                <div key={item.id} className="flex justify-between text-slate-200">
                  <span>
                    {item.quantity} × {item.itemName}{' '}
                    {item.specialInstructions && <em className="text-rose-200">({item.specialInstructions})</em>}
                  </span>
                  <span>{formatINR(item.totalPrice)}</span>
                </div>
              ))}
              {o.cancelReason && <div className="text-rose-300 text-[11px]">Cancelled: {o.cancelReason}</div>}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {o.status === 'NEW' && (
                <button onClick={() => advanceStatus(o.id, 'SENT_TO_KOT')} className="glass-btn-primary px-3 py-1.5 rounded-xl text-[11px]">
                  Accept &amp; Send KOT
                </button>
              )}
              {['ACCEPTED', 'SENT_TO_KOT'].includes(o.status) && (
                <button onClick={() => advanceStatus(o.id, 'PREPARING')} className="glass-btn-primary px-3 py-1.5 rounded-xl text-[11px]">
                  Mark Preparing
                </button>
              )}
              {o.status === 'PREPARING' && (
                <button onClick={() => advanceStatus(o.id, 'READY_TO_SERVE')} className="glass-btn-primary px-3 py-1.5 rounded-xl text-[11px]">
                  Ready to Serve
                </button>
              )}
              {o.status === 'READY_TO_SERVE' && (
                <button onClick={() => advanceStatus(o.id, 'COMPLETED')} className="glass-btn-primary px-3 py-1.5 rounded-xl text-[11px]">
                  Complete Order
                </button>
              )}
              <button onClick={() => applyDiscount(o.id)} className="glass-btn-subtle px-2.5 py-1.5 rounded-xl text-[11px] inline-flex items-center gap-1">
                <Tag className="w-3 h-3" /> Discount
              </button>
              <button onClick={() => splitFirstItem(o)} className="glass-btn-subtle px-2.5 py-1.5 rounded-xl text-[11px] inline-flex items-center gap-1">
                <Scissors className="w-3 h-3" /> Split
              </button>
              <button onClick={() => reprint(o.id, 'KOT')} className="glass-btn-subtle px-2.5 py-1.5 rounded-xl text-[11px] inline-flex items-center gap-1">
                <Printer className="w-3 h-3" /> KOT
              </button>
              <button onClick={() => reprint(o.id, 'BILL')} className="glass-btn-subtle px-2.5 py-1.5 rounded-xl text-[11px] inline-flex items-center gap-1">
                <Printer className="w-3 h-3" /> Bill
              </button>
              {o.status !== 'CANCELLED' && o.status !== 'COMPLETED' && (
                <button onClick={() => cancelOrder(o.id)} className="glass-btn-subtle px-2.5 py-1.5 rounded-xl text-[11px] text-rose-200 inline-flex items-center gap-1">
                  <XCircle className="w-3 h-3" /> Cancel
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={createOrder} className="glass-panel rounded-3xl p-6 max-w-md w-full space-y-3">
            <h3 className="text-lg font-bold text-white">Create Order &amp; Send KOT</h3>
            <select
              value={newOrder.orderType}
              onChange={(e) => setNewOrder({ ...newOrder, orderType: e.target.value })}
              className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
            >
              <option value="DINE_IN">Dine-in</option>
              <option value="TAKEAWAY">Takeaway</option>
              <option value="HOME_DELIVERY">Home Delivery</option>
              <option value="ONLINE">Online</option>
              <option value="QR_ORDERING">QR Ordering</option>
            </select>
            {newOrder.orderType === 'DINE_IN' && (
              <select
                value={newOrder.tableId}
                onChange={(e) => setNewOrder({ ...newOrder, tableId: e.target.value })}
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              >
                <option value="">Select Table (optional)</option>
                {tables.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.tableNumber} ({t.status})
                  </option>
                ))}
              </select>
            )}
            <input
              placeholder="Customer Name"
              value={newOrder.customerName}
              onChange={(e) => setNewOrder({ ...newOrder, customerName: e.target.value })}
              className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
            {newOrder.orderType === 'HOME_DELIVERY' && (
              <input
                placeholder="Delivery Address"
                value={newOrder.deliveryAddress}
                onChange={(e) => setNewOrder({ ...newOrder, deliveryAddress: e.target.value })}
                className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
              />
            )}
            <div className="grid grid-cols-3 gap-2">
              <select
                value={newOrder.menuItemId}
                onChange={(e) => setNewOrder({ ...newOrder, menuItemId: e.target.value })}
                className="glass-input col-span-2 rounded-xl px-3 py-2 text-sm"
              >
                {menu.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({formatINR(m.effectivePrice)})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={newOrder.quantity}
                onChange={(e) => setNewOrder({ ...newOrder, quantity: Number(e.target.value) })}
                className="glass-input rounded-xl px-3 py-2 text-sm"
              />
            </div>
            <input
              placeholder="Special Kitchen Instructions (e.g. No Onion, Spicy)"
              value={newOrder.specialInstructions}
              onChange={(e) => setNewOrder({ ...newOrder, specialInstructions: e.target.value })}
              className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
            <div className="flex gap-2 justify-end pt-2">
              <button type="button" onClick={() => setShowCreate(false)} className="glass-btn-subtle px-4 py-2 rounded-xl text-xs">
                Cancel
              </button>
              <button className="glass-btn-primary px-5 py-2 rounded-xl text-xs">Create &amp; Fire KOT</button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
