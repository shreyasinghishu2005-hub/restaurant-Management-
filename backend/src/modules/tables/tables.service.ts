import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import * as QRCode from 'qrcode';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.module';

export const TABLE_STATUSES = [
  'AVAILABLE',
  'OCCUPIED',
  'RESERVED',
  'WAITING_FOR_ORDER',
  'FOOD_PREPARING',
  'BILLING_PENDING',
  'CLEANING',
] as const;

@Injectable()
export class TablesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async getTables(restaurantId: string, branchId: string | null) {
    const where: any = { restaurantId };
    if (branchId) where.branchId = branchId;
    const tables = await this.prisma.diningTable.findMany({
      where,
      include: {
        orders: {
          where: { status: { notIn: ['COMPLETED', 'CANCELLED'] } },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
        reservations: {
          where: { status: 'CONFIRMED' },
          orderBy: { reservedAt: 'asc' },
          take: 1,
        },
      },
      orderBy: { tableNumber: 'asc' },
    });

    return tables.map((t) => {
      const activeOrder = t.orders[0] ?? null;
      return {
        ...t,
        activeOrder,
        totalBill: activeOrder?.totalAmount ?? 0,
        nextReservation: t.reservations[0] ?? null,
      };
    });
  }

  async createTable(
    restaurantId: string,
    branchId: string,
    body: { tableNumber: string; seatingCapacity?: number; zone?: string },
  ) {
    const branch = await this.prisma.branch.findFirst({ where: { id: branchId, restaurantId } });
    if (!branch) throw new BadRequestException('Invalid branch');
    const qrToken = `qr-${branch.code.toLowerCase()}-${body.tableNumber.toLowerCase()}-${Date.now().toString(36)}`;
    const table = await this.prisma.diningTable.create({
      data: {
        restaurantId,
        branchId,
        tableNumber: body.tableNumber.toUpperCase(),
        seatingCapacity: Number(body.seatingCapacity ?? 4),
        zone: body.zone ?? 'MAIN_HALL',
        qrToken,
      },
    });
    this.realtime.emitBranchEvent(restaurantId, branchId, 'table.updated', table);
    return table;
  }

  async updateStatus(restaurantId: string, id: string, status: string) {
    if (!TABLE_STATUSES.includes(status as any)) {
      throw new BadRequestException(`Invalid status. Allowed: ${TABLE_STATUSES.join(', ')}`);
    }
    const table = await this.prisma.diningTable.findFirst({ where: { id, restaurantId } });
    if (!table) throw new NotFoundException('Table not found');
    const updated = await this.prisma.diningTable.update({
      where: { id },
      data: {
        status,
        ...(status === 'AVAILABLE'
          ? { currentCustomerName: null, currentOrderId: null, reservationTime: null }
          : {}),
      },
    });
    this.realtime.emitBranchEvent(restaurantId, table.branchId, 'table.updated', updated);
    return updated;
  }

  async checkIn(
    restaurantId: string,
    id: string,
    body: { customerName: string; waiterId?: string; waiterName?: string },
  ) {
    const table = await this.prisma.diningTable.findFirst({ where: { id, restaurantId } });
    if (!table) throw new NotFoundException('Table not found');
    const updated = await this.prisma.diningTable.update({
      where: { id },
      data: {
        status: 'WAITING_FOR_ORDER',
        currentCustomerName: body.customerName,
        assignedWaiterId: body.waiterId ?? table.assignedWaiterId,
        assignedWaiterName: body.waiterName ?? table.assignedWaiterName,
      },
    });
    this.realtime.emitBranchEvent(restaurantId, table.branchId, 'table.updated', updated);
    return updated;
  }

  async transferTable(restaurantId: string, fromTableId: string, toTableId: string) {
    if (fromTableId === toTableId) throw new BadRequestException('Choose two different tables');
    const [from, to] = await Promise.all([
      this.prisma.diningTable.findFirst({ where: { id: fromTableId, restaurantId } }),
      this.prisma.diningTable.findFirst({ where: { id: toTableId, restaurantId } }),
    ]);
    if (!from || !to) throw new NotFoundException('Table not found');
    if (to.status !== 'AVAILABLE') {
      throw new BadRequestException(`Destination table ${to.tableNumber} is not AVAILABLE`);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.order.updateMany({
        where: { tableId: from.id, status: { notIn: ['COMPLETED', 'CANCELLED'] } },
        data: { tableId: to.id },
      });
      await tx.diningTable.update({
        where: { id: to.id },
        data: {
          status: from.status === 'AVAILABLE' ? 'OCCUPIED' : from.status,
          currentCustomerName: from.currentCustomerName,
          currentOrderId: from.currentOrderId,
          assignedWaiterId: from.assignedWaiterId,
          assignedWaiterName: from.assignedWaiterName,
        },
      });
      await tx.diningTable.update({
        where: { id: from.id },
        data: {
          status: 'CLEANING',
          currentCustomerName: null,
          currentOrderId: null,
        },
      });
    });

    this.realtime.emitBranchEvent(restaurantId, from.branchId, 'table.updated', {
      transferred: { from: from.tableNumber, to: to.tableNumber },
    });
    return { message: `Transferred table ${from.tableNumber} to ${to.tableNumber}` };
  }

  async mergeTables(restaurantId: string, primaryTableId: string, secondaryTableId: string) {
    if (primaryTableId === secondaryTableId) {
      throw new BadRequestException('Cannot merge a table with itself');
    }
    const [primary, secondary] = await Promise.all([
      this.prisma.diningTable.findFirst({ where: { id: primaryTableId, restaurantId } }),
      this.prisma.diningTable.findFirst({ where: { id: secondaryTableId, restaurantId } }),
    ]);
    if (!primary || !secondary) throw new NotFoundException('Table not found');

    await this.prisma.$transaction(async (tx) => {
      await tx.order.updateMany({
        where: { tableId: secondary.id, status: { notIn: ['COMPLETED', 'CANCELLED'] } },
        data: { tableId: primary.id },
      });
      await tx.diningTable.update({
        where: { id: secondary.id },
        data: {
          status: 'OCCUPIED',
          mergedWithId: primary.id,
          currentCustomerName: `Merged → ${primary.tableNumber}`,
        },
      });
      await tx.diningTable.update({
        where: { id: primary.id },
        data: {
          status: primary.status === 'AVAILABLE' ? 'OCCUPIED' : primary.status,
        },
      });
    });

    this.realtime.emitBranchEvent(restaurantId, primary.branchId, 'table.updated', {
      merged: { primary: primary.tableNumber, secondary: secondary.tableNumber },
    });
    return { message: `Merged ${secondary.tableNumber} into ${primary.tableNumber}` };
  }

  async getTableQr(restaurantId: string, id: string, origin = 'http://127.0.0.1:3000') {
    const table = await this.prisma.diningTable.findFirst({
      where: { id, restaurantId },
      include: { branch: true, restaurant: true },
    });
    if (!table) throw new NotFoundException('Table not found');
    const url = `${origin}/order/qr/${table.branchId}/${table.id}?token=${table.qrToken}`;
    const svg = await QRCode.toString(url, { type: 'svg', margin: 1 });
    const dataUrl = await QRCode.toDataURL(url, { margin: 1, width: 260 });
    return {
      tableId: table.id,
      tableNumber: table.tableNumber,
      branchName: table.branch.name,
      qrToken: table.qrToken,
      url,
      svg,
      dataUrl,
    };
  }

  async resolvePublicQr(branchId: string, tableId: string) {
    const table = await this.prisma.diningTable.findFirst({
      where: { id: tableId, branchId },
      include: {
        branch: true,
        restaurant: true,
      },
    });
    if (!table) throw new NotFoundException('QR table not found');
    const categories = await this.prisma.category.findMany({
      where: { restaurantId: table.restaurantId, isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    const menuItems = await this.prisma.menuItem.findMany({
      where: { restaurantId: table.restaurantId, isAvailable: true },
      include: { category: true },
      orderBy: { name: 'asc' },
    });
    return {
      restaurant: { id: table.restaurant.id, name: table.restaurant.name, address: table.restaurant.address },
      branch: { id: table.branch.id, name: table.branch.name, location: table.branch.location },
      table: {
        id: table.id,
        tableNumber: table.tableNumber,
        seatingCapacity: table.seatingCapacity,
        zone: table.zone,
        status: table.status,
      },
      categories,
      menuItems: menuItems.map((m) => ({
        ...m,
        effectivePrice: m.isDynamicPricing && m.dynamicPrice ? m.dynamicPrice : m.price,
        variants: JSON.parse(m.variantsJson || '[]'),
        addons: JSON.parse(m.addonsJson || '[]'),
      })),
    };
  }

  async getReservations(restaurantId: string, branchId: string | null) {
    const where: any = { restaurantId };
    if (branchId) where.branchId = branchId;
    return this.prisma.reservation.findMany({
      where,
      include: { table: true },
      orderBy: { reservedAt: 'asc' },
    });
  }

  async createReservation(
    restaurantId: string,
    branchId: string,
    body: {
      tableId?: string;
      customerId?: string;
      customerName: string;
      customerPhone: string;
      partySize: number;
      reservedAt: string;
      notes?: string;
    },
  ) {
    const resv = await this.prisma.reservation.create({
      data: {
        restaurantId,
        branchId,
        tableId: body.tableId ?? null,
        customerId: body.customerId ?? null,
        customerName: body.customerName,
        customerPhone: body.customerPhone,
        partySize: Number(body.partySize),
        reservedAt: new Date(body.reservedAt),
        notes: body.notes ?? null,
      },
    });
    if (body.tableId) {
      await this.prisma.diningTable.updateMany({
        where: { id: body.tableId, restaurantId, status: 'AVAILABLE' },
        data: {
          status: 'RESERVED',
          currentCustomerName: body.customerName,
          reservationTime: new Date(body.reservedAt),
        },
      });
    }
    return resv;
  }

  async updateReservationStatus(restaurantId: string, id: string, status: string) {
    return this.prisma.reservation.updateMany({
      where: { id, restaurantId },
      data: { status },
    });
  }
}
