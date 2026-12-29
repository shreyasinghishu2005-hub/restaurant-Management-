import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { InventoryService } from '../inventory/inventory.service';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
  ) {}

  async getDashboardKpis(restaurantId: string, branchId: string | null) {
    const where: any = { restaurantId };
    if (branchId) where.branchId = branchId;

    const todayStr = new Date().toISOString().slice(0, 10);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      todayOrders,
      allOrders,
      tables,
      customersCount,
      todayExpenses,
      attendancesToday,
      totalEmployees,
      branches,
      alerts,
      orderItems,
    ] = await Promise.all([
      this.prisma.order.findMany({
        where: { ...where, createdAt: { gte: todayStart }, status: { not: 'CANCELLED' } },
      }),
      this.prisma.order.findMany({
        where: { ...where, status: { not: 'CANCELLED' } },
        include: { items: true, branch: true },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.diningTable.findMany({ where }),
      this.prisma.customer.count({ where: { restaurantId } }),
      this.prisma.expense.findMany({ where: { ...where, expenseDate: todayStr } }),
      this.prisma.attendance.count({
        where: { employee: { restaurantId, ...(branchId ? { branchId } : {}) }, date: todayStr },
      }),
      this.prisma.employee.count({ where }),
      this.prisma.branch.findMany({ where: { restaurantId } }),
      this.inventoryService.getSmartAlerts(restaurantId, branchId),
      this.prisma.orderItem.findMany({
        where: { order: { ...where, status: { not: 'CANCELLED' } } },
        include: { menuItem: { include: { category: true } } },
      }),
    ]);

    const todaysSales = Number(todayOrders.reduce((s, o) => s + o.totalAmount, 0).toFixed(2));
    const totalOrdersCount = allOrders.length;
    const pendingOrdersCount = allOrders.filter((o) =>
      ['NEW', 'ACCEPTED', 'SENT_TO_KOT', 'PREPARING', 'READY_TO_SERVE'].includes(o.status),
    ).length;
    const completedOrdersCount = allOrders.filter((o) => o.status === 'COMPLETED').length;

    const availableTables = tables.filter((t) => t.status === 'AVAILABLE').length;
    const activeTables = tables.length - availableTables;

    const todaysExpenseTotal = Number(todayExpenses.reduce((s, e) => s + e.amount, 0).toFixed(2));
    const estimatedProfit = Number((todaysSales * 0.72 - todaysExpenseTotal).toFixed(2));

    // Best-selling items
    const itemStats = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const oi of orderItems) {
      const prev = itemStats.get(oi.itemName) || { name: oi.itemName, quantity: 0, revenue: 0 };
      prev.quantity += oi.quantity;
      prev.revenue = Number((prev.revenue + oi.totalPrice).toFixed(2));
      itemStats.set(oi.itemName, prev);
    }
    const bestSellingItems = Array.from(itemStats.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 6);

    // Branch comparison
    const branchStats = branches.map((b) => {
      const bOrders = allOrders.filter((o) => o.branchId === b.id);
      return {
        branchId: b.id,
        branchName: b.name,
        code: b.code,
        ordersCount: bOrders.length,
        revenue: Number(bOrders.reduce((s, o) => s + o.totalAmount, 0).toFixed(2)),
      };
    });

    return {
      kpis: {
        todaysSales,
        totalOrdersCount,
        pendingOrdersCount,
        completedOrdersCount,
        activeTables,
        availableTables,
        totalTables: tables.length,
        totalCustomers: customersCount,
        todaysExpenses: todaysExpenseTotal,
        estimatedProfit,
        lowStockAlertsCount: alerts.lowStock.length,
        expiringAlertsCount: alerts.expiringSoon.length,
        staffPresentToday: attendancesToday,
        totalStaff: totalEmployees,
      },
      bestSellingItems,
      lowStockAlerts: alerts.lowStock,
      expiringAlerts: alerts.expiringSoon,
      recentOrders: allOrders.slice(0, 8),
      branchComparison: branchStats,
    };
  }

  async getAnalytics(restaurantId: string, branchId: string | null) {
    const where: any = { restaurantId };
    if (branchId) where.branchId = branchId;

    const [orders, payments, orderItems, employees, customers, branches] = await Promise.all([
      this.prisma.order.findMany({
        where: { ...where, status: { not: 'CANCELLED' } },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.payment.findMany({ where: { ...where, isRefund: false } }),
      this.prisma.orderItem.findMany({
        where: { order: { ...where, status: { not: 'CANCELLED' } } },
        include: { menuItem: { include: { category: true } } },
      }),
      this.prisma.employee.findMany({ where, include: { user: true } }),
      this.prisma.customer.findMany({ where: { restaurantId }, include: { orders: true } }),
      this.prisma.branch.findMany({ where: { restaurantId } }),
    ]);

    // Daily sales trend
    const dailyMap = new Map<string, { date: string; sales: number; orders: number }>();
    for (const o of orders) {
      const day = o.createdAt.toISOString().slice(0, 10);
      const prev = dailyMap.get(day) || { date: day, sales: 0, orders: 0 };
      prev.sales = Number((prev.sales + o.totalAmount).toFixed(2));
      prev.orders += 1;
      dailyMap.set(day, prev);
    }

    // Category-wise revenue
    const catMap = new Map<string, { category: string; revenue: number; itemsSold: number }>();
    const itemMap = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const oi of orderItems) {
      const catName = oi.menuItem?.category?.name || 'Other';
      const cPrev = catMap.get(catName) || { category: catName, revenue: 0, itemsSold: 0 };
      cPrev.revenue = Number((cPrev.revenue + oi.totalPrice).toFixed(2));
      cPrev.itemsSold += oi.quantity;
      catMap.set(catName, cPrev);

      const iPrev = itemMap.get(oi.itemName) || { name: oi.itemName, quantity: 0, revenue: 0 };
      iPrev.quantity += oi.quantity;
      iPrev.revenue = Number((iPrev.revenue + oi.totalPrice).toFixed(2));
      itemMap.set(oi.itemName, iPrev);
    }

    // Payment method breakdown
    const payMap = new Map<string, number>();
    for (const p of payments) {
      payMap.set(p.method, Number(((payMap.get(p.method) || 0) + p.amount).toFixed(2)));
    }

    const totalTax = Number(orders.reduce((s, o) => s + o.taxAmount, 0).toFixed(2));
    const repeatCustomers = customers.filter((c) => c.orders.length > 1).length;

    return {
      dailySales: Array.from(dailyMap.values()),
      categoryRevenue: Array.from(catMap.values()).sort((a, b) => b.revenue - a.revenue),
      itemSales: Array.from(itemMap.values()).sort((a, b) => b.revenue - a.revenue),
      paymentBreakdown: Array.from(payMap.entries()).map(([method, amount]) => ({ method, amount })),
      taxSummary: {
        totalTax,
        cgst: Number((totalTax / 2).toFixed(2)),
        sgst: Number((totalTax / 2).toFixed(2)),
      },
      staffPerformance: employees.map((e) => ({
        name: e.user.name,
        designation: e.designation,
        department: e.department,
        score: e.performanceScore,
      })),
      customerRetention: {
        totalCustomers: customers.length,
        repeatCustomers,
        retentionRatePercent:
          customers.length > 0 ? Number(((repeatCustomers / customers.length) * 100).toFixed(1)) : 0,
      },
      branchPerformance: branches.map((b) => {
        const bo = orders.filter((o) => o.branchId === b.id);
        return {
          name: b.name,
          code: b.code,
          orders: bo.length,
          revenue: Number(bo.reduce((s, x) => s + x.totalAmount, 0).toFixed(2)),
        };
      }),
    };
  }
}
