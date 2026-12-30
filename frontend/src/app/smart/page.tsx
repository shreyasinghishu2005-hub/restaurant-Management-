'use client';

import React, { useEffect, useState } from 'react';
import { Sparkles, MessageCircle, Send, ShoppingCart } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatINR } from '@/lib/api';

export default function SmartAiWhatsappPage() {
  const [forecast, setForecast] = useState<any>(null);
  const [logs, setLogs] = useState<any[]>([]);
  const [waForm, setWaForm] = useState({
    phone: '+91 98999 77881',
    templateName: 'OFFER_CAMPAIGN',
    message: 'Hi Aarav! 🌸 Enjoy 20% off our Floral Botanical Dinner Menu tonight with code BLOOM20 at Petal & Plate.',
  });
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [f, w] = await Promise.all([apiFetch('/smart/forecast'), apiFetch('/smart/whatsapp/logs')]);
    setForecast(f);
    setLogs(w);
  };

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  const sendWa = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/smart/whatsapp/send', { method: 'POST', body: JSON.stringify(waForm) });
    setMsg('WhatsApp automated message dispatched!');
    load();
  };

  return (
    <AppShell
      title="Smart AI Predictions & WhatsApp Automation"
      subtitle="AI 7-day demand forecasting · Recipe BOM raw-material purchase recommendations · Automated WhatsApp confirmations & offers"
    >
      {msg && (
        <div className="glass-panel rounded-2xl px-4 py-3 mb-4 text-xs text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline">Close</button>
        </div>
      )}

      {forecast && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
          <div className="lg:col-span-7 glass-panel rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h2 className="font-bold text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-300" /> AI 7-Day Revenue &amp; Order Forecast
              </h2>
              <span className="text-xs px-3 py-1 rounded-full bg-emerald-400/20 text-emerald-100 font-bold">
                Projected Week: {formatINR(forecast.projectedWeeklyRevenue)}
              </span>
            </div>
            <p className="text-[11px] text-slate-300">Engine: {forecast.modelMethod}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {forecast.next7Days.map((d: any) => (
                <div key={d.date} className="glass-card rounded-2xl p-3 text-xs">
                  <div className="font-bold text-rose-200">{d.dayName} · {d.date.slice(5)}</div>
                  <div className="text-base font-extrabold text-white mt-1">{formatINR(d.predictedRevenue)}</div>
                  <div className="text-slate-300 mt-0.5">~{d.predictedOrders} orders · {d.confidence}% conf.</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-3">
            <h2 className="font-bold text-white flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-emerald-300" /> AI Purchase Recommendations
            </h2>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {forecast.purchaseRecommendations.map((r: any) => (
                <div key={r.ingredientId} className="p-3 rounded-2xl bg-white/5 border border-white/10 text-xs flex justify-between items-center">
                  <div>
                    <div className="font-bold text-white">{r.ingredientName}</div>
                    <div className="text-slate-300">
                      Current: {r.currentStock}{r.unit} · 7d Need: {r.projected7DayNeed}{r.unit}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-amber-200">Buy {r.recommendedBuyQty}{r.unit}</div>
                    <div className="text-[11px] text-rose-200">{formatINR(r.estimatedCost)} · {r.urgency}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* WhatsApp Automation Center */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={sendWa} className="lg:col-span-5 glass-panel rounded-3xl p-6 space-y-3">
          <h2 className="font-bold text-white flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-emerald-300" /> WhatsApp Automation Dispatch
          </h2>
          <input required value={waForm.phone} onChange={(e) => setWaForm({ ...waForm, phone: e.target.value })} placeholder="Customer WhatsApp" className="glass-input w-full rounded-xl px-3.5 py-2 text-xs" />
          <select value={waForm.templateName} onChange={(e) => setWaForm({ ...waForm, templateName: e.target.value })} className="glass-input w-full rounded-xl px-3.5 py-2 text-xs">
            <option value="ORDER_CONFIRMATION">Order Confirmation</option>
            <option value="BILL_RECEIPT">Digital GST Bill</option>
            <option value="OFFER_CAMPAIGN">Seasonal Offer / Coupon</option>
            <option value="FEEDBACK_REQUEST">Feedback Request</option>
          </select>
          <textarea required rows={3} value={waForm.message} onChange={(e) => setWaForm({ ...waForm, message: e.target.value })} className="glass-input w-full rounded-xl px-3.5 py-2 text-xs" />
          <button className="glass-btn-primary w-full py-2.5 rounded-xl text-xs inline-flex items-center justify-center gap-1.5">
            <Send className="w-3.5 h-3.5" /> Send Automated WhatsApp
          </button>
        </form>

        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 space-y-2.5">
          <h2 className="font-bold text-white">WhatsApp Automation Dispatch Log</h2>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {logs.length === 0 ? (
              <p className="text-xs text-slate-300">No WhatsApp messages logged yet. Settle a bill or send a promo!</p>
            ) : (
              logs.map((l) => (
                <div key={l.id} className="p-3 rounded-2xl bg-white/5 text-xs">
                  <div className="flex justify-between font-bold text-emerald-200 mb-1">
                    <span>{l.phone} · {l.templateName}</span>
                    <span>{l.status}</span>
                  </div>
                  <div className="text-slate-200">{l.message}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
