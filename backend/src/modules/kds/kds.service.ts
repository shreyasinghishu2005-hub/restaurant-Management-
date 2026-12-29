import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.module';

@Injectable()
export class KdsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async getTickets(restaurantId: string, branchId: string | null, station?: string) {
    const where: any = { restaurantId };
    if (branchId) where.branchId = branchId;
    if (station && station !== 'ALL') where.station = station;

    const tickets = await this.prisma.kitchenTicket.findMany({
      where,
      include: {
        order: {
          include: {
            table: true,
            items: true,
          },
        },
      },
      orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
      take: 80,
    });

    return tickets.map((t) => ({
      ...t,
      stationItems: t.order.items.filter((i) => i.station === t.station),
    }));
  }

  async updateTicketStatus(restaurantId: string, ticketId: string, status: string) {
    const ticket = await this.prisma.kitchenTicket.findFirst({
      where: { id: ticketId, restaurantId },
      include: { order: { include: { table: true } } },
    });
    if (!ticket) throw new NotFoundException('Kitchen ticket not found');

    const now = new Date();
    const updated = await this.prisma.kitchenTicket.update({
      where: { id: ticketId },
      data: {
        status,
        startedAt: status === 'PREPARING' && !ticket.startedAt ? now : ticket.startedAt,
        readyAt: status === 'READY' ? now : ticket.readyAt,
      },
    });

    // Sync item-wise KDS status for this station
    await this.prisma.orderItem.updateMany({
      where: { orderId: ticket.orderId, station: ticket.station },
      data: { kdsStatus: status === 'READY' ? 'READY' : status === 'PREPARING' ? 'PREPARING' : 'PENDING' },
    });

    // Check if all tickets for the order are READY
    const siblingTickets = await this.prisma.kitchenTicket.findMany({
      where: { orderId: ticket.orderId },
    });
    const allReady = siblingTickets.length > 0 && siblingTickets.every((kt) => kt.status === 'READY');

    if (allReady) {
      await this.prisma.order.update({
        where: { id: ticket.orderId },
        data: { status: 'READY_TO_SERVE' },
      });
      if (ticket.order.tableId) {
        await this.prisma.diningTable.updateMany({
          where: { id: ticket.order.tableId },
          data: { status: 'BILLING_PENDING' },
        });
      }
      const tableLabel = ticket.order.table ? `Table ${ticket.order.table.tableNumber}` : ticket.order.orderType;
      const notif = await this.prisma.notification.create({
        data: {
          restaurantId,
          branchId: ticket.branchId,
          targetRole: 'WAITER',
          title: `Food Ready: ${tableLabel}`,
          message: `Order ${ticket.order.orderNumber} is Ready to Serve from kitchen!`,
          type: 'KDS_READY',
        },
      });
      this.realtime.emitBranchEvent(restaurantId, ticket.branchId, 'waiter.food_ready', notif);
    } else if (status === 'PREPARING') {
      await this.prisma.order.updateMany({
        where: { id: ticket.orderId, status: { in: ['NEW', 'ACCEPTED', 'SENT_TO_KOT'] } },
        data: { status: 'PREPARING' },
      });
    }

    this.realtime.emitBranchEvent(restaurantId, ticket.branchId, 'kds.ticket_updated', updated);
    return updated;
  }

  async updateItemStatus(restaurantId: string, ticketId: string, itemId: string, kdsStatus: string) {
    const ticket = await this.prisma.kitchenTicket.findFirst({ where: { id: ticketId, restaurantId } });
    if (!ticket) throw new NotFoundException('Kitchen ticket not found');

    const item = await this.prisma.orderItem.update({
      where: { id: itemId },
      data: { kdsStatus },
    });

    // If all station items are READY, automatically mark ticket READY
    const stationItems = await this.prisma.orderItem.findMany({
      where: { orderId: ticket.orderId, station: ticket.station },
    });
    if (stationItems.length > 0 && stationItems.every((si) => si.kdsStatus === 'READY')) {
      await this.updateTicketStatus(restaurantId, ticketId, 'READY');
    } else {
      this.realtime.emitBranchEvent(restaurantId, ticket.branchId, 'kds.ticket_updated', { ticketId, item });
    }
    return item;
  }
}
