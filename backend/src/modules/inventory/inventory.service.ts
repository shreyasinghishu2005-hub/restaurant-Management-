import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.module';

@Injectable()
export class InventoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async getIngredients(restaurantId: string, branchId: string | null) {
    const ingredients = await this.prisma.ingredient.findMany({
      where: { restaurantId },
      include: {
        inventories: branchId ? { where: { branchId } } : true,
        supplierPrices: { include: { supplier: true } },
      },
      orderBy: { name: 'asc' },
    });

    const now = Date.now();
    return ingredients.map((ing) => {
      const availableStock = ing.inventories.reduce((s, inv) => s + inv.availableStock, 0);
      const isLowStock = availableStock <= ing.reorderLevel;
      const expiryMs = ing.expiryDate ? new Date(ing.expiryDate).getTime() : null;
      const daysToExpiry = expiryMs ? Math.ceil((expiryMs - now) / 86400000) : null;
      const isExpiringSoon = daysToExpiry !== null && daysToExpiry <= 7;

      return {
        ...ing,
        availableStock: Number(availableStock.toFixed(2)),
        isLowStock,
        daysToExpiry,
        isExpiringSoon,
      };
    });
  }

  async createIngredient(
    restaurantId: string,
    branchId: string,
    body: {
      name: string;
      unit: string;
      costPerUnit: number;
      reorderLevel: number;
      initialStock: number;
      expiryDate?: string;
    },
  ) {
    const ing = await this.prisma.ingredient.create({
      data: {
        restaurantId,
        branchId,
        name: body.name,
        unit: body.unit,
        costPerUnit: Number(body.costPerUnit),
        reorderLevel: Number(body.reorderLevel),
        expiryDate: body.expiryDate ?? null,
      },
    });
    await this.prisma.inventory.create({
      data: {
        restaurantId,
        branchId,
        ingredientId: ing.id,
        availableStock: Number(body.initialStock ?? 0),
      },
    });
    return ing;
  }

  async recordMovement(
    restaurantId: string,
    branchId: string,
    userId: string,
    body: { ingredientId: string; movementType: 'IN' | 'OUT' | 'WASTAGE' | 'ADJUSTMENT'; quantity: number; reason: string },
  ) {
    const ing = await this.prisma.ingredient.findFirst({ where: { id: body.ingredientId, restaurantId } });
    if (!ing) throw new NotFoundException('Ingredient not found');

    const qty = Math.abs(Number(body.quantity));
    if (qty <= 0) throw new BadRequestException('Quantity must be greater than zero');

    const inv = await this.prisma.inventory.upsert({
      where: { branchId_ingredientId: { branchId, ingredientId: ing.id } },
      update: {},
      create: { restaurantId, branchId, ingredientId: ing.id, availableStock: 0 },
    });

    const delta = body.movementType === 'IN' ? qty : -qty;
    const nextStock = Math.max(0, Number((inv.availableStock + delta).toFixed(3)));

    await this.prisma.inventory.update({
      where: { id: inv.id },
      data: {
        availableStock: nextStock,
        lastRestockedAt: body.movementType === 'IN' ? new Date() : inv.lastRestockedAt,
      },
    });

    const movement = await this.prisma.stockMovement.create({
      data: {
        restaurantId,
        branchId,
        ingredientId: ing.id,
        movementType: body.movementType,
        quantity: qty,
        reason: body.reason,
        createdByUserId: userId,
      },
    });

    if (nextStock <= ing.reorderLevel) {
      this.realtime.emitBranchEvent(restaurantId, branchId, 'inventory.low_stock', {
        ingredientName: ing.name,
        remaining: nextStock,
        unit: ing.unit,
      });
    }

    return { movement, availableStock: nextStock };
  }

  async getMovements(restaurantId: string, branchId: string | null) {
    const where: any = { restaurantId };
    if (branchId) where.branchId = branchId;
    return this.prisma.stockMovement.findMany({
      where,
      include: { ingredient: true },
      orderBy: { createdAt: 'desc' },
      take: 80,
    });
  }

  async getSmartAlerts(restaurantId: string, branchId: string | null) {
    const items = await this.getIngredients(restaurantId, branchId);
    const lowStock = items.filter((i) => i.isLowStock);
    const expiringSoon = items.filter((i) => i.isExpiringSoon);
    const wastageMovements = await this.prisma.stockMovement.findMany({
      where: {
        restaurantId,
        ...(branchId ? { branchId } : {}),
        movementType: 'WASTAGE',
      },
      include: { ingredient: true },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    return { lowStock, expiringSoon, wastageMovements };
  }
}
