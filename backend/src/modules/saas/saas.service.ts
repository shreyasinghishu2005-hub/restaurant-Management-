import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class SaasService {
  constructor(private readonly prisma: PrismaService) {}

  async getPlatformOverview() {
    const [restaurants, totalOrders, payments, tickets] = await Promise.all([
      this.prisma.restaurant.findMany({
        include: {
          branches: true,
          _count: { select: { orders: true, users: true, branches: true } },
        },
        orderBy: { createdAt: 'asc' },
      }),
      this.prisma.order.count(),
      this.prisma.saasPayment.findMany({ include: { restaurant: true }, orderBy: { paidAt: 'desc' } }),
      this.prisma.supportTicket.findMany({ include: { restaurant: true }, orderBy: { createdAt: 'desc' } }),
    ]);

    const activeTenants = restaurants.filter((r) => r.isActive).length;
    const mrr = restaurants.filter((r) => r.isActive).reduce((s, r) => s + r.monthlyFee, 0);
    const totalCollected = payments.reduce((s, p) => s + p.amount, 0);

    return {
      metrics: {
        totalTenants: restaurants.length,
        activeTenants,
        monthlyRecurringRevenue: Number(mrr.toFixed(2)),
        totalSaasCollected: Number(totalCollected.toFixed(2)),
        totalPlatformOrders: totalOrders,
        openSupportTickets: tickets.filter((t) => t.status !== 'RESOLVED').length,
      },
      tenants: restaurants,
      payments,
      tickets,
    };
  }

  async createTenant(body: {
    name: string;
    address: string;
    phone: string;
    email: string;
    ownerName: string;
    ownerEmail: string;
    ownerPassword?: string;
    branchName?: string;
    subscriptionPlan?: string;
    subscriptionCycle?: string;
    monthlyFee?: number;
  }) {
    const slug = `${body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-3)}`;
    const existingOwner = await this.prisma.user.findUnique({
      where: { email: body.ownerEmail.trim().toLowerCase() },
    });
    if (existingOwner) throw new BadRequestException('Owner email already exists');

    const ownerRole = await this.prisma.role.findUnique({ where: { name: 'OWNER' } });
    if (!ownerRole) throw new BadRequestException('OWNER role not initialized');

    const passwordHash = await bcrypt.hash(body.ownerPassword || 'password123', 10);
    const fee = Number(body.monthlyFee ?? 2999);

    const rest = await this.prisma.restaurant.create({
      data: {
        name: body.name,
        slug,
        address: body.address,
        phone: body.phone,
        email: body.email,
        subscriptionPlan: body.subscriptionPlan || 'GROWTH',
        subscriptionCycle: body.subscriptionCycle || 'MONTHLY',
        monthlyFee: fee,
      },
    });

    const branch = await this.prisma.branch.create({
      data: {
        restaurantId: rest.id,
        name: body.branchName || 'Main Flagship',
        code: 'HQ-01',
        location: body.address,
        phone: body.phone,
      },
    });

    await this.prisma.user.create({
      data: {
        restaurantId: rest.id,
        branchId: branch.id,
        name: body.ownerName,
        email: body.ownerEmail.trim().toLowerCase(),
        phone: body.phone,
        passwordHash,
        userRoles: { create: { roleId: ownerRole.id } },
      },
    });

    await this.prisma.saasPayment.create({
      data: {
        restaurantId: rest.id,
        planName: rest.subscriptionPlan,
        billingCycle: rest.subscriptionCycle,
        amount: rest.subscriptionCycle === 'YEARLY' ? fee * 10 : fee,
        invoiceRef: `SAAS-${Date.now().toString().slice(-6)}`,
      },
    });

    return rest;
  }

  async toggleTenantStatus(id: string, isActive: boolean) {
    const rest = await this.prisma.restaurant.findUnique({ where: { id } });
    if (!rest) throw new NotFoundException('Tenant not found');
    return this.prisma.restaurant.update({
      where: { id },
      data: {
        isActive,
        subscriptionStatus: isActive ? 'ACTIVE' : 'SUSPENDED',
      },
    });
  }

  async updateSubscription(
    id: string,
    body: { subscriptionPlan: string; subscriptionCycle: string; monthlyFee: number },
  ) {
    const rest = await this.prisma.restaurant.findUnique({ where: { id } });
    if (!rest) throw new NotFoundException('Tenant not found');
    return this.prisma.restaurant.update({
      where: { id },
      data: {
        subscriptionPlan: body.subscriptionPlan,
        subscriptionCycle: body.subscriptionCycle,
        monthlyFee: Number(body.monthlyFee),
      },
    });
  }

  async updateTicket(id: string, status: string) {
    return this.prisma.supportTicket.update({
      where: { id },
      data: {
        status,
        resolvedAt: status === 'RESOLVED' ? new Date() : null,
      },
    });
  }
}
