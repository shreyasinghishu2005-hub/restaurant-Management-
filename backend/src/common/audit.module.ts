import { Global, Injectable, Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: {
    restaurantId?: string | null;
    branchId?: string | null;
    userId?: string | null;
    userName?: string | null;
    userRole?: string | null;
    action: string;
    entity: string;
    entityId?: string | null;
    details?: string | null;
  }) {
    try {
      await this.prisma.auditLog.create({
        data: {
          restaurantId: params.restaurantId ?? null,
          branchId: params.branchId ?? null,
          userId: params.userId ?? null,
          userName: params.userName ?? null,
          userRole: params.userRole ?? null,
          action: params.action,
          entity: params.entity,
          entityId: params.entityId ?? null,
          details: params.details ?? null,
        },
      });
    } catch {
      // Audit logging should never crash primary business flow
    }
  }
}

@Global()
@Module({
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
