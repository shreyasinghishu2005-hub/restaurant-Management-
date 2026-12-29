import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../../common/audit.module';

@Injectable()
export class RestaurantsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async getCurrent(restaurantId: string | null) {
    if (!restaurantId) {
      return this.prisma.restaurant.findFirst({ include: { branches: true } });
    }
    const rest = await this.prisma.restaurant.findUnique({
      where: { id: restaurantId },
      include: { branches: { orderBy: { createdAt: 'asc' } } },
    });
    if (!rest) throw new NotFoundException('Restaurant not found');
    return rest;
  }

  async getBranches(restaurantId: string) {
    return this.prisma.branch.findMany({
      where: { restaurantId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createBranch(
    restaurantId: string,
    userId: string,
    userName: string,
    body: { name: string; code: string; location: string; phone: string },
  ) {
    const branch = await this.prisma.branch.create({
      data: {
        restaurantId,
        name: body.name,
        code: body.code.toUpperCase(),
        location: body.location,
        phone: body.phone,
      },
    });
    await this.audit.log({
      restaurantId,
      branchId: branch.id,
      userId,
      userName,
      action: 'CREATE_BRANCH',
      entity: 'Branch',
      entityId: branch.id,
      details: `Added branch ${branch.name} (${branch.code})`,
    });
    return branch;
  }

  async toggleBranch(restaurantId: string, branchId: string, isActive: boolean) {
    return this.prisma.branch.updateMany({
      where: { id: branchId, restaurantId },
      data: { isActive },
    });
  }

  async getPublicRestaurants() {
    return this.prisma.restaurant.findMany({
      where: { isActive: true },
      include: { branches: { where: { isActive: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }
}
