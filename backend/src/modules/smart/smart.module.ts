import { Module } from '@nestjs/common';
import { InventoryModule } from '../inventory/inventory.module';
import { SmartController } from './smart.controller';
import { SmartService } from './smart.service';

@Module({
  imports: [InventoryModule],
  controllers: [SmartController],
  providers: [SmartService],
  exports: [SmartService],
})
export class SmartModule {}
