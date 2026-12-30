'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch } from './api';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  restaurantId: string | null;
  restaurantName: string;
  branchId: string | null;
  branchName: string;
  roles: string[];
  permissions: string[];
  branches?: Array<{ id: string; name: string; code: string; location: string }>;
  customerId?: string | null;
  employeeId?: string | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  activeBranchId: string;
  setActiveBranchId: (id: string) => void;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
  hasRole: (...roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeBranchId, setActiveBranchState] = useState<string>('ALL');

  const setActiveBranchId = (id: string) => {
    setActiveBranchState(id);
    if (typeof window !== 'undefined') {
      localStorage.setItem('smart_rms_branch_id', id);
    }
  };

  const refreshUser = async () => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('smart_rms_token') : null;
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await apiFetch<AuthUser>('/auth/me');
      setUser(me);
      const savedBranch = localStorage.getItem('smart_rms_branch_id');
      if (savedBranch) {
        setActiveBranchState(savedBranch);
      } else if (me.branchId) {
        setActiveBranchId(me.branchId);
      }
    } catch {
      localStorage.removeItem('smart_rms_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string) => {
    const data = await apiFetch<{ accessToken: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      skipAuth: true,
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('smart_rms_token', data.accessToken);
    if (data.user.branchId) {
      localStorage.setItem('smart_rms_branch_id', data.user.branchId);
      setActiveBranchState(data.user.branchId);
    } else {
      localStorage.setItem('smart_rms_branch_id', 'ALL');
      setActiveBranchState('ALL');
    }
    await refreshUser();
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('smart_rms_token');
    localStorage.removeItem('smart_rms_branch_id');
    setUser(null);
  };

  const hasPermission = (perm: string) => {
    if (!user) return false;
    return user.permissions.includes('*') || user.permissions.includes(perm);
  };

  const hasRole = (...roles: string[]) => {
    if (!user) return false;
    return user.roles.includes('SUPER_ADMIN') || roles.some((r) => user.roles.includes(r));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        activeBranchId,
        setActiveBranchId,
        login,
        logout,
        refreshUser,
        hasPermission,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
