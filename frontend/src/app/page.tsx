'use client';

import Link from 'next/link';
import {
  ChefHat,
  CreditCard,
  LayoutDashboard,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
  UserCheck,
  UtensilsCrossed,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

export default function HomePage() {
  const { user } = useAuth();

  const portals = [
    {
      title: 'Customer Website & Ordering',
      desc: 'Browse floral botanical dishes, Veg/Non-Veg filters, variants, combos, coupons, table reservations & live order tracker.',
      href: '/customer',
      icon: Store,
      accent: 'from-rose-400/30 to-amber-300/20',
      tag: 'Consumer Portal',
    },
    {
      title: 'Owner & Admin Command Center',
      desc: 'Real-time sales, 12 live KPIs, net profit & expenses, multi-branch switch, best sellers & low-stock alerts.',
      href: user ? '/dashboard' : '/login',
      icon: LayoutDashboard,
      accent: 'from-emerald-400/30 to-teal-300/20',
      tag: 'Owner · Admin · Manager',
    },
    {
      title: 'Kitchen Display System (KDS)',
      desc: 'Live station KOT tickets (Main, Chinese, Pizza, Beverage, Dessert), prep timers & one-tap waiter alerts.',
      href: user ? '/kds' : '/login',
      icon: ChefHat,
      accent: 'from-amber-400/30 to-orange-300/20',
      tag: 'Chef & Prep Stations',
    },
    {
      title: 'Waiter & Floor Table App',
      desc: '7 live table statuses, check-in, transfer, merge tables, dine-in orders & instant food-ready notifications.',
      href: user ? '/waiter' : '/login',
      icon: UserCheck,
      accent: 'from-pink-400/30 to-rose-300/20',
      tag: 'Waiter · Captain',
    },
    {
      title: 'Cashier POS & GST Billing',
      desc: 'Fast billing, CGST/SGST invoices, Cash/UPI/Card/Online split payments, refunds & daily cash reconciliation.',
      href: user ? '/pos' : '/login',
      icon: CreditCard,
      accent: 'from-violet-400/30 to-indigo-300/20',
      tag: 'Cashier · POS',
    },
    {
      title: 'Super Admin SaaS Platform',
      desc: 'Multi-tenant restaurant onboarding, activate/suspend accounts, monthly/yearly subscriptions & support tickets.',
      href: user ? '/super-admin' : '/login',
      icon: ShieldCheck,
      accent: 'from-cyan-400/30 to-emerald-300/20',
      tag: 'SaaS Super Admin',
    },
  ];

  return (
    <div className="min-h-screen px-4 sm:px-8 py-8 pb-44 max-w-7xl mx-auto flex flex-col justify-between">
      <div>
        {/* Floating Glass Navbar */}
        <nav className="glass-panel rounded-3xl px-6 py-4 flex flex-wrap items-center justify-between gap-4 mb-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-300 via-amber-200 to-emerald-200 text-slate-950 font-black flex items-center justify-center shadow-lg">
              P&amp;P
            </div>
            <div>
              <div className="text-lg font-bold text-white tracking-tight">Petal &amp; Plate</div>
              <div className="text-xs text-rose-200/90">Smart Restaurant Management Platform</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/customer" className="glass-btn-subtle px-4 py-2 rounded-xl text-sm font-medium">
              Order Food Online
            </Link>
            <Link href="/tables" className="glass-btn-subtle px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-amber-200" /> Table QR
            </Link>
            <Link href="/login" className="glass-btn-primary px-5 py-2 rounded-xl text-sm">
              {user ? `Continue as ${user.roles[0]}` : 'Sign In / Switch Role'}
            </Link>
          </div>
        </nav>

        {/* Hero Glass Card */}
        <section className="glass-panel rounded-[2rem] p-8 md:p-12 mb-10 relative overflow-hidden">
          <div className="max-w-3xl relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-rose-200/30 text-rose-100 text-xs font-semibold mb-5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Frosted Glass Hospitality · Multi-Branch · AI Demand Forecast · SaaS Ready
            </div>
            <h1 className="text-3xl md:text-5xl font-extrabold text-white leading-tight tracking-tight mb-4">
              Every Table, Kitchen Ticket, Recipe Stock &amp; Customer Delight in{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-200 via-amber-200 to-emerald-200">
                One Living Glass Platform
              </span>
            </h1>
            <p className="text-slate-200/90 text-base md:text-lg leading-relaxed mb-7">
              Designed for single botanical bistros, multi-branch restaurant brands, and full multi-tenant SaaS
              operations — featuring QR table ordering, station-routed KDS, recipe BOM auto-deduction, GST split
              billing, staff HR, CRM loyalty, and P&amp;L analytics.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/login" className="glass-btn-primary px-6 py-3 rounded-2xl text-sm inline-flex items-center gap-2">
                Launch Role Workspaces <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/customer"
                className="glass-btn-subtle px-6 py-3 rounded-2xl text-sm font-semibold inline-flex items-center gap-2"
              >
                <UtensilsCrossed className="w-4 h-4 text-rose-200" /> Experience Consumer &amp; QR Menu
              </Link>
            </div>
          </div>
        </section>

        {/* 6 Major Interfaces Grid */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {portals.map((p) => {
            const Icon = p.icon;
            return (
              <Link key={p.title} href={p.href} className="glass-card rounded-3xl p-6 flex flex-col justify-between group">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${p.accent} border border-white/25 flex items-center justify-center`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-white/10 text-rose-100 border border-white/15">
                      {p.tag}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-white mb-2 group-hover:text-rose-200 transition-colors">
                    {p.title}
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">{p.desc}</p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                  Open Interface <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </div>
              </Link>
            );
          })}
        </section>
      </div>
    </div>
  );
}
