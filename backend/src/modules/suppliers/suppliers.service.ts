import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class SuppliersService {
  constructor(private readonly prisma: PrismaService) {}

  async listSuppliers(restaurantId: string) {
    return this.prisma.supplier.findMany({
      where: { restaurantId },
      include: {
        materialPrices: { include: { ingredient: true } },
        purchaseOrders: { orderBy: { createdAt: 'desc' }, take: 5 },
      },
      orderBy: { supplierName: 'asc' },
    });
  }

  async createSupplier(restaurantId: string, body: any) {
    return this.prisma.supplier.create({
      data: {
        restaurantId,
        supplierName: body.supplierName,
        contactPerson: body.contactPerson,
        phone: body.phone,
        email: body.email ?? null,
        address: body.address ?? null,
        rating: Number(body.rating ?? 4.5),
        paymentTerms: body.paymentTerms ?? 'NET_15',
      },
    });
  }

  async getPriceComparison(restaurantId: string) {
    const ingredients = await this.prisma.ingredient.findMany({
      where: { restaurantId },
      include: {
        supplierPrices: {
          include: { supplier: true },
          orderBy: { unitPrice: 'asc' },
        },
      },
    });

    return ingredients
      .filter((ing) => ing.supplierPrices.length > 0)
      .map((ing) => ({
        ingredientId: ing.id,
        ingredientName: ing.name,
        unit: ing.unit,
        offers: ing.supplierPrices.map((sp, idx) => ({
          supplierId: sp.supplierId,
          supplierName: sp.supplier.supplierName,
          unitPrice: sp.unitPrice,
          leadTimeDays: sp.leadTimeDays,
          isBestPrice: idx === 0,
        })),
      }));
  }

  async listPurchaseOrders(restaurantId: string, branchId: string | null) {
    const where: any = { restaurantId };
    if (branchId) where.branchId = branchId;
    return this.prisma.purchaseOrder.findMany({
      where,
      include: { supplier: true, items: { include: { ingredient: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createPurchaseOrder(
    restaurantId: string,
    branchId: string,
    body: {
      supplierId: string;
      expectedDelivery?: string;
      items: Array<{ ingredientId: string; quantity: number; unitPrice: number }>;
    },
  ) {
    const poItems = body.items.map((item) => ({
      ingredientId: item.ingredientId,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
      totalPrice: Number((Number(item.quantity) * Number(item.unitPrice)).toFixed(2)),
    }));
    const totalAmount = Number(poItems.reduce((s, i) => s + i.totalPrice, 0).toFixed(2));
    const poNumber = `PO-${Date.now().toString().slice(-6)}`;

    return this.prisma.purchaseOrder.create({
      data: {
        restaurantId,
        branchId,
        supplierId: body.supplierId,
        poNumber,
        status: 'ORDERED',
        paymentStatus: 'UNPAID',
        totalAmount,
        expectedDelivery: body.expectedDelivery ?? new Date(Date.now() + 86400000).toISOString().slice(0, 10),
        items: { create: poItems },
      },
      include: { supplier: true, items: { include: { ingredient: true } } },
    });
  }

  async receivePurchaseOrder(restaurantId: string, poId: string, invoiceNumber?: string) {
    const po = await this.prisma.purchaseOrder.findFirst({
      where: { id: poId, restaurantId },
      include: { items: true },
    });
    if (!po) throw new NotFoundException('Purchase Order not found');
    if (po.status === 'DELIVERED') return po;

    await this.prisma.$transaction(async (tx) => {
      for (const item of po.items) {
        const inv = await tx.inventory.upsert({
          where: { branchId_ingredientId: { branchId: po.branchId, ingredientId: item.ingredientId } },
          update: {
            availableStock: { increment: item.quantity },
            lastRestockedAt: new Date(),
          },
          create: {
            restaurantId,
            branchId: po.branchId,
            ingredientId: item.ingredientId,
            availableStock: item.quantity,
          },
        });
        await tx.stockMovement.create({
          data: {
            restaurantId,
            branchId: po.branchId,
            ingredientId: item.ingredientId,
            movementType: 'IN',
            quantity: item.quantity,
            reason: `Received PO ${po.poNumber}`,
            referenceId: po.id,
          },
        });
        void inv;
      }

      await tx.purchaseOrder.update({
        where: { id: po.id },
        data: {
          status: 'DELIVERED',
          deliveredAt: new Date(),
          invoiceNumber: invoiceNumber ?? `SUP-INV-${po.poNumber}`,
        },
      });
    });

    return this.prisma.purchaseOrder.findUnique({
      where: { id: po.id },
      include: { supplier: true, items: { include: { ingredient: true } } },
    });
  }

  async markPoPaid(restaurantId: string, poId: string) {
    const po = await this.prisma.purchaseOrder.findFirst({ where: { id: poId, restaurantId } });
    if (!po) throw new NotFoundException('Purchase Order not found');
    const updated = await this.prisma.purchaseOrder.update({
      where: { id: poId },
      data: { paymentStatus: 'PAID' },
    });
    await this.prisma.expense.create({
      data: {
        restaurantId,
        branchId: po.branchId,
        category: 'RAW_MATERIAL',
        title: `Supplier PO Payment ${po.poNumber}`,
        amount: po.totalAmount,
        expenseDate: new Date().toISOString().slice(0, 10),
        paymentMethod: 'BANK',
      },
    });
    return updated;
  }
}
