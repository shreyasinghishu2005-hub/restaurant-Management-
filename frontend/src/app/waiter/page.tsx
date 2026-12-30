'use client';

import React, { useEffect, useState } from 'react';
import { BellRing, Clock, UtensilsCrossed, PlusCircle } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatINR } from '@/lib/api';

export default function WaiterAppPage() {
  const [tables, setTables] = useState<any[]>([]);
  const [menu, setMenu] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [selectedTable, setSelectedTable] = useState<any>(null);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [t, m, n] = await Promise.all([
      apiFetch('/tables'),
      apiFetch('/menu/items'),
      apiFetch('/consumer/notifications'),
    ]);
    setTables(t);
    setMenu(m.filter((x: any) => x.isAvailable));
    setAlerts(n.filter((x: any) => x.type === 'KDS_READY'));
    if (m[0] && !selectedItemId) setSelectedItemId(m[0].id);
  };

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  const clockShift = async (action: 'IN' | 'OUT') => {
    try {
      await apiFetch('/staff/attendance/clock', { method: 'POST', body: JSON.stringify({ action }) });
      setMsg(`Attendance Clock-${action} recorded!`);
    } catch (e: any) {
      setMsg(e.message);
    }
  };

  const placeTableOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTable || !selectedItemId) return;
    await apiFetch('/orders', {
      method: 'POST',
      body: JSON.stringify({
        orderType: 'DINE_IN',
        tableId: selectedTable.id,
        customerName: selectedTable.currentCustomerName || `Table ${selectedTable.tableNumber} Guest`,
        sendToKitchenImmediately: true,
        items: [{ menuItemId: selectedItemId, quantity: qty, specialInstructions: note }],
      }),
    });
    setMsg(`KOT sent to kitchen for Table ${selectedTable.tableNumber}!`);
    setSelectedTable(null);
    setNote('');
    load();
  };

  return (
    <AppShell
      title="Waiter & Captain Service App"
      subtitle="Mobile-ready floor service, instant KDS food-ready alerts & dine-in KOT ordering (RBAC hides payroll & financial P&L)"
    >
      {msg && (
        <div className="glass-panel rounded-2xl px-4 py-3 mb-4 text-xs text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline">Close</button>
        </div>
      )}

      {/* Attendance & KDS Ready Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-6">
        <div className="lg:col-span-8 glass-panel rounded-3xl p-5">
          <h2 className="font-bold text-white flex items-center gap-2 mb-3">
            <BellRing className="w-5 h-5 text-amber-300" /> Kitchen Ready-to-Serve Alerts
          </h2>
          {alerts.length === 0 ? (
            <p className="text-xs text-slate-300">No pending pickup alerts from Kitchen right now.</p>
          ) : (
            <div className="space-y-2">
              {alerts.slice(0, 4).map((a) => (
                <div key={a.id} className="p-3 rounded-2xl bg-emerald-400/15 border border-emerald-300/35 text-xs">
                  <div className="font-bold text-emerald-100">{a.title}</div>
                  <div className="text-emerald-200/90">{a.message}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 glass-panel rounded-3xl p-5 flex flex-col justify-between">
          <div>
            <h2 className="font-bold text-white flex items-center gap-2 mb-1">
              <Clock className="w-5 h-5 text-rose-300" /> My Shift Attendance
            </h2>
            <p className="text-xs text-slate-300">Record your floor shift check-in &amp; check-out.</p>
          </div>
          <div className="flex gap-2 mt-4">
            <button onClick={() => clockShift('IN')} className="flex-1 glass-btn-primary py-2.5 rounded-xl text-xs">
              Clock In
            </button>
            <button onClick={() => clockShift('OUT')} className="flex-1 glass-btn-subtle py-2.5 rounded-xl text-xs">
              Clock Out
            </button>
          </div>
        </div>
      </div>

      {/* Floor Tables */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tables.map((t) => (
          <div key={t.id} className="glass-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xl font-black text-white flex items-center gap-1.5">
                <UtensilsCrossed className="w-4 h-4 text-rose-300" /> {t.tableNumber}
              </span>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-white/10 text-amber-200">{t.status}</span>
            </div>
            <div className="text-xs text-slate-300">
              <div>Seats: {t.seatingCapacity}</div>
              <div>Guest: {t.currentCustomerName || 'Available'}</div>
              <div>Bill: {formatINR(t.totalBill)}</div>
            </div>
            <button
              onClick={() => setSelectedTable(t)}
              className="glass-btn-primary w-full py-2 rounded-xl text-xs inline-flex items-center justify-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" /> Take / Add Order
            </button>
          </div>
        ))}
      </div>

      {selectedTable && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={placeTableOrder} className="glass-panel rounded-3xl p-6 max-w-md w-full space-y-3">
            <h3 className="text-lg font-bold text-white">New KOT Order — Table {selectedTable.tableNumber}</h3>
            <select
              value={selectedItemId}
              onChange={(e) => setSelectedItemId(e.target.value)}
              className="glass-input w-full rounded-xl px-3.5 py-2.5 text-sm"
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
              value={qty}
              onChange={(e) => setQty(Number(e.target.value))}
              className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Chef instructions (less spicy, Jain, etc.)"
              className="glass-input w-full rounded-xl px-3.5 py-2 text-sm"
            />
            <div className="flex gap-2 justify-end pt-2">
              <button type="button" onClick={() => setSelectedTable(null)} className="glass-btn-subtle px-4 py-2 rounded-xl text-xs">
                Cancel
              </button>
              <button className="glass-btn-primary px-5 py-2 rounded-xl text-xs">Send to Kitchen</button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
