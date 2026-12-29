import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit.module';
import { RealtimeGateway } from '../realtime/realtime.module';

@Injectable()
export class BillingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async checkout(
    restaurantId: string,
    userId: string,
    userName: string,
    body: {
      orderId: string;
      payments: Array<{ method: string; amount: number; reference?: string }>;
      couponCode?: string;
      discountAmount?: number;
      markCompleted?: boolean;
    },
  ) {
    const order = await this.prisma.order.findFirst({
      where: { id: body.orderId, restaurantId },
      include: { payments: true, customer: true, table: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (!body.payments || body.payments.length === 0) {
      throw new BadRequestException('At least one payment split is required');
    }

    let discountAmount = body.discountAmount !== undefined ? Number(body.discountAmount) : order.discountAmount;
    let discountReason = order.discountReason;

    if (body.couponCode) {
      const coupon = await this.prisma.coupon.findFirst({
        where: { restaurantId, code: body.couponCode.trim().toUpperCase(), isActive: true },
      });
      if (!coupon) throw new BadRequestException('Invalid or inactive coupon code');
      if (order.subtotal < coupon.minOrderAmount) {
        throw new BadRequestException(`Minimum order ₹${coupon.minOrderAmount} required for ${coupon.code}`);
      }
      const computed =
        coupon.discountType === 'PERCENT'
          ? (order.subtotal * coupon.discountValue) / 100
          : coupon.discountValue;
      discountAmount = coupon.maxDiscount ? Math.min(computed, coupon.maxDiscount) : computed;
      discountReason = `Coupon ${coupon.code}`;
      await this.prisma.coupon.update({
        where: { id: coupon.id },
        data: { usageCount: { increment: 1 } },
      });
    }

    const taxable = Math.max(0, order.subtotal - discountAmount);
    const cgst = Number((taxable * 0.025).toFixed(2));
    const sgst = Number((taxable * 0.025).toFixed(2));
    const taxAmount = Number((cgst + sgst).toFixed(2));
    const grandTotal = Number((taxable + taxAmount).toFixed(2));

    const newPaidSum = body.payments.reduce((s, p) => s + Number(p.amount), 0);
    const existingPaid = order.payments.filter((p) => !p.isRefund).reduce((s, p) => s + p.amount, 0);
    const totalPaid = Number((existingPaid + newPaidSum).toFixed(2));
    const paymentStatus = totalPaid + 0.5 >= grandTotal ? 'PAID' : 'PARTIAL';

    await this.prisma.$transaction(async (tx) => {
      for (const p of body.payments) {
        await tx.payment.create({
          data: {
            restaurantId,
            branchId: order.branchId,
            orderId: order.id,
            amount: Number(p.amount),
            method: p.method,
            status: 'COMPLETED',
            reference: p.reference ?? null,
          },
        });
      }

      await tx.order.update({
        where: { id: order.id },
        data: {
          discountAmount: Number(discountAmount.toFixed(2)),
          discountReason,
          taxAmount,
          totalAmount: grandTotal,
          paymentStatus,
          status: body.markCompleted !== false && paymentStatus === 'PAID' ? 'COMPLETED' : order.status,
        },
      });

      await tx.invoice.upsert({
        where: { orderId: order.id },
        update: {
          subtotal: order.subtotal,
          discount: Number(discountAmount.toFixed(2)),
          cgst,
          sgst,
          taxTotal: taxAmount,
          grandTotal,
        },
        create: {
          restaurantId,
          branchId: order.branchId,
          orderId: order.id,
          invoiceNumber: `INV-${order.orderNumber.replace('ORD-', '')}`,
          subtotal: order.subtotal,
          discount: Number(discountAmount.toFixed(2)),
          cgst,
          sgst,
          taxTotal: taxAmount,
          grandTotal,
        },
      });

      if (paymentStatus === 'PAID' && order.tableId) {
        await tx.diningTable.updateMany({
          where: { id: order.tableId },
          data: { status: 'CLEANING', currentOrderId: null, currentCustomerName: null },
        });
      }

      if (paymentStatus === 'PAID' && order.customerId) {
        const pointsEarned = Math.floor(grandTotal / 20);
        await tx.customer.update({
          where: { id: order.customerId },
          data: {
            loyaltyPoints: { increment: pointsEarned },
          },
        });
      }

      if (paymentStatus === 'PAID' && order.customerPhone) {
        await tx.whatsAppLog.create({
          data: {
            restaurantId,
            branchId: order.branchId,
            phone: order.customerPhone,
            templateName: 'BILL_RECEIPT',
            message: `Thank you for dining with us! Invoice INV-${order.orderNumber.replace('ORD-', '')} for ₹${grandTotal} paid via ${body.payments.map((x) => x.method).join(' + ')}.`,
            orderId: order.id,
          },
        });
      }
    });

    await this.audit.log({
      restaurantId,
      branchId: order.branchId,
      userId,
      userName,
      action: 'BILL_CHECKOUT',
      entity: 'Order',
      entityId: order.id,
      details: `Paid ₹${newPaidSum} (${body.payments.map((p) => p.method).join(',')}) on ${order.orderNumber}`,
    });

    const result = await this.prisma.order.findUnique({
      where: { id: order.id },
      include: { items: true, payments: true, invoice: true, table: true },
    });
    this.realtime.emitBranchEvent(restaurantId, order.branchId, 'order.status_changed', result);
    return result;
  }

  async refund(
    restaurantId: string,
    userId: string,
    userName: string,
    body: { orderId: string; amount: number; method: string; reason: string },
  ) {
    const order = await this.prisma.order.findFirst({ where: { id: body.orderId, restaurantId } });
    if (!order) throw new NotFoundException('Order not found');

    const payment = await this.prisma.payment.create({
      data: {
        restaurantId,
        branchId: order.branchId,
        orderId: order.id,
        amount: Math.abs(Number(body.amount)),
        method: body.method,
        status: 'REFUNDED',
        isRefund: true,
        refundReason: body.reason,
      },
    });
    await this.prisma.order.update({
      where: { id: order.id },
      data: { paymentStatus: 'REFUNDED' },
    });
    await this.audit.log({
      restaurantId,
      branchId: order.branchId,
      userId,
      userName,
      action: 'PAYMENT_REFUND',
      entity: 'Order',
      entityId: order.id,
      details: `Refunded ₹${body.amount}: ${body.reason}`,
    });
    return payment;
  }

  async getInvoices(restaurantId: string, branchId: string | null) {
    const where: any = { restaurantId };
    if (branchId) where.branchId = branchId;
    return this.prisma.invoice.findMany({
      where,
      include: { order: { include: { items: true, payments: true, table: true } }, restaurant: true, branch: true },
      orderBy: { createdAt: 'desc' },
      take: 60,
    });
  }

  async getDailyReconciliationSummary(restaurantId: string, branchId: string) {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const payments = await this.prisma.payment.findMany({
      where: {
        restaurantId,
        branchId,
        createdAt: { gte: todayStart },
      },
    });

    const sumMethod = (method: string) =>
      Number(payments.filter((p) => !p.isRefund && p.method === method).reduce((s, p) => s + p.amount, 0).toFixed(2));
    const refundsTotal = Number(payments.filter((p) => p.isRefund).reduce((s, p) => s + p.amount, 0).toFixed(2));

    const history = await this.prisma.cashReconciliation.findMany({
      where: { restaurantId, branchId },
      orderBy: { createdAt: 'desc' },
      take: 14,
    });

    return {
      today: {
        cashSales: sumMethod('CASH'),
        upiSales: sumMethod('UPI'),
        cardSales: sumMethod('CARD'),
        onlineSales: sumMethod('ONLINE'),
        refundsTotal,
      },
      history,
    };
  }

  async submitReconciliation(
    restaurantId: string,
    branchId: string,
    userId: string,
    userName: string,
    body: { openingCash: number; countedCash: number; notes?: string },
  ) {
    const summary = await this.getDailyReconciliationSummary(restaurantId, branchId);
    const expectedCash = Number((Number(body.openingCash) + summary.today.cashSales - summary.today.refundsTotal).toFixed(2));
    const variance = Number((Number(body.countedCash) - expectedCash).toFixed(2));

    return this.prisma.cashReconciliation.create({
      data: {
        restaurantId,
        branchId,
        cashierUserId: userId,
        cashierName: userName,
        date: new Date().toISOString().slice(0, 10),
        openingCash: Number(body.openingCash),
        cashSales: summary.today.cashSales,
        upiSales: summary.today.upiSales,
        cardSales: summary.today.cardSales,
        onlineSales: summary.today.onlineSales,
        refundsTotal: summary.today.refundsTotal,
        expectedCash,
        countedCash: Number(body.countedCash),
        variance,
        notes: body.notes ?? null,
      },
    });
  }
}
