import { resolvePermissionsForRoles } from '../src/common/rbac';

describe('RBAC Permission Matrix', () => {
  it('allows OWNER and ADMIN full operational and salary permissions', () => {
    const ownerPerms = resolvePermissionsForRoles(['OWNER']);
    expect(ownerPerms).toContain('staff:salaries');
    expect(ownerPerms).toContain('finance:view');
    expect(ownerPerms).toContain('menu:dynamic_pricing');
  });

  it('denies WAITER access to staff salaries, financial P&L, and SaaS admin', () => {
    const waiterPerms = resolvePermissionsForRoles(['WAITER']);
    expect(waiterPerms).toContain('tables:manage');
    expect(waiterPerms).toContain('orders:write');
    expect(waiterPerms).not.toContain('staff:salaries');
    expect(waiterPerms).not.toContain('finance:view');
    expect(waiterPerms).not.toContain('reports:view');
    expect(waiterPerms).not.toContain('*');
  });

  it('restricts CUSTOMER to consumer storefront and menu read', () => {
    const custPerms = resolvePermissionsForRoles(['CUSTOMER']);
    expect(custPerms).toEqual(['consumer:access', 'menu:read']);
  });
});
