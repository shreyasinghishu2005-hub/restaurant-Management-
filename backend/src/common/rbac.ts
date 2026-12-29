import { SetMetadata } from '@nestjs/common';

export const ROLES_KEY = 'roles';
export const PERMS_KEY = 'permissions';
export const PUBLIC_KEY = 'isPublic';

export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);
export const RequirePermissions = (...perms: string[]) => SetMetadata(PERMS_KEY, perms);
export const Public = () => SetMetadata(PUBLIC_KEY, true);

export const ROLE_PERMISSION_MAP: Record<string, string[]> = {
  SUPER_ADMIN: ['*'],
  OWNER: [
    'dashboard:view',
    'branches:manage',
    'menu:read',
    'menu:write',
    'menu:availability',
    'menu:dynamic_pricing',
    'tables:read',
    'tables:manage',
    'orders:read',
    'orders:write',
    'kds:read',
    'kds:manage',
    'billing:manage',
    'inventory:read',
    'inventory:write',
    'suppliers:manage',
    'staff:read',
    'staff:write',
    'staff:salaries',
    'crm:manage',
    'finance:view',
    'finance:write',
    'reports:view',
    'smart:view',
    'audit:view',
  ],
  ADMIN: [
    'dashboard:view',
    'branches:manage',
    'menu:read',
    'menu:write',
    'menu:availability',
    'menu:dynamic_pricing',
    'tables:read',
    'tables:manage',
    'orders:read',
    'orders:write',
    'kds:read',
    'kds:manage',
    'billing:manage',
    'inventory:read',
    'inventory:write',
    'suppliers:manage',
    'staff:read',
    'staff:write',
    'staff:salaries',
    'crm:manage',
    'finance:view',
    'finance:write',
    'reports:view',
    'smart:view',
    'audit:view',
  ],
  MANAGER: [
    'dashboard:view',
    'branches:read',
    'menu:read',
    'menu:write',
    'menu:availability',
    'menu:dynamic_pricing',
    'tables:read',
    'tables:manage',
    'orders:read',
    'orders:write',
    'kds:read',
    'kds:manage',
    'billing:manage',
    'inventory:read',
    'inventory:write',
    'suppliers:manage',
    'staff:read',
    'staff:write',
    'crm:manage',
    'finance:view',
    'reports:view',
    'smart:view',
  ],
  CASHIER: [
    'menu:read',
    'tables:read',
    'orders:read',
    'orders:write',
    'kds:read',
    'billing:manage',
    'crm:manage',
    'staff:self',
  ],
  WAITER: [
    'menu:read',
    'tables:read',
    'tables:manage',
    'orders:read',
    'orders:write',
    'kds:read',
    'staff:self',
  ],
  CHEF: [
    'menu:read',
    'menu:availability',
    'orders:read',
    'kds:read',
    'kds:manage',
    'inventory:wastage',
    'staff:self',
  ],
  INVENTORY_MANAGER: [
    'menu:read',
    'inventory:read',
    'inventory:write',
    'suppliers:manage',
    'reports:inventory',
    'staff:self',
  ],
  DELIVERY_STAFF: [
    'orders:read',
    'orders:delivery',
    'staff:self',
  ],
  CUSTOMER: [
    'consumer:access',
    'menu:read',
  ],
};

export function resolvePermissionsForRoles(roles: string[]): string[] {
  const set = new Set<string>();
  for (const role of roles) {
    for (const perm of ROLE_PERMISSION_MAP[role] ?? []) {
      set.add(perm);
    }
  }
  return Array.from(set);
}
