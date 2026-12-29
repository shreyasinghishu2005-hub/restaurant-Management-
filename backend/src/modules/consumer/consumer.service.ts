import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { OrdersService } from '../orders/orders.service';
import { BillingService } from '../billing/billing.service';

@Injectable()
export class ConsumerService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly ordersService: OrdersService,
    private readonly billingService: BillingService,
  ) {}

  async getPublicStorefront(restaurantId?: string) {
    const rest = restaurantId
      ? await this.prisma.restaurant.findUnique({ where: { id: restaurantId }, include: { branches: true } })
      : await this.prisma.restaurant.findFirst({ where: { isActive: true }, include: { branches: true } });
    if (!rest) throw new BadRequestException('No active restaurant available');

    const [categories, items, coupons] = await Promise.all([
      this.prisma.category.findMany({
        where: { restaurantId: rest.id, isActive: true },
        orderBy: { sortOrder: 'asc' },
      }),
      this.prisma.menuItem.findMany({
        where: { restaurantId: rest.id, isAvailable: true },
        include: { category: true },
        orderBy: { name: 'asc' },
      }),
      this.prisma.coupon.findMany({
        where: { restaurantId: rest.id, isActive: true },
      }),
    ]);

    return {
      restaurant: {
        id: rest.id,
        name: rest.name,
        address: rest.address,
        phone: rest.phone,
        branches: rest.branches,
      },
      categories,
      coupons,
      menuItems: items.map((m) => ({
        ...m,
        effectivePrice: m.isDynamicPricing && m.dynamicPrice ? m.dynamicPrice : m.price,
        variants: JSON.parse(m.variantsJson || '[]'),
        addons: JSON.parse(m.addonsJson || '[]'),
      })),
    };
  }

  async placePublicQrOrOnlineOrder(body: {
    restaurantId?: string;
    branchId: string;
    tableId?: string;
    orderType?: string;
    customerName: string;
    customerPhone: string;
    deliveryAddress?: string;
    notes?: string;
    couponCode?: string;
    paymentMethod?: string;
    items: any[];
  }) {
    const branch = await this.prisma.branch.findUnique({ where: { id: body.branchId } });
    if (!branch) throw new BadRequestException('Invalid branch');

    // Find or create customer profile by phone
    const customer = await this.prisma.customer.upsert({
      where: { restaurantId_phone: { restaurantId: branch.restaurantId, phone: body.customerPhone } },
      update: { name: body.customerName, address: body.deliveryAddress ?? undefined },
      create: {
        restaurantId: branch.restaurantId,
        branchId: branch.id,
        name: body.customerName,
        phone: body.customerPhone,
        address: body.deliveryAddress ?? null,
        loyaltyPoints: 50,
        segment: 'NEW',
      },
    });

    const order = await this.ordersService.createOrder({
      restaurantId: branch.restaurantId,
      branchId: branch.id,
      orderType: body.tableId ? 'QR_ORDERING' : body.orderType || 'ONLINE',
      tableId: body.tableId,
      customerId: customer.id,
      customerName: body.customerName,
      customerPhone: body.customerPhone,
      deliveryAddress: body.deliveryAddress,
      notes: body.notes,
      sendToKitchenImmediately: true,
      items: body.items,
    });

    // If paid online/UPI during checkout, record payment without marking food completed yet
    if (body.paymentMethod && body.paymentMethod !== 'PAY_AT_COUNTER') {
      return this.billingService.checkout(branch.restaurantId, customer.id, body.customerName, {
        orderId: order.id,
        couponCode: body.couponCode,
        payments: [{ method: body.paymentMethod, amount: order.totalAmount, reference: 'CONSUMER-PAY' }],
        markCompleted: false,
      });
    }

    return order;
  }

  async trackOrderPublic(orderNumber: string) {
    return this.prisma.order.findUnique({
      where: { orderNumber },
      include: { items: true, kitchenTickets: true, table: true, invoice: true },
    });
  }

  async getMyProfileAndOrders(userId: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { userId },
      include: {
        orders: {
          include: { items: true, invoice: true, table: true, kitchenTickets: true },
          orderBy: { createdAt: 'desc' },
          take: 25,
        },
        reservations: {
          include: { table: true },
          orderBy: { reservedAt: 'desc' },
          take: 10,
        },
      },
    });
    return customer;
  }

  async createConsumerReservation(
    userId: string | undefined,
    body: { branchId: string; customerName: string; customerPhone: string; partySize: number; reservedAt: string; notes?: string },
  ) {
    const branch = await this.prisma.branch.findUnique({ where: { id: body.branchId } });
    if (!branch) throw new BadRequestException('Invalid branch');
    const customer = userId ? await this.prisma.customer.findUnique({ where: { userId } }) : null;

    return this.prisma.reservation.create({
      data: {
        restaurantId: branch.restaurantId,
        branchId: branch.id,
        customerId: customer?.id ?? null,
        customerName: body.customerName,
        customerPhone: body.customerPhone,
        partySize: Number(body.partySize),
        reservedAt: new Date(body.reservedAt),
        notes: body.notes ?? null,
      },
    });
  }
}
