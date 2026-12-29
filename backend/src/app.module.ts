import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuditModule } from './common/audit.module';
import { AuthGuard } from './common/auth.guard';
import { AuthModule } from './modules/auth/auth.module';
import { BillingModule } from './modules/billing/billing.module';
import { ConsumerModule } from './modules/consumer/consumer.module';
import { CrmModule } from './modules/crm/crm.module';
import { FinanceModule } from './modules/finance/finance.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { KdsModule } from './modules/kds/kds.module';
import { MenuModule } from './modules/menu/menu.module';
import { OrdersModule } from './modules/orders/orders.module';
import { RealtimeModule } from './modules/realtime/realtime.module';
import { ReportsModule } from './modules/reports/reports.module';
import { RestaurantsModule } from './modules/restaurants/restaurants.module';
import { SaasModule } from './modules/saas/saas.module';
import { SmartModule } from './modules/smart/smart.module';
import { StaffModule } from './modules/staff/staff.module';
import { SuppliersModule } from './modules/suppliers/suppliers.module';
import { TablesModule } from './modules/tables/tables.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    PrismaModule,
    AuditModule,
    RealtimeModule,
    AuthModule,
    RestaurantsModule,
    MenuModule,
    TablesModule,
    OrdersModule,
    KdsModule,
    BillingModule,
    InventoryModule,
    SuppliersModule,
    StaffModule,
    CrmModule,
    FinanceModule,
    ReportsModule,
    SmartModule,
    ConsumerModule,
    SaasModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
  ],
})
export class AppModule {}
