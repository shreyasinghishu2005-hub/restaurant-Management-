import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  async listExpenses(restaurantId: string, branchId: string | null) {
    const where: any = { restaurantId };
    if (branchId) where.branchId = branchId;
    return this.prisma.expense.findMany({
      where,
      orderBy: [{ expenseDate: 'desc' }, { createdAt: 'desc' }],
      take: 100,
    });
  }

  async createExpense(restaurantId: string, branchId: string, userId: string, body: any) {
    return this.prisma.expense.create({
      data: {
        restaurantId,
        branchId,
        category: body.category || 'MAINTENANCE',
        title: body.title,
        amount: Number(body.amount),
        expenseDate: body.expenseDate || new Date().toISOString().slice(0, 10),
        paymentMethod: body.paymentMethod || 'BANK',
        notes: body.notes ?? null,
        createdByUserId: userId,
      },
    });
  }

  async getProfitAndLoss(restaurantId: string, branchId: string | null) {
    const where: any = { restaurantId };
    if (branchId) where.branchId = branchId;

    const [orders, payments, expenses, movements, employees] = await Promise.all([
      this.prisma.order.findMany({
        where: { ...where, status: { not: 'CANCELLED' } },
      }),
      this.prisma.payment.findMany({ where }),
      this.prisma.expense.findMany({ where }),
      this.prisma.stockMovement.findMany({
        where: { ...where, movementType: 'OUT' },
        include: { ingredient: true },
      }),
      this.prisma.employee.findMany({ where }),
    ]);

    const grossSales = Number(orders.reduce((s, o) => s + o.subtotal, 0).toFixed(2));
    const totalDiscounts = Number(orders.reduce((s, o) => s + o.discountAmount, 0).toFixed(2));
    const taxesCollected = Number(orders.reduce((s, o) => s + o.taxAmount, 0).toFixed(2));
    const refundsTotal = Number(payments.filter((p) => p.isRefund).reduce((s, p) => s + p.amount, 0).toFixed(2));
    const netRevenue = Number(Math.max(0, grossSales - totalDiscounts - refundsTotal).toFixed(2));

    // Food cost from BOM / stock consumption
    const estimatedFoodCost = Number(
      movements.reduce((s, m) => s + m.quantity * (m.ingredient?.costPerUnit ?? 0), 0).toFixed(2),
    );

    const operatingExpensesByCategory: Record<string, number> = {};
    for (const exp of expenses) {
      operatingExpensesByCategory[exp.category] = Number(
        ((operatingExpensesByCategory[exp.category] || 0) + exp.amount).toFixed(2),
      );
    }
    const recordedExpensesTotal = Number(expenses.reduce((s, e) => s + e.amount, 0).toFixed(2));
    const monthlySalaryRunRate = Number(employees.reduce((s, e) => s + e.salary, 0).toFixed(2));
    const proratedWeeklySalaries = Number(((monthlySalaryRunRate / 30) * 7).toFixed(2));

    const totalExpenses = Number((recordedExpensesTotal + estimatedFoodCost).toFixed(2));
    const netProfit = Number((netRevenue - totalExpenses).toFixed(2));

    return {
      grossSales,
      totalDiscounts,
      refundsTotal,
      taxesCollected,
      netRevenue,
      estimatedFoodCost,
      recordedExpensesTotal,
      totalExpenses,
      netProfit,
      profitMarginPercent: netRevenue > 0 ? Number(((netProfit / netRevenue) * 100).toFixed(2)) : 0,
      monthlySalaryRunRate,
      proratedWeeklySalaries,
      operatingExpensesByCategory,
    };
  }
}
