'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Layers, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { apiFetch, formatINR } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function MenuBomPage() {
  const { hasPermission } = useAuth();
  const [categories, setCategories] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [ingredients, setIngredients] = useState<any[]>([]);
  const [catName, setCatName] = useState('');
  const [newItem, setNewItem] = useState({
    categoryId: '',
    name: '',
    description: '',
    price: 250,
    isVeg: true,
    isSeasonal: false,
    isCombo: false,
    station: 'MAIN_KITCHEN',
  });
  const [recipeModal, setRecipeModal] = useState<any>(null);
  const [recipeRows, setRecipeRows] = useState<Array<{ ingredientId: string; quantity: number }>>([]);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [c, m, ing] = await Promise.all([
      apiFetch('/menu/categories'),
      apiFetch('/menu/items'),
      apiFetch('/inventory/ingredients').catch(() => []),
    ]);
    setCategories(c);
    setItems(m);
    setIngredients(ing);
    if (c[0] && !newItem.categoryId) setNewItem((p) => ({ ...p, categoryId: c[0].id }));
  };

  useEffect(() => {
    load().catch((e) => setMsg(e.message));
  }, []);

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/menu/categories', { method: 'POST', body: JSON.stringify({ name: catName }) });
    setCatName('');
    load();
  };

  const addItem = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/menu/items', { method: 'POST', body: JSON.stringify(newItem) });
    setNewItem({ ...newItem, name: '', description: '' });
    setMsg('Menu item added!');
    load();
  };

  const toggleAvail = async (item: any) => {
    await apiFetch(`/menu/items/${item.id}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ isAvailable: !item.isAvailable }),
    });
    load();
  };

  const toggleDynamicPrice = async (item: any) => {
    const nextPrice = window.prompt(
      `Set dynamic surge/happy-hour price for ${item.name} (base ₹${item.price}):`,
      String(item.dynamicPrice || Math.round(item.price * 1.1)),
    );
    if (!nextPrice) return;
    await apiFetch(`/menu/items/${item.id}/dynamic-price`, {
      method: 'PATCH',
      body: JSON.stringify({ isDynamicPricing: !item.isDynamicPricing, dynamicPrice: Number(nextPrice) }),
    });
    load();
  };

  const openRecipe = async (item: any) => {
    const existing = item.recipe?.recipeItems || [];
    setRecipeRows(existing.map((r: any) => ({ ingredientId: r.ingredientId, quantity: r.quantity })));
    setRecipeModal(item);
  };

  const saveRecipe = async () => {
    await apiFetch(`/menu/recipes/${recipeModal.id}`, {
      method: 'PUT',
      body: JSON.stringify({ items: recipeRows }),
    });
    setMsg(`Recipe BOM updated for ${recipeModal.name}! Future orders auto-deduct these quantities.`);
    setRecipeModal(null);
    load();
  };

  return (
    <AppShell
      title="Menu & Recipe BOM Studio"
      subtitle="Categories, Veg/Non-Veg items, combos, seasonal specials, authorized dynamic pricing & automatic ingredient deduction recipes"
    >
      {msg && (
        <div className="glass-panel rounded-2xl px-4 py-3 mb-4 text-xs text-emerald-200 flex justify-between">
          <span>{msg}</span>
          <button onClick={() => setMsg('')} className="underline">Close</button>
        </div>
      )}

      {hasPermission('menu:write') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
          <form onSubmit={addCategory} className="lg:col-span-4 glass-panel rounded-3xl p-5 space-y-3">
            <h2 className="font-bold text-white text-sm">Add Food Category</h2>
            <input
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g. Botanical Mocktails"
              className="glass-input w-full rounded-xl px-3.5 py-2 text-xs"
            />
            <button className="glass-btn-primary w-full py-2 rounded-xl text-xs">Create Category</button>
          </form>

          <form onSubmit={addItem} className="lg:col-span-8 glass-panel rounded-3xl p-5 space-y-3">
            <h2 className="font-bold text-white text-sm">Add Food Item</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={newItem.categoryId}
                onChange={(e) => setNewItem({ ...newItem, categoryId: e.target.value })}
                className="glass-input rounded-xl px-3 py-2 text-xs"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input
                required
                placeholder="Dish Name"
                value={newItem.name}
                onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                className="glass-input rounded-xl px-3 py-2 text-xs"
              />
              <input
                required
                type="number"
                placeholder="Price (INR)"
                value={newItem.price}
                onChange={(e) => setNewItem({ ...newItem, price: Number(e.target.value) })}
                className="glass-input rounded-xl px-3 py-2 text-xs"
              />
              <select
                value={newItem.station}
                onChange={(e) => setNewItem({ ...newItem, station: e.target.value })}
                className="glass-input rounded-xl px-3 py-2 text-xs"
              >
                <option value="MAIN_KITCHEN">Main Kitchen</option>
                <option value="CHINESE">Chinese Section</option>
                <option value="PIZZA">Pizza Section</option>
                <option value="BEVERAGE">Beverage Counter</option>
                <option value="DESSERT">Dessert Section</option>
              </select>
              <input
                placeholder="Short Description"
                value={newItem.description}
                onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                className="glass-input sm:col-span-2 rounded-xl px-3 py-2 text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex gap-4 text-xs text-slate-200">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={newItem.isVeg} onChange={(e) => setNewItem({ ...newItem, isVeg: e.target.checked })} />
                  Veg
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={newItem.isSeasonal} onChange={(e) => setNewItem({ ...newItem, isSeasonal: e.target.checked })} />
                  Seasonal
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={newItem.isCombo} onChange={(e) => setNewItem({ ...newItem, isCombo: e.target.checked })} />
                  Combo Offer
                </label>
              </div>
              <button className="glass-btn-primary px-5 py-2 rounded-xl text-xs inline-flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5" /> Add Menu Item
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((item) => (
          <div key={item.id} className="glass-card rounded-3xl p-5 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex justify-between items-start gap-2 mb-1">
                <div className="font-bold text-white flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-sm ${item.isVeg ? 'bg-emerald-400' : 'bg-rose-500'}`} />
                  {item.name}
                </div>
                <span className="font-extrabold text-amber-200 text-sm">
                  {formatINR(item.effectivePrice)}
                </span>
              </div>
              <div className="text-[11px] text-rose-200 mb-2">
                {item.category?.name} · {item.station} {item.isDynamicPricing ? '· Dynamic Price Active' : ''}
              </div>
              <p className="text-xs text-slate-300 mb-3">{item.description}</p>
              {item.recipe?.recipeItems?.length > 0 && (
                <div className="p-2.5 rounded-xl bg-white/5 text-[11px] text-slate-300">
                  <span className="font-semibold text-emerald-200">Recipe BOM: </span>
                  {item.recipe.recipeItems.map((ri: any) => `${ri.ingredient.name} ${ri.quantity}${ri.ingredient.unit}`).join(', ')}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
              <button onClick={() => toggleAvail(item)} className="glass-btn-subtle px-3 py-1.5 rounded-xl text-[11px]">
                {item.isAvailable ? 'Available ✓' : 'Out of Stock'}
              </button>
              {hasPermission('menu:dynamic_pricing') && (
                <button onClick={() => toggleDynamicPrice(item)} className="glass-btn-subtle px-3 py-1.5 rounded-xl text-[11px] inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-amber-300" /> Dynamic Price
                </button>
              )}
              {hasPermission('menu:write') && (
                <button onClick={() => openRecipe(item)} className="glass-btn-primary px-3 py-1.5 rounded-xl text-[11px] inline-flex items-center gap-1">
                  <Layers className="w-3 h-3" /> Recipe BOM
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {recipeModal && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-panel rounded-3xl p-6 max-w-lg w-full space-y-4">
            <h3 className="text-lg font-bold text-white">Recipe BOM — {recipeModal.name}</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {recipeRows.map((row, idx) => (
                <div key={idx} className="flex gap-2">
                  <select
                    value={row.ingredientId}
                    onChange={(e) => {
                      const copy = [...recipeRows];
                      copy[idx].ingredientId = e.target.value;
                      setRecipeRows(copy);
                    }}
                    className="glass-input flex-1 rounded-xl px-3 py-2 text-xs"
                  >
                    {ingredients.map((ing) => (
                      <option key={ing.id} value={ing.id}>
                        {ing.name} ({ing.unit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={row.quantity}
                    onChange={(e) => {
                      const copy = [...recipeRows];
                      copy[idx].quantity = Number(e.target.value);
                      setRecipeRows(copy);
                    }}
                    className="glass-input w-24 rounded-xl px-3 py-2 text-xs"
                  />
                </div>
              ))}
            </div>
            <button
              onClick={() =>
                ingredients[0] && setRecipeRows([...recipeRows, { ingredientId: ingredients[0].id, quantity: 50 }])
              }
              className="glass-btn-subtle px-4 py-1.5 rounded-xl text-xs"
            >
              + Add Ingredient Row
            </button>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setRecipeModal(null)} className="glass-btn-subtle px-4 py-2 rounded-xl text-xs">
                Cancel
              </button>
              <button onClick={saveRecipe} className="glass-btn-primary px-5 py-2 rounded-xl text-xs">
                Save BOM
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
