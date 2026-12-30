'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShoppingBag,
  Sparkles,
  CalendarClock,
  Star,
  Gift,
  CheckCircle2,
  Plus,
  Minus,
  Search,
  MapPin,
  ArrowLeft,
  Utensils,
} from 'lucide-react';
import { apiFetch, formatINR } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function CustomerStorefrontPage() {
  const { user } = useAuth();
  const [storefront, setStorefront] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [selectedCat, setSelectedCat] = useState<string>('ALL');
  const [vegOnly, setVegOnly] = useState<boolean>(false);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<Array<{ item: any; qty: number; variant?: string; addons?: any[]; note?: string }>>([]);
  const [orderType, setOrderType] = useState<'ONLINE' | 'TAKEAWAY' | 'HOME_DELIVERY'>('ONLINE');
  const [branchId, setBranchId] = useState('');
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [trackedOrder, setTrackedOrder] = useState<any>(null);
  const [trackInput, setTrackInput] = useState('');
  const [tab, setTab] = useState<'menu' | 'reserve' | 'track' | 'profile'>('menu');
  const [resvForm, setResvForm] = useState({ partySize: 4, reservedAt: '2026-12-30T20:00', notes: '' });
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [statusBanner, setStatusBanner] = useState('');

  useEffect(() => {
    apiFetch('/consumer/storefront', { skipAuth: true }).then((data) => {
      setStorefront(data);
      if (data.restaurant?.branches?.[0]) {
        setBranchId(data.restaurant.branches[0].id);
      }
    });
  }, []);

  useEffect(() => {
    if (user) {
      setCustName(user.name);
      setCustPhone(user.phone || '+91 98999 77881');
      apiFetch('/consumer/profile')
        .then((p) => setProfile(p))
        .catch(() => {});
    }
  }, [user]);

  const addToCart = (item: any) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.item.id === item.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
        return copy;
      }
      return [...prev, { item, qty: 1, variant: item.variants?.[0]?.name, addons: [] }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.item.id === id ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0),
    );
  };

  const subtotal = cart.reduce((s, c) => s + Number(c.item.effectivePrice || c.item.price) * c.qty, 0);
  const taxable = Math.max(0, subtotal - couponDiscount);
  const gst = Number((taxable * 0.05).toFixed(2));
  const grandTotal = Number((taxable + gst).toFixed(2));

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const found = storefront?.coupons?.find((c: any) => c.code === couponCode.trim().toUpperCase());
      if (!found) throw new Error('Coupon code not recognized (Try BLOOM20 or WELCOME100)');
      if (subtotal < found.minOrderAmount) {
        throw new Error(`Minimum subtotal ${formatINR(found.minOrderAmount)} needed`);
      }
      const disc =
        found.discountType === 'PERCENT' ? (subtotal * found.discountValue) / 100 : found.discountValue;
      setCouponDiscount(Number((found.maxDiscount ? Math.min(disc, found.maxDiscount) : disc).toFixed(2)));
      setStatusBanner(`Coupon ${found.code} applied!`);
    } catch (err: any) {
      setStatusBanner(err.message);
    }
  };

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    try {
      const order = await apiFetch('/consumer/orders', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({
          branchId,
          orderType,
          customerName: custName || 'Valued Guest',
          customerPhone: custPhone || '+91 98999 00000',
          deliveryAddress: orderType === 'HOME_DELIVERY' ? deliveryAddress : undefined,
          couponCode: couponDiscount > 0 ? couponCode : undefined,
          paymentMethod,
          items: cart.map((c) => ({
            menuItemId: c.item.id,
            quantity: c.qty,
            variantName: c.variant,
            specialInstructions: c.note,
          })),
        }),
      });
      setTrackedOrder(order);
      setTrackInput(order.orderNumber);
      setCart([]);
      setCouponDiscount(0);
      setTab('track');
      setStatusBanner(`Order ${order.orderNumber} confirmed and sent straight to the kitchen!`);
    } catch (err: any) {
      setStatusBanner(err.message);
    }
  };

  const submitReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/consumer/reservations', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({
          branchId,
          customerName: custName || 'Guest',
          customerPhone: custPhone || '+91 98100 00000',
          partySize: resvForm.partySize,
          reservedAt: resvForm.reservedAt,
          notes: resvForm.notes,
        }),
      });
      setStatusBanner('Table reservation confirmed! We look forward to hosting you.');
    } catch (err: any) {
      setStatusBanner(err.message);
    }
  };

  const lookupTrack = async () => {
    if (!trackInput.trim()) return;
    try {
      const ord = await apiFetch(`/consumer/track/${trackInput.trim()}`, { skipAuth: true });
      setTrackedOrder(ord);
    } catch {
      setStatusBanner('Order number not found');
    }
  };

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setStatusBanner('Please sign in as a Customer to post verified feedback.');
      return;
    }
    await apiFetch('/consumer/feedback', {
      method: 'POST',
      body: JSON.stringify({ rating: 5, comment: feedbackMsg }),
    });
    setFeedbackMsg('');
    setStatusBanner('Thank you for your warm review!');
  };

  const filteredItems = (storefront?.menuItems || []).filter((item: any) => {
    if (selectedCat !== 'ALL' && item.categoryId !== selectedCat) return false;
    if (vegOnly && !item.isVeg) return false;
    if (search && !item.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="min-h-screen px-4 sm:px-8 py-6 pb-44 max-w-7xl mx-auto">
      {/* Top Consumer Glass Header */}
      <header className="glass-panel rounded-3xl px-6 py-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/" className="glass-btn-subtle p-2.5 rounded-xl">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold text-white flex items-center gap-2">
              <Utensils className="w-5 h-5 text-rose-300" />
              {storefront?.restaurant?.name || 'Petal & Plate Bistro'}
            </h1>
            <p className="text-xs text-slate-300 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-emerald-300" />
              {storefront?.restaurant?.address || 'Botanical Fine Dining & Smart Ordering'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'menu', label: 'Menu & Order' },
            { id: 'reserve', label: 'Book Table' },
            { id: 'track', label: 'Track Order' },
            { id: 'profile', label: 'Loyalty & History' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                tab === t.id ? 'glass-btn-primary' : 'glass-btn-subtle'
              }`}
            >
              {t.label}
            </button>
          ))}
          <Link href="/login" className="glass-btn-subtle px-4 py-2 rounded-xl text-xs">
            {user ? user.name.split(' ')[0] : 'Sign In'}
          </Link>
        </div>
      </header>

      {statusBanner && (
        <div className="glass-panel rounded-2xl px-5 py-3 mb-5 border-emerald-300/40 text-emerald-100 text-sm flex items-center justify-between">
          <span>{statusBanner}</span>
          <button onClick={() => setStatusBanner('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {tab === 'menu' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Menu Catalog */}
          <div className="lg:col-span-8 space-y-5">
            {/* Search & Filters */}
            <div className="glass-panel rounded-3xl p-4 flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Paneer Tikka, Dal Makhani, Cold Coffee..."
                  className="glass-input w-full rounded-xl pl-10 pr-4 py-2 text-sm"
                />
              </div>
              <button
                onClick={() => setVegOnly(!vegOnly)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border ${
                  vegOnly
                    ? 'bg-emerald-400/25 border-emerald-300 text-emerald-100'
                    : 'glass-btn-subtle'
                }`}
              >
                Pure Veg Only
              </button>
              <select
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
                className="glass-input rounded-xl px-3 py-2 text-xs"
              >
                {(storefront?.restaurant?.branches || []).map((b: any) => (
                  <option key={b.id} value={b.id}>
                    Outlet: {b.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Category Pills */}
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedCat('ALL')}
                className={`px-4 py-2 rounded-full text-xs font-semibold ${
                  selectedCat === 'ALL' ? 'glass-btn-primary' : 'glass-btn-subtle'
                }`}
              >
                All Dishes
              </button>
              {(storefront?.categories || []).map((c: any) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCat(c.id)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold ${
                    selectedCat === c.id ? 'glass-btn-primary' : 'glass-btn-subtle'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            {/* Food Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredItems.map((item: any) => (
                <div key={item.id} className="glass-card rounded-3xl p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-3 h-3 rounded-sm border ${
                            item.isVeg ? 'border-emerald-400 bg-emerald-400/70' : 'border-rose-400 bg-rose-500/80'
                          }`}
                          title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                        />
                        <h3 className="font-bold text-white">{item.name}</h3>
                      </div>
                      <span className="font-bold text-amber-200 text-sm">
                        {formatINR(item.effectivePrice || item.price)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed mb-3">{item.description}</p>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-slate-200">
                        {item.category?.name}
                      </span>
                      {item.isCombo && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-200">
                          Combo Offer
                        </span>
                      )}
                      {item.isSeasonal && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-400/20 text-rose-200">
                          Seasonal Special
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => addToCart(item)}
                    className="glass-btn-primary w-full py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
                  >
                    <Plus className="w-4 h-4" /> Add to Plate
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Floating Glass Cart & Checkout */}
          <form onSubmit={placeOrder} className="lg:col-span-4 glass-panel rounded-3xl p-5 space-y-4 sticky top-6">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <h2 className="font-bold text-white flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-rose-300" /> Your Order Plate
              </h2>
              <span className="text-xs px-2.5 py-1 rounded-full bg-white/10 text-amber-200">
                {cart.reduce((s, c) => s + c.qty, 0)} items
              </span>
            </div>

            {cart.length === 0 ? (
              <p className="text-xs text-slate-300 py-6 text-center">
                Select signature dishes from the menu to start your order.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {cart.map((c) => (
                  <div
                    key={c.item.id}
                    className="p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-semibold text-white">{c.item.name}</div>
                      <div className="text-[11px] text-amber-200">
                        {formatINR((c.item.effectivePrice || c.item.price) * c.qty)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateQty(c.item.id, -1)}
                        className="glass-btn-subtle p-1 rounded-lg"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold w-5 text-center">{c.qty}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(c.item.id, 1)}
                        className="glass-btn-subtle p-1 rounded-lg"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-3 gap-1.5">
              {(['ONLINE', 'TAKEAWAY', 'HOME_DELIVERY'] as const).map((ot) => (
                <button
                  type="button"
                  key={ot}
                  onClick={() => setOrderType(ot)}
                  className={`py-2 rounded-xl text-[11px] font-semibold ${
                    orderType === ot ? 'glass-btn-primary' : 'glass-btn-subtle'
                  }`}
                >
                  {ot.replace('_', ' ')}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              <input
                required
                value={custName}
                onChange={(e) => setCustName(e.target.value)}
                placeholder="Your Name"
                className="glass-input w-full rounded-xl px-3.5 py-2 text-xs"
              />
              <input
                required
                value={custPhone}
                onChange={(e) => setCustPhone(e.target.value)}
                placeholder="WhatsApp / Phone (+91...)"
                className="glass-input w-full rounded-xl px-3.5 py-2 text-xs"
              />
              {orderType === 'HOME_DELIVERY' && (
                <input
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Complete Delivery Address"
                  className="glass-input w-full rounded-xl px-3.5 py-2 text-xs"
                />
              )}
              <div className="flex gap-2">
                <input
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  placeholder="Coupon (BLOOM20)"
                  className="glass-input flex-1 rounded-xl px-3 py-2 text-xs uppercase"
                />
                <button type="button" onClick={applyCoupon} className="glass-btn-subtle px-3 py-2 rounded-xl text-xs">
                  Apply
                </button>
              </div>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="glass-input w-full rounded-xl px-3 py-2 text-xs"
              >
                <option value="UPI">Pay via UPI (Instant)</option>
                <option value="CARD">Credit / Debit Card</option>
                <option value="ONLINE">Online Payment Gateway</option>
                <option value="PAY_AT_COUNTER">Pay at Counter / Cash</option>
              </select>
            </div>

            <div className="border-t border-white/15 pt-3 space-y-1 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>Subtotal</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-300">
                  <span>Discount</span>
                  <span>-{formatINR(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-300">
                <span>GST (5%)</span>
                <span>{formatINR(gst)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-white pt-1">
                <span>Total</span>
                <span className="text-amber-200">{formatINR(grandTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={cart.length === 0}
              className="glass-btn-primary w-full py-3 rounded-xl text-sm disabled:opacity-40"
            >
              Confirm &amp; Send to Kitchen
            </button>
          </form>
        </div>
      )}

      {tab === 'reserve' && (
        <form onSubmit={submitReservation} className="glass-panel rounded-3xl p-6 md:p-8 max-w-xl mx-auto space-y-4">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <CalendarClock className="w-6 h-6 text-rose-300" /> Reserve Your Botanical Table
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="Guest Name"
              className="glass-input rounded-xl px-4 py-2.5 text-sm"
            />
            <input
              required
              value={custPhone}
              onChange={(e) => setCustPhone(e.target.value)}
              placeholder="Phone Number"
              className="glass-input rounded-xl px-4 py-2.5 text-sm"
            />
            <input
              type="number"
              min={1}
              max={20}
              value={resvForm.partySize}
              onChange={(e) => setResvForm({ ...resvForm, partySize: Number(e.target.value) })}
              className="glass-input rounded-xl px-4 py-2.5 text-sm"
            />
            <input
              type="datetime-local"
              value={resvForm.reservedAt}
              onChange={(e) => setResvForm({ ...resvForm, reservedAt: e.target.value })}
              className="glass-input rounded-xl px-4 py-2.5 text-sm"
            />
          </div>
          <textarea
            value={resvForm.notes}
            onChange={(e) => setResvForm({ ...resvForm, notes: e.target.value })}
            placeholder="Special celebration, window floral table preference..."
            className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
            rows={3}
          />
          <button className="glass-btn-primary px-6 py-3 rounded-xl text-sm">Confirm Reservation</button>
        </form>
      )}

      {tab === 'track' && (
        <div className="glass-panel rounded-3xl p-6 md:p-8 max-w-2xl mx-auto space-y-5">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300" /> Live Kitchen &amp; Order Tracker
          </h2>
          <div className="flex gap-2">
            <input
              value={trackInput}
              onChange={(e) => setTrackInput(e.target.value)}
              placeholder="Enter Order Number (e.g. ORD-2026-501)"
              className="glass-input flex-1 rounded-xl px-4 py-2.5 text-sm"
            />
            <button onClick={lookupTrack} className="glass-btn-primary px-5 py-2.5 rounded-xl text-sm">
              Track
            </button>
          </div>

          {trackedOrder && (
            <div className="glass-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <div className="font-bold text-white text-lg">{trackedOrder.orderNumber}</div>
                  <div className="text-xs text-slate-300">
                    {trackedOrder.orderType} · {formatINR(trackedOrder.totalAmount)} ({trackedOrder.paymentStatus})
                  </div>
                </div>
                <span className="px-3.5 py-1.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-100 text-xs font-bold">
                  {trackedOrder.status}
                </span>
              </div>
              <div className="space-y-1.5">
                {trackedOrder.items?.map((i: any) => (
                  <div key={i.id} className="flex justify-between text-xs text-slate-200">
                    <span>
                      {i.quantity} × {i.itemName}
                    </span>
                    <span className="text-amber-200">{i.kdsStatus}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Gift className="w-5 h-5 text-rose-300" /> Membership &amp; Loyalty Points
            </h2>
            {profile ? (
              <div className="space-y-3">
                <div className="glass-card rounded-2xl p-4 flex items-center justify-between">
                  <div>
                    <div className="text-xs text-slate-300">Tier: {profile.membershipTier}</div>
                    <div className="text-2xl font-extrabold text-amber-200">{profile.loyaltyPoints} pts</div>
                  </div>
                  <CheckCircle2 className="w-8 h-8 text-emerald-300" />
                </div>
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-slate-300 uppercase">Recent Orders</div>
                  {(profile.orders || []).map((o: any) => (
                    <div key={o.id} className="p-3 rounded-xl bg-white/5 border border-white/10 flex justify-between text-xs">
                      <span>
                        {o.orderNumber} · {o.status}
                      </span>
                      <span className="font-bold text-amber-200">{formatINR(o.totalAmount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-300">
                Sign in via the <Link href="/login" className="text-rose-200 underline">Customer Login</Link> (e.g.
                customer@petalandplate.in) to view your loyalty tier and past orders.
              </p>
            )}
          </div>

          <form onSubmit={submitFeedback} className="glass-panel rounded-3xl p-6 space-y-4">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Star className="w-5 h-5 text-amber-300" /> Share Dining Feedback
            </h2>
            <textarea
              required
              value={feedbackMsg}
              onChange={(e) => setFeedbackMsg(e.target.value)}
              placeholder="Tell us about the dishes, floral presentation, or table service..."
              className="glass-input w-full rounded-2xl p-4 text-sm"
              rows={4}
            />
            <button className="glass-btn-primary px-6 py-2.5 rounded-xl text-sm">Submit 5★ Review</button>
          </form>
        </div>
      )}
    </div>
  );
}
