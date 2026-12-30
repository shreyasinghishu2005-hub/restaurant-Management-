export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4001/api';
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://127.0.0.1:4001';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('smart_rms_token');
}

export function getStoredBranchId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('smart_rms_branch_id');
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit & { skipAuth?: boolean } = {},
): Promise<T> {
  const token = getStoredToken();
  const branchId = getStoredBranchId();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (!options.skipAuth && token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (branchId && branchId !== 'ALL') {
    headers['x-branch-id'] = branchId;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
    cache: 'no-store',
  });

  if (!res.ok) {
    const errText = await res.text();
    let msg = `API error ${res.status}`;
    try {
      const parsed = JSON.parse(errText);
      msg = Array.isArray(parsed.message) ? parsed.message.join(', ') : parsed.message || msg;
    } catch {
      if (errText) msg = errText;
    }
    throw new Error(msg);
  }

  const text = await res.text();
  return text ? JSON.parse(text) : ({} as T);
}

export function formatINR(amount: number | undefined | null): string {
  const val = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(val);
}
