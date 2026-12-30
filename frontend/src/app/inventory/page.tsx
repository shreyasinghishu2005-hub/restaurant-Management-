'use client';

import React, { useEffect, useState } from 'react';
import { AlertTriangle, Plus, ArrowDownUp, Trash2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatINR } from '@/lib/api';

export default function InventoryPage() {
  const [ingredients, setIngredients] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any>({ lowStock: [], expiringSoon: [] });
  const [newIng, setNewIng] = useState({ name: '', unit: 'g', costPerUnit: 0.2, reorderLevel: 1000, initialStock: 2500, expiryDate: '2027-02-15' });
  const [move, setMove] = useState({ ingredientId: '', movementType: 'IN', quantity: 500, reason: 'Manual stock adjustment' });
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [ing, mov, al] = await Promise.all([
      apiFetch('/inventory/ingredients'),
      apiFetch('/inventory/movements'),
      apiFetch('/inventory/alerts'),
    ]);
    setIngredients(ing);
    setMovements(mov);
    setAlerts(al);
    if (ing[0] && !move.ingredientId) setMove((p) => ({ ...p, ingredientId: ing[0].id }));
  };

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  const addIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/inventory/ingredients', { method: 'POST', body: JSON.stringify(newIng) });
    setNewIng({ name: '', unit: 'g', costPerUnit: 0.2, reorderLevel: 1000, initialStock: 2500, expiryDate: '2027-02-15' });
    setMsg('Raw material added to inventory!');
    load();
  };

  const recordMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/inventory/stock-movement', { method: 'POST', body: JSON.stringify(move) });
    setMsg(`Stock movement (${move.movementType}) recorded!`);
    load();
  };

  const logWastage = async (ing: any) => {
    const qty = window.prompt(`Log wastage quantity for ${ing.name} (${ing.unit}):`, '100');
    if (!qty) return;
    await apiFetch('/inventory/wastage', {
      method: 'POST',
      body: JSON.stringify({ ingredientId: ing.id, quantity: Number(qty), reason: 'Kitchen spoilage / prep waste' }),
    });
    setMsg(`Wastage logged for ${ing.name}`);
    load();
  };

  return (
    <AppShell
      title="Inventory & Recipe BOM Stock Control"
      subtitle="Raw materials · Stock-in/out · Automatic recipe BOM deductions · Wastage · Expiry & Low-stock alerts"
    >
      {msg && (
        <div className="glass-panel rounded-2xl px-4 py-3 mb-4 text-xs text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline">Close</button>
        </div>
      )}

      {/* Alerts Strip */}
      {(alerts.lowStock.length > 0 || alerts.expiringSoon.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="glass-panel rounded-3xl p-4 border-rose-300/35">
            <div className="text-xs font-bold text-rose-200 flex items-center gap-1.5 mb-2">
              <AlertTriangle className="w-4 h-4" /> Low Stock Materials ({alerts.lowStock.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {alerts.lowStock.map((i: any) => (
                <span key={i.id} className="text-xs px-3 py-1 rounded-full bg-rose-500/20 text-rose-100">
                  {i.name}: {i.availableStock} {i.unit}
                </span>
              ))}
            </div>
          </div>
          <div className="glass-panel rounded-3xl p-4 border-amber-300/35">
            <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5 mb-2">
              <AlertTriangle className="w-4 h-4" /> Expiring Soon ≤ 7 Days ({alerts.expiringSoon.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {alerts.expiringSoon.map((i: any) => (
                <span key={i.id} className="text-xs px-3 py-1 rounded-full bg-amber-500/20 text-amber-100">
                  {i.name}: {i.expiryDate}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <form onSubmit={addIngredient} className="glass-panel rounded-3xl p-5 space-y-3">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-emerald-300" /> Add Raw Material
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            <input required placeholder="Material Name" value={newIng.name} onChange={(e) => setNewIng({ ...newIng, name: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
            <input required placeholder="Unit (g/ml/pcs)" value={newIng.unit} onChange={(e) => setNewIng({ ...newIng, unit: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
            <input required type="number" step="0.01" placeholder="Cost / Unit" value={newIng.costPerUnit} onChange={(e) => setNewIng({ ...newIng, costPerUnit: Number(e.target.value) })} className="glass-input rounded-xl px-3 py-2" />
            <input required type="number" placeholder="Initial Stock" value={newIng.initialStock} onChange={(e) => setNewIng({ ...newIng, initialStock: Number(e.target.value) })} className="glass-input rounded-xl px-3 py-2" />
            <input required type="number" placeholder="Reorder Level" value={newIng.reorderLevel} onChange={(e) => setNewIng({ ...newIng, reorderLevel: Number(e.target.value) })} className="glass-input rounded-xl px-3 py-2" />
            <input type="date" value={newIng.expiryDate} onChange={(e) => setNewIng({ ...newIng, expiryDate: e.target.value })} className="glass-input rounded-xl px-3 py-2" />
          </div>
          <button className="glass-btn-primary px-4 py-2 rounded-xl text-xs">Save Material</button>
        </form>

        <form onSubmit={recordMovement} className="glass-panel rounded-3xl p-5 space-y-3">
          <h2 className="font-bold text-white text-sm flex items-center gap-1.5">
            <ArrowDownUp className="w-4 h-4 text-amber-300" /> Record Stock-In / Stock-Out
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
            <select value={move.ingredientId} onChange={(e) => setMove({ ...move, ingredientId: e.target.value })} className="glass-input rounded-xl px-3 py-2 col-span-2">
              {ingredients.map((i) => (
                <option key={i.id} value={i.id}>{i.name} ({i.availableStock} {i.unit})</option>
              ))}
            </select>
            <select value={move.movementType} onChange={(e) => setMove({ ...move, movementType: e.target.value })} className="glass-input rounded-xl px-3 py-2">
              <option value="IN">Stock IN</option>
              <option value="OUT">Stock OUT</option>
              <option value="WASTAGE">Wastage</option>
            </select>
            <input type="number" value={move.quantity} onChange={(e) => setMove({ ...move, quantity: Number(e.target.value) })} className="glass-input rounded-xl px-3 py-2" />
            <input value={move.reason} onChange={(e) => setMove({ ...move, reason: e.target.value })} placeholder="Reason" className="glass-input col-span-2 rounded-xl px-3 py-2" />
          </div>
          <button className="glass-btn-primary px-4 py-2 rounded-xl text-xs">Submit Stock Movement</button>
        </form>
      </div>

      {/* Stock Table */}
      <div className="glass-panel rounded-3xl p-5 overflow-x-auto mb-6">
        <h2 className="font-bold text-white mb-3">Live Raw Material Inventory</h2>
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/15 text-slate-300">
              <th className="py-2 pr-4">Material</th>
              <th className="py-2 pr-4">Available Stock</th>
              <th className="py-2 pr-4">Reorder Level</th>
              <th className="py-2 pr-4">Cost / Unit</th>
              <th className="py-2 pr-4">Expiry</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {ingredients.map((i) => (
              <tr key={i.id} className="border-b border-white/10">
                <td className="py-2.5 pr-4 font-bold text-white">{i.name}</td>
                <td className={`py-2.5 pr-4 font-bold ${i.isLowStock ? 'text-rose-300' : 'text-emerald-200'}`}>
                  {i.availableStock} {i.unit}
                </td>
                <td className="py-2.5 pr-4">{i.reorderLevel} {i.unit}</td>
                <td className="py-2.5 pr-4">{formatINR(i.costPerUnit)}</td>
                <td className="py-2.5 pr-4">{i.expiryDate || '—'}</td>
                <td className="py-2.5">
                  <button onClick={() => logWastage(i)} className="glass-btn-subtle px-2.5 py-1 rounded-lg text-rose-200 inline-flex items-center gap-1">
                    <Trash2 className="w-3 h-3" /> Log Wastage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Recent Stock Movements */}
      <div className="glass-panel rounded-3xl p-5">
        <h2 className="font-bold text-white mb-3">Recent Stock Movements (Auto BOM Deductions &amp; Restocks)</h2>
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {movements.slice(0, 20).map((m) => (
            <div key={m.id} className="p-2.5 rounded-xl bg-white/5 flex justify-between text-xs">
              <span>
                <span className={`font-bold mr-2 ${m.movementType === 'IN' ? 'text-emerald-300' : 'text-rose-300'}`}>
                  [{m.movementType}]
                </span>
                {m.ingredient?.name} ({m.quantity} {m.ingredient?.unit}) — {m.reason}
              </span>
              <span className="text-slate-400">{new Date(m.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
