'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, UserPlus, LogIn, Sparkles, ArrowLeft } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

const ROLE_PRESETS = [
  { label: 'Owner', email: 'owner@petalandplate.in', role: 'OWNER', route: '/dashboard', desc: 'Full business control, multi-branch, P&L & AI' },
  { label: 'Admin', email: 'admin@petalandplate.in', role: 'ADMIN', route: '/dashboard', desc: 'Full operational & menu/staff management' },
  { label: 'Manager', email: 'manager@petalandplate.in', role: 'MANAGER', route: '/dashboard', desc: 'Orders, floor plan, shifts, inventory & reports' },
  { label: 'Cashier (POS)', email: 'cashier@petalandplate.in', role: 'CASHIER', route: '/pos', desc: 'Billing, GST invoices, split pay & cash tally' },
  { label: 'Waiter / Staff', email: 'waiter@petalandplate.in', role: 'WAITER', route: '/waiter', desc: 'Floor tables, dine-in orders (no salary/P&L access)' },
  { label: 'Chef (KDS)', email: 'chef@petalandplate.in', role: 'CHEF', route: '/kds', desc: 'Kitchen Display System stations & prep timers' },
  { label: 'Inventory Mgr', email: 'inventory@petalandplate.in', role: 'INVENTORY_MANAGER', route: '/inventory', desc: 'Stock movements, wastage, expiry & suppliers' },
  { label: 'Delivery Staff', email: 'delivery@petalandplate.in', role: 'DELIVERY_STAFF', route: '/orders', desc: 'Home delivery order dispatch & updates' },
  { label: 'Customer', email: 'customer@petalandplate.in', role: 'CUSTOMER', route: '/customer', desc: 'Browse menu, order food, loyalty & live tracking' },
  { label: 'SaaS Super Admin', email: 'superadmin@smartrms.io', role: 'SUPER_ADMIN', route: '/super-admin', desc: 'Multi-tenant restaurants, plans & support' },
];

export default function LoginPage() {
  const { login, refreshUser } = useAuth();
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('owner@petalandplate.in');
  const [password, setPassword] = useState('password123');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const loggedUser = await login(email, password);
        const target =
          ROLE_PRESETS.find((r) => loggedUser.roles.includes(r.role))?.route || '/dashboard';
        router.push(target);
      } else {
        const res = await apiFetch('/auth/register-customer', {
          method: 'POST',
          skipAuth: true,
          body: JSON.stringify({ name, email, phone, password, address }),
        });
        localStorage.setItem('smart_rms_token', res.accessToken);
        await refreshUser();
        router.push('/customer');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  const quickLogin = async (preset: (typeof ROLE_PRESETS)[number]) => {
    setError('');
    setBusy(true);
    try {
      await login(preset.email, 'password123');
      router.push(preset.route);
    } catch (err: any) {
      setError(err.message || 'Quick login failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen px-4 py-8 pb-40 max-w-6xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <Link href="/" className="glass-btn-subtle px-4 py-2 rounded-xl text-sm inline-flex items-center gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
        <Link href="/customer" className="glass-btn-subtle px-4 py-2 rounded-xl text-sm">
          Guest Consumer Storefront →
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Login / Register Glass Panel */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-6 md:p-8">
          <div className="flex gap-2 p-1 rounded-2xl bg-black/25 border border-white/10 mb-6">
            <button
              onClick={() => setMode('login')}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                mode === 'login' ? 'glass-btn-primary' : 'text-slate-300 hover:text-white'
              }`}
            >
              <LogIn className="w-4 h-4" /> Staff &amp; User Login
            </button>
            <button
              onClick={() => setMode('register')}
              className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-2 ${
                mode === 'register' ? 'glass-btn-primary' : 'text-slate-300 hover:text-white'
              }`}
            >
              <UserPlus className="w-4 h-4" /> Customer Sign Up
            </button>
          </div>

          <h1 className="text-2xl font-bold text-white mb-1">
            {mode === 'login' ? 'Welcome Back to Petal & Plate' : 'Create Consumer Dining Account'}
          </h1>
          <p className="text-xs text-slate-300 mb-6">
            {mode === 'login'
              ? 'Demo password for all seeded roles is password123.'
              : 'Earn 100 bonus loyalty points immediately upon registration.'}
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/20 border border-rose-300/40 text-rose-100 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Full Name</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Kavya Sharma"
                    className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Phone Number</label>
                  <input
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98..."
                    className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs text-slate-300 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
              />
            </div>

            {mode === 'register' && (
              <div>
                <label className="block text-xs text-slate-300 mb-1">Delivery Address (Optional)</label>
                <input
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Street, Apartment, City"
                  className="glass-input w-full rounded-xl px-4 py-2.5 text-sm"
                />
              </div>
            )}

            <button disabled={busy} className="glass-btn-primary w-full py-3 rounded-xl text-sm">
              {busy ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Register & Earn 100 Pts'}
            </button>
          </form>
        </div>

        {/* One-Click RBAC Role Switcher */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-6 md:p-8">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-rose-300" /> Instant RBAC Role Switcher
              </h2>
              <p className="text-xs text-slate-300 mt-0.5">
                Click any role below to sign in with its real JWT token and verify interface isolation.
              </p>
            </div>
            <Sparkles className="w-5 h-5 text-amber-300" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ROLE_PRESETS.map((preset) => (
              <button
                key={preset.email}
                disabled={busy}
                onClick={() => quickLogin(preset)}
                className="glass-card rounded-2xl p-4 text-left flex flex-col justify-between"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-sm text-white">{preset.label}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-amber-200 border border-white/15">
                    {preset.role}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-snug mb-2">{preset.desc}</p>
                <div className="text-[11px] text-emerald-200/80 truncate">{preset.email}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
