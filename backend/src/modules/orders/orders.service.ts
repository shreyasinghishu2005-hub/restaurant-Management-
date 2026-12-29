import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit.module';
import { RealtimeGateway } from '../realtime/realtime.module';

export const ORDER_TYPES = ['DINE_IN', 'TAKEAWAY', 'HOME_DELIVERY', 'ONLINE', 'QR_ORDERING'] as const;
export const ORDER_LIFECYCLE = [
  'NEW',
  'ACCEPTED',
  'SENT_TO_KOT',
  'PREPARING',
  'READY_TO_SERVE',
  'COMPLETED',
  'CANCELLED',
] as const;

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async listOrders(restaurantId: string, branchId: string | null, status?: string) {
    const where: any = { restaurantId };
    if (branchId) where.branchId = branchId;
    if (status && status !== 'ALL') where.status = status;
    return this.prisma.order.findMany({
      where,
      include: {
        items: true,
        table: true,
        customer: true,
        kitchenTickets: true,
        payments: true,
        invoice: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 120,
    });
  }

  async getOrder(restaurantId: string, id: string) {
    const order = await this.prisma.order.findFirst({
      where: { id, restaurantId },
      include: {
        items: { include: { menuItem: true } },
        table: true,
        customer: true,
        kitchenTickets: true,
        payments: true,
        invoice: true,
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async createOrder(params: {
    restaurantId: string;
    branchId: string;
    userId?: string;
    userName?: string;
    orderType: string;
    tableId?: string;
    customerId?: string;
    customerName?: string;
    customerPhone?: string;
    deliveryAddress?: string;
    notes?: string;
    sendToKitchenImmediately?: boolean;
    discountAmount?: number;
    discountReason?: string;
    items: Array<{
      menuItemId: string;
      quantity: number;
      variantName?: string;
      addons?: Array<{ name: string; price: number }>;
      specialInstructions?: string;
    }>;
  }) {
    if (!params.items || params.items.length === 0) {
      throw new BadRequestException('Order must contain at least one menu item');
    }

    const menuItems = await this.prisma.menuItem.findMany({
      where: {
        restaurantId: params.restaurantId,
        id: { in: params.items.map((i) => i.menuItemId) },
      },
    });
    const menuMap = new Map(menuItems.map((m) => [m.id, m]));

    let subtotal = 0;
    const preparedItems = params.items.map((reqItem) => {
      const menu = menuMap.get(reqItem.menuItemId);
      if (!menu) throw new BadRequestException(`Menu item ${reqItem.menuItemId} not found`);
      if (!menu.isAvailable) {
        throw new BadRequestException(`${menu.name} is currently unavailable`);
      }

      const basePrice = menu.isDynamicPricing && menu.dynamicPrice ? menu.dynamicPrice : menu.price;
      let variantDelta = 0;
      if (reqItem.variantName) {
        const variants: Array<{ name: string; priceDelta: number }> = JSON.parse(menu.variantsJson || '[]');
        const found = variants.find((v) => v.name === reqItem.variantName);
        if (found) variantDelta = Number(found.priceDelta || 0);
      }
      const addonsTotal = (reqItem.addons ?? []).reduce((s, a) => s + Number(a.price || 0), 0);
      const unitPrice = Math.max(0, basePrice + variantDelta + addonsTotal);
      const qty = Math.max(1, Number(reqItem.quantity));
      const totalPrice = Number((unitPrice * qty).toFixed(2));
      subtotal += totalPrice;

      return {
        menuItemId: menu.id,
        itemName: menu.name,
        quantity: qty,
        unitPrice,
        variantName: reqItem.variantName ?? null,
        addonsJson: JSON.stringify(reqItem.addons ?? []),
        specialInstructions: reqItem.specialInstructions ?? null,
        station: menu.station,
        kdsStatus: 'PENDING',
        totalPrice,
      };
    });

    const discountAmount = Math.max(0, Number(params.discountAmount ?? 0));
    const taxable = Math.max(0, subtotal - discountAmount);
    const taxAmount = Number((taxable * 0.05).toFixed(2));
    const totalAmount = Number((taxable + taxAmount).toFixed(2));
    const orderNumber = `ORD-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`;
    const initialStatus = params.sendToKitchenImmediately ? 'SENT_TO_KOT' : 'NEW';

    const order = await this.prisma.order.create({
      data: {
        restaurantId: params.restaurantId,
        branchId: params.branchId,
        orderNumber,
        orderType: ORDER_TYPES.includes(params.orderType as any) ? params.orderType : 'DINE_IN',
        status: initialStatus,
        tableId: params.tableId ?? null,
        customerId: params.customerId ?? null,
        waiterId: params.userId ?? null,
        customerName: params.customerName ?? null,
        customerPhone: params.customerPhone ?? null,
        deliveryAddress: params.deliveryAddress ?? null,
        subtotal: Number(subtotal.toFixed(2)),
        discountAmount,
        discountReason: params.discountReason ?? null,
        taxAmount,
        totalAmount,
        notes: params.notes ?? null,
        items: { create: preparedItems },
      },
      include: { items: true, table: true },
    });

    // Update table state if dine-in / QR
    if (params.tableId) {
      await this.prisma.diningTable.updateMany({
        where: { id: params.tableId, restaurantId: params.restaurantId },
        data: {
          status: params.sendToKitchenImmediately ? 'FOOD_PREPARING' : 'OCCUPIED',
          currentOrderId: order.id,
          currentCustomerName: params.customerName ?? undefined,
        },
      });
    }

    // Create station-wise KOT tickets & trigger Recipe BOM stock deduction when sent to kitchen
    if (params.sendToKitchenImmediately) {
      await this.createStationKotsAndDeductInventory(order.id);
    }

    await this.audit.log({
      restaurantId: params.restaurantId,
      branchId: params.branchId,
      userId: params.userId,
      userName: params.userName,
      action: 'CREATE_ORDER',
      entity: 'Order',
      entityId: order.id,
      details: `${order.orderNumber} (${order.orderType}) total ₹${order.totalAmount}`,
    });

    const fullOrder = await this.getOrder(params.restaurantId, order.id);
    this.realtime.emitBranchEvent(params.restaurantId, params.branchId, 'order.created', fullOrder);
    return fullOrder;
  }

  async createStationKotsAndDeductInventory(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: true,
        kitchenTickets: true,
      },
    });
    if (!order) return;

    // Group items by KDS station
    const stations = Array.from(new Set(order.items.map((i) => i.station)));
    for (const station of stations) {
      const exists = order.kitchenTickets.find((kt) => kt.station === station);
      if (!exists) {
        const ticket = await this.prisma.kitchenTicket.create({
          data: {
            restaurantId: order.restaurantId,
            branchId: order.branchId,
            orderId: order.id,
            ticketNumber: `KOT-${order.orderNumber.slice(-6)}-${station.slice(0, 4)}`,
            station,
            priority: order.orderType === 'QR_ORDERING' || order.orderType === 'DINE_IN' ? 'HIGH' : 'NORMAL',
            status: 'QUEUED',
          },
        });
        this.realtime.emitBranchEvent(order.restaurantId, order.branchId, 'kds.ticket_created', ticket);
      }
    }

    // Automatic Recipe/BOM ingredient deduction (once per order)
    if (!order.inventoryDeducted) {
      await this.deductRecipeStock(order.id);
    }
  }

  async deductRecipeStock(orderId: string) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            menuItem: {
              include: {
                recipe: {
                  include: {
                    recipeItems: { include: { ingredient: true } },
                  },
                },
              },
            },
          },
        },
      },
    });
    if (!order || order.inventoryDeducted) return;

    const lowStockAlerts: Array<{ ingredientName: string; remaining: number; unit: string }> = [];

    await this.prisma.$transaction(async (tx) => {
      for (const orderItem of order.items) {
        const recipe = orderItem.menuItem?.recipe;
        if (!recipe) continue;

        for (const ri of recipe.recipeItems) {
          const deductQty = Number((ri.quantity * orderItem.quantity).toFixed(3));
          const inv = await tx.inventory.findUnique({
            where: {
              branchId_ingredientId: {
                branchId: order.branchId,
                ingredientId: ri.ingredientId,
              },
            },
          });

          const currentStock = inv?.availableStock ?? 0;
          const nextStock = Math.max(0, Number((currentStock - deductQty).toFixed(3)));

          if (inv) {
            await tx.inventory.update({
              where: { id: inv.id },
              data: { availableStock: nextStock },
            });
          } else {
            await tx.inventory.create({
              data: {
                restaurantId: order.restaurantId,
                branchId: order.branchId,
                ingredientId: ri.ingredientId,
                availableStock: 0,
              },
            });
          }

          await tx.stockMovement.create({
            data: {
              restaurantId: order.restaurantId,
              branchId: order.branchId,
              ingredientId: ri.ingredientId,
              movementType: 'OUT',
              quantity: deductQty,
              reason: `BOM auto-deduction for ${orderItem.itemName} x${orderItem.quantity} (${order.orderNumber})`,
              referenceId: order.id,
            },
          });

          if (nextStock <= ri.ingredient.reorderLevel) {
            lowStockAlerts.push({
              ingredientName: ri.ingredient.name,
              remaining: nextStock,
              unit: ri.ingredient.unit,
            });
          }
        }
      }

      await tx.order.update({
        where: { id: order.id },
        data: { inventoryDeducted: true },
      });
    });

    for (const alert of lowStockAlerts) {
      await this.prisma.notification.create({
        data: {
          restaurantId: order.restaurantId,
          branchId: order.branchId,
          targetRole: 'OWNER',
          title: `Low Stock: ${alert.ingredientName}`,
          message: `${alert.ingredientName} dropped to ${alert.remaining} ${alert.unit} after order ${order.orderNumber}.`,
          type: 'LOW_STOCK',
        },
      });
      this.realtime.emitBranchEvent(order.restaurantId, order.branchId, 'inventory.low_stock', alert);
    }
  }

  async updateStatus(restaurantId: string, id: string, status: string, userId?: string, userName?: string) {
    if (!ORDER_LIFECYCLE.includes(status as any)) {
      throw new BadRequestException(`Invalid status. Allowed: ${ORDER_LIFECYCLE.join(', ')}`);
    }
    const order = await this.prisma.order.findFirst({ where: { id, restaurantId } });
    if (!order) throw new NotFoundException('Order not found');

    const updated = await this.prisma.order.update({
      where: { id },
      data: { status },
    });

    if (status === 'SENT_TO_KOT' || status === 'PREPARING') {
      await this.createStationKotsAndDeductInventory(id);
    }

    if (order.tableId) {
      const tableStatusMap: Record<string, string> = {
        ACCEPTED: 'OCCUPIED',
        SENT_TO_KOT: 'FOOD_PREPARING',
        PREPARING: 'FOOD_PREPARING',
        READY_TO_SERVE: 'BILLING_PENDING',
        COMPLETED: 'CLEANING',
        CANCELLED: 'AVAILABLE',
      };
      if (tableStatusMap[status]) {
        await this.prisma.diningTable.updateMany({
          where: { id: order.tableId, restaurantId },
          data: { status: tableStatusMap[status] },
        });
      }
    }

    await this.audit.log({
      restaurantId,
      branchId: order.branchId,
      userId,
      userName,
      action: 'ORDER_STATUS_CHANGE',
      entity: 'Order',
      entityId: id,
      details: `${order.orderNumber}: ${order.status} -> ${status}`,
    });

    const full = await this.getOrder(restaurantId, id);
    this.realtime.emitBranchEvent(restaurantId, order.branchId, 'order.status_changed', full);
    return full;
  }

  async addItemToOrder(
    restaurantId: string,
    orderId: string,
    body: { menuItemId: string; quantity: number; specialInstructions?: string },
  ) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, restaurantId } });
    if (!order) throw new NotFoundException('Order not found');
    const menu = await this.prisma.menuItem.findFirst({
      where: { id: body.menuItemId, restaurantId },
    });
    if (!menu) throw new NotFoundException('Menu item not found');

    const unitPrice = menu.isDynamicPricing && menu.dynamicPrice ? menu.dynamicPrice : menu.price;
    const qty = Math.max(1, Number(body.quantity));
    const totalPrice = Number((unitPrice * qty).toFixed(2));

    await this.prisma.orderItem.create({
      data: {
        orderId,
        menuItemId: menu.id,
        itemName: menu.name,
        quantity: qty,
        unitPrice,
        specialInstructions: body.specialInstructions ?? null,
        station: menu.station,
        totalPrice,
      },
    });

    return this.recalculateOrderTotals(restaurantId, orderId);
  }

  async applyDiscount(restaurantId: string, orderId: string, discountAmount: number, discountReason?: string) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, restaurantId } });
    if (!order) throw new NotFoundException('Order not found');

    await this.prisma.order.update({
      where: { id: orderId },
      data: {
        discountAmount: Math.max(0, Number(discountAmount)),
        discountReason: discountReason ?? 'Manual Discount',
      },
    });
    return this.recalculateOrderTotals(restaurantId, orderId);
  }

  async cancelOrder(restaurantId: string, orderId: string, cancelReason: string, userId?: string, userName?: string) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, restaurantId } });
    if (!order) throw new NotFoundException('Order not found');
    if (!cancelReason || !cancelReason.trim()) {
      throw new BadRequestException('Cancellation reason is required');
    }

    await this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'CANCELLED', cancelReason },
    });
    if (order.tableId) {
      await this.prisma.diningTable.updateMany({
        where: { id: order.tableId, restaurantId },
        data: { status: 'AVAILABLE', currentOrderId: null, currentCustomerName: null },
      });
    }
    await this.audit.log({
      restaurantId,
      branchId: order.branchId,
      userId,
      userName,
      action: 'CANCEL_ORDER',
      entity: 'Order',
      entityId: orderId,
      details: `Cancelled ${order.orderNumber}: ${cancelReason}`,
    });
    const full = await this.getOrder(restaurantId, orderId);
    this.realtime.emitBranchEvent(restaurantId, order.branchId, 'order.status_changed', full);
    return full;
  }

  async splitOrder(restaurantId: string, orderId: string, itemIds: string[]) {
    const source = await this.getOrder(restaurantId, orderId);
    if (!itemIds || itemIds.length === 0 || itemIds.length >= source.items.length) {
      throw new BadRequestException('Select a strict subset of order items to split into a separate order');
    }

    const newOrderNumber = `${source.orderNumber}-S1`;
    const newOrder = await this.prisma.order.create({
      data: {
        restaurantId: source.restaurantId,
        branchId: source.branchId,
        orderNumber: newOrderNumber,
        orderType: source.orderType,
        status: source.status,
        tableId: source.tableId,
        customerId: source.customerId,
        customerName: source.customerName ? `${source.customerName} (Split)` : 'Split Guest',
        splitFromOrderId: source.id,
        inventoryDeducted: source.inventoryDeducted,
      },
    });

    await this.prisma.orderItem.updateMany({
      where: { id: { in: itemIds }, orderId: source.id },
      data: { orderId: newOrder.id },
    });

    await this.recalculateOrderTotals(restaurantId, source.id);
    const updatedNew = await this.recalculateOrderTotals(restaurantId, newOrder.id);
    return { sourceOrderId: source.id, splitOrder: updatedNew };
  }

  async mergeOrders(restaurantId: string, primaryOrderId: string, secondaryOrderId: string) {
    if (primaryOrderId === secondaryOrderId) {
      throw new BadRequestException('Select two distinct orders to merge');
    }
    const [primary, secondary] = await Promise.all([
      this.getOrder(restaurantId, primaryOrderId),
      this.getOrder(restaurantId, secondaryOrderId),
    ]);

    await this.prisma.orderItem.updateMany({
      where: { orderId: secondary.id },
      data: { orderId: primary.id },
    });
    await this.prisma.order.update({
      where: { id: secondary.id },
      data: { status: 'CANCELLED', cancelReason: `Merged into ${primary.orderNumber}` },
    });
    await this.prisma.order.update({
      where: { id: primary.id },
      data: { mergedFromOrderId: secondary.id },
    });

    return this.recalculateOrderTotals(restaurantId, primary.id);
  }

  async reprintKotOrBill(restaurantId: string, orderId: string, docType: 'KOT' | 'BILL', userId?: string, userName?: string) {
    const order = await this.prisma.order.findFirst({ where: { id: orderId, restaurantId } });
    if (!order) throw new NotFoundException('Order not found');
    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: { reprintCount: { increment: 1 } },
    });
    await this.audit.log({
      restaurantId,
      branchId: order.branchId,
      userId,
      userName,
      action: `REPRINT_${docType}`,
      entity: 'Order',
      entityId: orderId,
      details: `Reprinted ${docType} #${updated.reprintCount} for ${order.orderNumber}`,
    });
    return { message: `${docType} reprinted (#${updated.reprintCount})`, reprintCount: updated.reprintCount };
  }

  async recalculateOrderTotals(restaurantId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, restaurantId },
      include: { items: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    const subtotal = Number(order.items.reduce((s, i) => s + i.totalPrice, 0).toFixed(2));
    const taxable = Math.max(0, subtotal - order.discountAmount);
    const taxAmount = Number((taxable * 0.05).toFixed(2));
    const totalAmount = Number((taxable + taxAmount).toFixed(2));

    await this.prisma.order.update({
      where: { id: orderId },
      data: { subtotal, taxAmount, totalAmount },
    });
    return this.getOrder(restaurantId, orderId);
  }
}
