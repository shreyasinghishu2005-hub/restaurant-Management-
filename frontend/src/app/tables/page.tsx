'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { QrCode, ArrowRightLeft, Combine, UserCheck, Plus, CalendarClock } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatINR } from '@/lib/api';

const STATUS_BADGE: Record<string, string> = {
  AVAILABLE: 'bg-emerald-400/20 border-emerald-300/40 text-emerald-100',
  OCCUPIED: 'bg-amber-400/20 border-amber-300/40 text-amber-100',
  RESERVED: 'bg-violet-400/20 border-violet-300/40 text-violet-100',
  WAITING_FOR_ORDER: 'bg-cyan-400/20 border-cyan-300/40 text-cyan-100',
  FOOD_PREPARING: 'bg-orange-400/20 border-orange-300/40 text-orange-100',
  BILLING_PENDING: 'bg-rose-400/20 border-rose-300/40 text-rose-100',
  CLEANING: 'bg-slate-400/20 border-slate-300/40 text-slate-100',
};

export default function TablesPage() {
  const [tables, setTables] = useState<any[]>([]);
  const [reservations, setReservations] = useState<any[]>([]);
  const [qrModal, setQrModal] = useState<any>(null);
  const [newTable, setNewTable] = useState({ tableNumber: '', seatingCapacity: 4, zone: 'MAIN_HALL' });
  const [transfer, setTransfer] = useState({ fromTableId: '', toTableId: '' });
  const [merge, setMerge] = useState({ primaryTableId: '', secondaryTableId: '' });
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [t, r] = await Promise.all([apiFetch('/tables'), apiFetch('/tables/reservations/list')]);
    setTables(t);
    setReservations(r);
  };

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  const addTable = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/tables', { method: 'POST', body: JSON.stringify(newTable) });
    setNewTable({ tableNumber: '', seatingCapacity: 4, zone: 'MAIN_HALL' });
    load();
  };

  const setStatus = async (id: string, status: string) => {
    await apiFetch(`/tables/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    load();
  };

  const checkIn = async (id: string) => {
    const customerName = window.prompt('Guest name for check-in:', 'Walk-in Guest');
    if (!customerName) return;
    await apiFetch(`/tables/${id}/checkin`, { method: 'POST', body: JSON.stringify({ customerName }) });
    load();
  };

  const openQr = async (id: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:3000';
    const data = await apiFetch(`/tables/${id}/qr?origin=${encodeURIComponent(origin)}`);
    setQrModal(data);
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/tables/transfer', { method: 'POST', body: JSON.stringify(transfer) });
      setMsg(res.message);
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  const handleMerge = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch('/tables/merge', { method: 'POST', body: JSON.stringify(merge) });
      setMsg(res.message);
      load();
    } catch (err: any) {
      setMsg(err.message);
    }
  };

  return (
    <AppShell
      title="Floor Plan & Table Management"
      subtitle="All 7 real-time table statuses · Reservations · Guest check-in · Transfer & Merge · Table QR Smart Ordering"
    >
      {msg && (
        <div className="glass-panel rounded-2xl px-4 py-3 mb-4 text-xs text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline">Dismiss</button>
        </div>
      )}

      {/* Operations Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <form onSubmit={addTable} className="glass-panel rounded-3xl p-4 flex flex-wrap gap-2 items-center">
          <input
            required
            placeholder="Table # (T9)"
            value={newTable.tableNumber}
            onChange={(e) => setNewTable({ ...newTable, tableNumber: e.target.value })}
            className="glass-input rounded-xl px-3 py-1.5 text-xs w-24"
          />
          <input
            type="number"
            min={1}
            value={newTable.seatingCapacity}
            onChange={(e) => setNewTable({ ...newTable, seatingCapacity: Number(e.target.value) })}
            className="glass-input rounded-xl px-3 py-1.5 text-xs w-16"
          />
          <select
            value={newTable.zone}
            onChange={(e) => setNewTable({ ...newTable, zone: e.target.value })}
            className="glass-input rounded-xl px-3 py-1.5 text-xs flex-1"
          >
            <option value="MAIN_HALL">Main Hall</option>
            <option value="GARDEN_PATIO">Garden Patio</option>
            <option value="WINDOW_FLORAL">Window Floral</option>
            <option value="PRIVATE_LOUNGE">Private Lounge</option>
          </select>
          <button className="glass-btn-primary px-3 py-1.5 rounded-xl text-xs inline-flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </form>

        <form onSubmit={handleTransfer} className="glass-panel rounded-3xl p-4 flex flex-wrap gap-2 items-center">
          <ArrowRightLeft className="w-4 h-4 text-amber-200" />
          <select value={transfer.fromTableId} onChange={(e) => setTransfer({ ...transfer, fromTableId: e.target.value })} className="glass-input rounded-xl px-2.5 py-1.5 text-xs flex-1">
            <option value="">From Table</option>
            {tables.map((t) => (
              <option key={t.id} value={t.id}>{t.tableNumber}</option>
            ))}
          </select>
          <select value={transfer.toTableId} onChange={(e) => setTransfer({ ...transfer, toTableId: e.target.value })} className="glass-input rounded-xl px-2.5 py-1.5 text-xs flex-1">
            <option value="">To Available</option>
            {tables.filter((t) => t.status === 'AVAILABLE').map((t) => (
              <option key={t.id} value={t.id}>{t.tableNumber}</option>
            ))}
          </select>
          <button className="glass-btn-subtle px-3 py-1.5 rounded-xl text-xs font-semibold">Transfer</button>
        </form>

        <form onSubmit={handleMerge} className="glass-panel rounded-3xl p-4 flex flex-wrap gap-2 items-center">
          <Combine className="w-4 h-4 text-rose-200" />
          <select value={merge.primaryTableId} onChange={(e) => setMerge({ ...merge, primaryTableId: e.target.value })} className="glass-input rounded-xl px-2.5 py-1.5 text-xs flex-1">
            <option value="">Primary</option>
            {tables.map((t) => (
              <option key={t.id} value={t.id}>{t.tableNumber}</option>
            ))}
          </select>
          <select value={merge.secondaryTableId} onChange={(e) => setMerge({ ...merge, secondaryTableId: e.target.value })} className="glass-input rounded-xl px-2.5 py-1.5 text-xs flex-1">
            <option value="">Merge Table</option>
            {tables.map((t) => (
              <option key={t.id} value={t.id}>{t.tableNumber}</option>
            ))}
          </select>
          <button className="glass-btn-subtle px-3 py-1.5 rounded-xl text-xs font-semibold">Merge</button>
        </form>
      </div>

      {/* Floor Plan Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {tables.map((t) => (
          <div key={t.id} className="glass-card rounded-3xl p-5 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xl font-black text-white">{t.tableNumber}</span>
                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${STATUS_BADGE[t.status] || ''}`}>
                  {t.status.replace(/_/g, ' ')}
                </span>
              </div>
              <div className="text-xs text-slate-300 space-y-1">
                <div>Seats: {t.seatingCapacity} · {t.zone.replace(/_/g, ' ')}</div>
                <div>Guest: <span className="text-white font-medium">{t.currentCustomerName || '—'}</span></div>
                <div>Waiter: {t.assignedWaiterName || 'Unassigned'}</div>
                <div>Current Bill: <span className="text-amber-200 font-bold">{formatINR(t.totalBill)}</span></div>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t border-white/10">
              <div className="flex gap-1.5">
                <button onClick={() => checkIn(t.id)} className="flex-1 glass-btn-subtle py-1.5 rounded-xl text-[11px] inline-flex items-center justify-center gap-1">
                  <UserCheck className="w-3.5 h-3.5 text-emerald-300" /> Check-In
                </button>
                <button onClick={() => openQr(t.id)} className="flex-1 glass-btn-primary py-1.5 rounded-xl text-[11px] inline-flex items-center justify-center gap-1">
                  <QrCode className="w-3.5 h-3.5" /> QR Code
                </button>
              </div>
              <select
                value={t.status}
                onChange={(e) => setStatus(t.id, e.target.value)}
                className="glass-input w-full rounded-xl px-2.5 py-1.5 text-[11px]"
              >
                {Object.keys(STATUS_BADGE).map((st) => (
                  <option key={st} value={st}>
                    Set: {st}
                  </option>
                ))}
              </select>
            </div>
          </div>
        ))}
      </div>

      {/* Upcoming Reservations */}
      <div className="glass-panel rounded-3xl p-5">
        <h2 className="font-bold text-white flex items-center gap-2 mb-3">
          <CalendarClock className="w-5 h-5 text-violet-300" /> Table Reservations
        </h2>
        {reservations.length === 0 ? (
          <p className="text-xs text-slate-300">No upcoming reservations.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {reservations.map((r) => (
              <div key={r.id} className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-xs">
                <div className="font-bold text-white">{r.customerName} ({r.partySize} guests)</div>
                <div className="text-slate-300">{r.customerPhone} · {new Date(r.reservedAt).toLocaleString()}</div>
                <div className="text-amber-200 mt-1">Status: {r.status}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {qrModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl p-6 max-w-sm w-full text-center space-y-4">
            <h3 className="text-lg font-bold text-white">
              Table {qrModal.tableNumber} Smart QR
            </h3>
            <p className="text-xs text-slate-300">{qrModal.branchName}</p>
            <div className="bg-white p-4 rounded-2xl inline-block mx-auto">
              <img src={qrModal.dataUrl} alt={`QR Table ${qrModal.tableNumber}`} className="w-48 h-48" />
            </div>
            <div className="flex flex-col gap-2">
              <Link
                href={`/order/qr/${qrModal.url.split('/order/qr/')[1]}`}
                className="glass-btn-primary py-2.5 rounded-xl text-xs font-bold"
              >
                Open QR Ordering Flow Now →
              </Link>
              <button onClick={() => setQrModal(null)} className="glass-btn-subtle py-2 rounded-xl text-xs">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
