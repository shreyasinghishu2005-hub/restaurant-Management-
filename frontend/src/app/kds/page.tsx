'use client';

import React, { useEffect, useState } from 'react';
import { ChefHat, Flame, CheckCircle2, Timer } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch } from '@/lib/api';

const STATIONS = ['ALL', 'MAIN_KITCHEN', 'CHINESE', 'PIZZA', 'BEVERAGE', 'DESSERT'];

export default function KdsPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [station, setStation] = useState('ALL');
  const [nowMs, setNowMs] = useState(Date.now());
  const [msg, setMsg] = useState('');

  const load = () => {
    apiFetch(`/kds/tickets?station=${station}`)
      .then(setTickets)
      .catch((e) => setMsg(e.message));
  };

  useEffect(() => {
    load();
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    const poll = setInterval(load, 8000);
    return () => {
      clearInterval(timer);
      clearInterval(poll);
    };
  }, [station]);

  const setTicketStatus = async (id: string, status: string) => {
    await apiFetch(`/kds/tickets/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    setMsg(`Ticket marked ${status}${status === 'READY' ? ' — Waiter notified automatically!' : ''}`);
    load();
  };

  const setItemStatus = async (ticketId: string, itemId: string, kdsStatus: string) => {
    await apiFetch(`/kds/tickets/${ticketId}/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ kdsStatus }),
    });
    load();
  };

  const elapsedLabel = (createdAt: string) => {
    const sec = Math.max(0, Math.floor((nowMs - new Date(createdAt).getTime()) / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${s.toString().padStart(2, '0')}s`;
  };

  return (
    <AppShell
      title="Kitchen Display System (KDS)"
      subtitle="Live station-routed KOT tickets · Preparation timers · Item-wise prep status · Automatic waiter alerts"
    >
      {msg && (
        <div className="glass-panel rounded-2xl px-4 py-3 mb-4 text-xs text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline">Close</button>
        </div>
      )}

      <div className="glass-panel rounded-3xl p-4 mb-6 flex flex-wrap gap-2">
        {STATIONS.map((s) => (
          <button
            key={s}
            onClick={() => setStation(s)}
            className={`px-4 py-2 rounded-xl text-xs font-bold ${
              station === s ? 'glass-btn-primary' : 'glass-btn-subtle'
            }`}
          >
            {s.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {tickets.map((t) => (
          <div
            key={t.id}
            className={`glass-card rounded-3xl p-5 flex flex-col justify-between space-y-4 ${
              t.status === 'READY' ? 'opacity-70 border-emerald-300/40' : ''
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <div className="text-xs font-bold text-rose-200 flex items-center gap-1.5">
                    <ChefHat className="w-4 h-4" /> {t.station.replace(/_/g, ' ')}
                  </div>
                  <div className="text-lg font-extrabold text-white">{t.ticketNumber}</div>
                  <div className="text-xs text-slate-300">
                    {t.order?.orderNumber} {t.order?.table ? `· Table ${t.order.table.tableNumber}` : `· ${t.order?.orderType}`}
                  </div>
                </div>
                <div className="text-right space-y-1">
                  <span
                    className={`inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                      t.priority === 'HIGH' ? 'bg-rose-400/25 text-rose-100' : 'bg-white/10 text-slate-200'
                    }`}
                  >
                    {t.priority}
                  </span>
                  <div className="text-xs font-mono text-amber-200 flex items-center justify-end gap-1">
                    <Timer className="w-3.5 h-3.5" /> {elapsedLabel(t.createdAt)}
                  </div>
                </div>
              </div>

              <div className="space-y-2 border-y border-white/15 py-3">
                {(t.stationItems?.length ? t.stationItems : t.order?.items || []).map((item: any) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 text-xs p-2 rounded-xl bg-white/5">
                    <div>
                      <div className="font-bold text-white">
                        {item.quantity} × {item.itemName}
                      </div>
                      {item.specialInstructions && (
                        <div className="text-[11px] text-rose-200 italic">Note: {item.specialInstructions}</div>
                      )}
                    </div>
                    <button
                      onClick={() =>
                        setItemStatus(t.id, item.id, item.kdsStatus === 'READY' ? 'PREPARING' : 'READY')
                      }
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold ${
                        item.kdsStatus === 'READY'
                          ? 'bg-emerald-400/25 text-emerald-100'
                          : 'bg-amber-400/20 text-amber-100'
                      }`}
                    >
                      {item.kdsStatus}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              {t.status === 'QUEUED' && (
                <button
                  onClick={() => setTicketStatus(t.id, 'PREPARING')}
                  className="flex-1 glass-btn-subtle py-2.5 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <Flame className="w-4 h-4 text-amber-300" /> Start Fire
                </button>
              )}
              {t.status !== 'READY' && (
                <button
                  onClick={() => setTicketStatus(t.id, 'READY')}
                  className="flex-1 glass-btn-primary py-2.5 rounded-xl text-xs inline-flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" /> Mark Ready
                </button>
              )}
              {t.status === 'READY' && (
                <div className="w-full text-center text-xs font-bold text-emerald-300 py-2">
                  Served / Ready to Pick Up
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </AppShell>
  );
}
