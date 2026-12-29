import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit.module';

@Injectable()
export class MenuService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getCategories(restaurantId: string) {
    return this.prisma.category.findMany({
      where: { restaurantId },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async createCategory(restaurantId: string, body: { name: string; description?: string; sortOrder?: number }) {
    return this.prisma.category.create({
      data: {
        restaurantId,
        name: body.name,
        description: body.description ?? '',
        sortOrder: body.sortOrder ?? 10,
      },
    });
  }

  async getMenuItems(restaurantId: string, query?: { categoryId?: string; isVeg?: string; search?: string }) {
    const where: any = { restaurantId };
    if (query?.categoryId) where.categoryId = query.categoryId;
    if (query?.isVeg === 'true') where.isVeg = true;
    if (query?.isVeg === 'false') where.isVeg = false;

    const items = await this.prisma.menuItem.findMany({
      where,
      include: {
        category: true,
        recipe: { include: { recipeItems: { include: { ingredient: true } } } },
      },
      orderBy: [{ category: { sortOrder: 'asc' } }, { name: 'asc' }],
    });

    const filtered = query?.search
      ? items.filter(
          (i) =>
            i.name.toLowerCase().includes(query.search!.toLowerCase()) ||
            i.description.toLowerCase().includes(query.search!.toLowerCase()),
        )
      : items;

    return filtered.map((item) => ({
      ...item,
      effectivePrice: item.isDynamicPricing && item.dynamicPrice ? item.dynamicPrice : item.price,
      variants: JSON.parse(item.variantsJson || '[]'),
      addons: JSON.parse(item.addonsJson || '[]'),
      comboItems: JSON.parse(item.comboItemsJson || '[]'),
    }));
  }

  async createMenuItem(restaurantId: string, body: any) {
    const item = await this.prisma.menuItem.create({
      data: {
        restaurantId,
        branchId: body.branchId ?? null,
        categoryId: body.categoryId,
        name: body.name,
        description: body.description ?? '',
        price: Number(body.price),
        isVeg: body.isVeg ?? true,
        isAvailable: body.isAvailable ?? true,
        isSeasonal: body.isSeasonal ?? false,
        isCombo: body.isCombo ?? false,
        imageUrl: body.imageUrl ?? null,
        station: body.station ?? 'MAIN_KITCHEN',
        prepTimeMins: Number(body.prepTimeMins ?? 15),
        variantsJson: JSON.stringify(body.variants ?? []),
        addonsJson: JSON.stringify(body.addons ?? []),
        comboItemsJson: JSON.stringify(body.comboItems ?? []),
      },
      include: { category: true },
    });
    return {
      ...item,
      effectivePrice: item.price,
      variants: JSON.parse(item.variantsJson),
      addons: JSON.parse(item.addonsJson),
      comboItems: JSON.parse(item.comboItemsJson),
    };
  }

  async toggleAvailability(restaurantId: string, id: string, isAvailable: boolean) {
    const existing = await this.prisma.menuItem.findFirst({ where: { id, restaurantId } });
    if (!existing) throw new NotFoundException('Menu item not found');
    return this.prisma.menuItem.update({ where: { id }, data: { isAvailable } });
  }

  async updateDynamicPrice(
    restaurantId: string,
    id: string,
    userId: string,
    userName: string,
    body: { isDynamicPricing: boolean; dynamicPrice?: number },
  ) {
    const existing = await this.prisma.menuItem.findFirst({ where: { id, restaurantId } });
    if (!existing) throw new NotFoundException('Menu item not found');

    const updated = await this.prisma.menuItem.update({
      where: { id },
      data: {
        isDynamicPricing: body.isDynamicPricing,
        dynamicPrice: body.dynamicPrice !== undefined ? Number(body.dynamicPrice) : existing.dynamicPrice,
      },
    });
    await this.audit.log({
      restaurantId,
      userId,
      userName,
      action: 'DYNAMIC_PRICING_UPDATE',
      entity: 'MenuItem',
      entityId: id,
      details: `${existing.name}: dynamic=${body.isDynamicPricing}, price=${body.dynamicPrice}`,
    });
    return updated;
  }

  async getRecipe(restaurantId: string, menuItemId: string) {
    const item = await this.prisma.menuItem.findFirst({ where: { id: menuItemId, restaurantId } });
    if (!item) throw new NotFoundException('Menu item not found');
    return this.prisma.recipe.findUnique({
      where: { menuItemId },
      include: { recipeItems: { include: { ingredient: true } } },
    });
  }

  async upsertRecipe(
    restaurantId: string,
    menuItemId: string,
    items: Array<{ ingredientId: string; quantity: number }>,
    notes?: string,
  ) {
    const item = await this.prisma.menuItem.findFirst({ where: { id: menuItemId, restaurantId } });
    if (!item) throw new NotFoundException('Menu item not found');

    const recipe = await this.prisma.recipe.upsert({
      where: { menuItemId },
      update: { notes: notes ?? undefined },
      create: { restaurantId, menuItemId, notes: notes ?? 'Recipe BOM' },
    });

    await this.prisma.recipeItem.deleteMany({ where: { recipeId: recipe.id } });
    if (items.length > 0) {
      await this.prisma.recipeItem.createMany({
        data: items.map((ri) => ({
          recipeId: recipe.id,
          ingredientId: ri.ingredientId,
          quantity: Number(ri.quantity),
        })),
      });
    }
    return this.getRecipe(restaurantId, menuItemId);
  }
}
