'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  ClipboardList,
  CreditCard,
  UtensilsCrossed,
  ChefHat,
  Users,
  Boxes,
  Truck,
  HeartHandshake,
  Wallet,
  BarChart3,
  Sparkles,
  ShieldCheck,
  Store,
  Bell,
  LogOut,
  Building2,
  UserCheck,
  Menu,
  X,
} from 'lucide-react';
import { io } from 'socket.io-client';
import { apiFetch, WS_URL } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export function AppShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const { user, loading, logout, activeBranchId, setActiveBranchId, hasPermission, hasRole } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [livePulse, setLivePulse] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    apiFetch('/consumer/notifications')
      .then((res) => setNotifications(Array.isArray(res) ? res : []))
      .catch(() => {});

    const socket = io(`${WS_URL}/ws`, {
      query: { restaurantId: user.restaurantId || '', branchId: activeBranchId || '' },
      transports: ['websocket', 'polling'],
    });

    const onLiveEvent = (label: string) => (payload: any) => {
      setLivePulse(`${label}: ${payload?.orderNumber || payload?.ingredientName || payload?.title || 'Updated'}`);
      apiFetch('/consumer/notifications')
        .then((res) => setNotifications(Array.isArray(res) ? res : []))
        .catch(() => {});
      setTimeout(() => setLivePulse(null), 5000);
    };

    socket.on('order.created', onLiveEvent('New Order'));
    socket.on('waiter.food_ready', onLiveEvent('Kitchen Ready'));
    socket.on('inventory.low_stock', onLiveEvent('Low Stock'));

    return () => {
      socket.disconnect();
    };
  }, [user, activeBranchId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass-panel rounded-3xl px-8 py-6 text-center">
          <p className="text-rose-200 font-semibold tracking-wide">Warming up Petal &amp; Plate Glass Workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="glass-panel rounded-3xl p-8 max-w-md w-full text-center space-y-4">
          <h2 className="text-2xl font-bold text-white">Sign in required</h2>
          <p className="text-sm text-slate-300">
            Access your role-based Smart Restaurant Management workspace or open the Consumer portal.
          </p>
          <div className="flex flex-wrap gap-3 justify-center pt-2">
            <Link href="/login" className="glass-btn-primary px-5 py-2.5 rounded-xl text-sm">
              Sign In / Switch Role
            </Link>
            <Link href="/customer" className="glass-btn-subtle px-5 py-2.5 rounded-xl text-sm">
              Consumer Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { href: '/dashboard', label: 'Owner / Admin', icon: LayoutDashboard, show: hasPermission('dashboard:view') },
    { href: '/orders', label: 'Orders Hub', icon: ClipboardList, show: hasPermission('orders:read') },
    { href: '/pos', label: 'Cashier POS', icon: CreditCard, show: hasPermission('billing:manage') },
    { href: '/tables', label: 'Tables & QR', icon: UtensilsCrossed, show: hasPermission('tables:read') },
    { href: '/waiter', label: 'Waiter App', icon: UserCheck, show: hasPermission('tables:manage') || hasRole('WAITER') },
    { href: '/kds', label: 'Kitchen KDS', icon: ChefHat, show: hasPermission('kds:read') },
    { href: '/menu', label: 'Menu & BOM', icon: Store, show: hasPermission('menu:write') || hasPermission('menu:read') },
    { href: '/inventory', label: 'Inventory', icon: Boxes, show: hasPermission('inventory:read') },
    { href: '/suppliers', label: 'Suppliers & PO', icon: Truck, show: hasPermission('suppliers:manage') },
    { href: '/staff', label: 'Staff HR', icon: Users, show: hasPermission('staff:read') },
    { href: '/crm', label: 'Customer CRM', icon: HeartHandshake, show: hasPermission('crm:manage') },
    { href: '/finance', label: 'Expenses & P&L', icon: Wallet, show: hasPermission('finance:view') },
    { href: '/reports', label: 'Reports', icon: BarChart3, show: hasPermission('reports:view') },
    { href: '/smart', label: 'AI & WhatsApp', icon: Sparkles, show: hasPermission('smart:view') },
    { href: '/super-admin', label: 'SaaS Super Admin', icon: ShieldCheck, show: user.roles.includes('SUPER_ADMIN') },
    { href: '/customer', label: 'Consumer App', icon: Store, show: true },
  ].filter((n) => n.show);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row relative z-10">
      {/* Mobile Header */}
      <div className="lg:hidden glass-panel m-3 mb-0 rounded-2xl px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className="glass-btn-subtle p-2 rounded-xl"
            aria-label="Toggle Menu"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="font-bold text-white tracking-tight">Petal &amp; Plate RMS</span>
        </div>
        <Link href="/login" className="text-xs px-3 py-1.5 rounded-full glass-btn-subtle">
          {user.roles[0]}
        </Link>
      </div>

      {/* Frosted Glass Sidebar */}
      <aside
        className={`${
          mobileNavOpen ? 'block' : 'hidden'
        } lg:block w-full lg:w-68 xl:w-72 shrink-0 p-3 lg:sticky lg:top-0 lg:h-screen`}
      >
        <div className="glass-panel rounded-3xl h-full flex flex-col p-4 overflow-y-auto">
          <Link href="/" className="flex items-center gap-3 px-2 py-2 mb-4">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-rose-300/90 to-amber-300/90 flex items-center justify-center text-slate-950 font-black shadow-lg">
              P&amp;P
            </div>
            <div>
              <div className="font-bold text-white leading-tight">Petal &amp; Plate</div>
              <div className="text-[11px] text-rose-200/90 font-medium">{user.restaurantName}</div>
            </div>
          </Link>

          {/* Branch Switcher for Owner/Admin/SuperAdmin */}
          {user.branches && user.branches.length > 0 && (
            <div className="mb-4 px-1">
              <label className="text-[10px] uppercase tracking-wider text-slate-300/80 font-semibold flex items-center gap-1.5 mb-1">
                <Building2 className="w-3 h-3 text-emerald-300" /> Active Branch
              </label>
              <select
                value={activeBranchId}
                onChange={(e) => {
                  setActiveBranchId(e.target.value);
                  window.location.reload();
                }}
                className="glass-input w-full rounded-xl px-3 py-2 text-xs"
              >
                {hasRole('OWNER', 'ADMIN', 'SUPER_ADMIN') && <option value="ALL">All Branches (Consolidated)</option>}
                {user.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>
          )}

          <nav className="space-y-1 flex-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileNavOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all ${
                    active
                      ? 'bg-gradient-to-r from-rose-400/25 via-amber-300/15 to-transparent text-white border border-rose-200/40 shadow-inner'
                      : 'text-slate-200/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-rose-200' : 'text-emerald-200/80'}`} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Signed-in Role Footer */}
          <div className="mt-4 pt-3 border-t border-white/15 space-y-2">
            <div className="px-2">
              <div className="text-xs font-semibold text-white truncate">{user.name}</div>
              <div className="text-[11px] text-amber-200/90 font-medium">{user.roles.join(' · ')}</div>
            </div>
            <div className="flex gap-2">
              <Link href="/login" className="flex-1 glass-btn-subtle text-center text-xs py-2 rounded-xl">
                Switch Role
              </Link>
              <button
                onClick={() => {
                  logout();
                  router.push('/login');
                }}
                className="glass-btn-subtle px-3 py-2 rounded-xl text-rose-200"
                title="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-3 lg:p-6 pb-28">
        {/* Top Glass Header */}
        <header className="glass-panel rounded-3xl px-5 py-4 mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">{title}</h1>
            {subtitle && <p className="text-xs md:text-sm text-slate-300 mt-0.5">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-3 relative">
            {livePulse && (
              <div className="px-3 py-1.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-100 text-xs font-medium animate-pulse">
                Live: {livePulse}
              </div>
            )}

            <button
              onClick={() => setShowNotifs(!showNotifs)}
              className="glass-btn-subtle relative p-2.5 rounded-2xl"
              title="Notifications"
            >
              <Bell className="w-4 h-4 text-rose-200" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-rose-400 text-slate-950 text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifs && (
              <div className="absolute right-0 top-14 w-80 glass-panel rounded-2xl p-4 z-50 space-y-2">
                <div className="flex items-center justify-between border-b border-white/15 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-rose-200">
                    Real-Time Alerts
                  </span>
                  <button onClick={() => setShowNotifs(false)} className="text-xs text-slate-300">
                    Close
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-300">No recent alerts.</p>
                  ) : (
                    notifications.slice(0, 8).map((n) => (
                      <div key={n.id} className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-xs">
                        <div className="font-semibold text-white">{n.title}</div>
                        <div className="text-slate-300 mt-0.5">{n.message}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        {children}
      </main>
    </div>
  );
}
