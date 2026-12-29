import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CrmService {
  constructor(private readonly prisma: PrismaService) {}

  async listCustomers(restaurantId: string) {
    const customers = await this.prisma.customer.findMany({
      where: { restaurantId },
      include: {
        orders: {
          where: { status: { not: 'CANCELLED' } },
          orderBy: { createdAt: 'desc' },
          take: 10,
        },
        feedbacks: true,
      },
      orderBy: { loyaltyPoints: 'desc' },
    });

    const todayMmDd = new Date().toISOString().slice(5, 10);
    return customers.map((c) => {
      const totalSpent = Number(c.orders.reduce((s, o) => s + o.totalAmount, 0).toFixed(2));
      const isBirthdayToday = Boolean(c.birthday && c.birthday.slice(5, 10) === todayMmDd);
      return {
        ...c,
        ordersCount: c.orders.length,
        totalSpent,
        isBirthdayToday,
      };
    });
  }

  async createCustomer(restaurantId: string, branchId: string | null, body: any) {
    return this.prisma.customer.create({
      data: {
        restaurantId,
        branchId,
        name: body.name,
        phone: body.phone,
        email: body.email ?? null,
        address: body.address ?? null,
        birthday: body.birthday ?? null,
        membershipTier: body.membershipTier ?? 'SILVER',
        segment: body.segment ?? 'NEW',
        favoriteFood: body.favoriteFood ?? null,
      },
    });
  }

  async listCoupons(restaurantId: string) {
    return this.prisma.coupon.findMany({
      where: { restaurantId },
      orderBy: { code: 'asc' },
    });
  }

  async createCoupon(restaurantId: string, body: any) {
    return this.prisma.coupon.create({
      data: {
        restaurantId,
        code: body.code.trim().toUpperCase(),
        discountType: body.discountType || 'PERCENT',
        discountValue: Number(body.discountValue),
        minOrderAmount: Number(body.minOrderAmount ?? 0),
        maxDiscount: body.maxDiscount ? Number(body.maxDiscount) : null,
        validUntil: body.validUntil ?? '2027-12-31',
      },
    });
  }

  async validateCoupon(restaurantId: string, code: string, subtotal: number) {
    const coupon = await this.prisma.coupon.findFirst({
      where: { restaurantId, code: code.trim().toUpperCase(), isActive: true },
    });
    if (!coupon) throw new BadRequestException('Invalid or expired coupon code');
    if (subtotal < coupon.minOrderAmount) {
      throw new BadRequestException(`Minimum order ₹${coupon.minOrderAmount} required`);
    }
    const raw =
      coupon.discountType === 'PERCENT'
        ? (subtotal * coupon.discountValue) / 100
        : coupon.discountValue;
    const discountAmount = Number((coupon.maxDiscount ? Math.min(raw, coupon.maxDiscount) : raw).toFixed(2));
    return { valid: true, coupon, discountAmount };
  }

  async listFeedback(restaurantId: string) {
    const list = await this.prisma.feedback.findMany({
      where: { restaurantId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const avg = list.length ? Number((list.reduce((s, f) => s + f.rating, 0) / list.length).toFixed(2)) : 5;
    return { averageRating: avg, count: list.length, items: list };
  }

  async createFeedback(restaurantId: string, branchId: string | null, body: any) {
    return this.prisma.feedback.create({
      data: {
        restaurantId,
        branchId,
        customerId: body.customerId ?? null,
        orderId: body.orderId ?? null,
        customerName: body.customerName || 'Guest',
        rating: Math.min(5, Math.max(1, Number(body.rating))),
        comment: body.comment ?? null,
      },
    });
  }
}
