import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/rbac';
import { InventoryService } from '../inventory/inventory.service';
import { SmartService } from './smart.service';

@ApiTags('Smart AI & WhatsApp Automation')
@ApiBearerAuth()
@Controller('smart')
export class SmartController {
  constructor(
    private readonly smartService: SmartService,
    private readonly inventoryService: InventoryService,
  ) {}

  @RequirePermissions('smart:view')
  @Get('forecast')
  getForecast(@Req() req: any) {
    return this.smartService.getAiSalesAndPurchaseForecast(req.user.restaurantId, req.user.branchId);
  }

  @RequirePermissions('smart:view')
  @Get('alerts')
  getSmartAlerts(@Req() req: any) {
    return this.inventoryService.getSmartAlerts(req.user.restaurantId, req.user.branchId);
  }

  @RequirePermissions('smart:view')
  @Get('whatsapp/logs')
  getWhatsappLogs(@Req() req: any) {
    return this.smartService.getWhatsappLogs(req.user.restaurantId);
  }

  @RequirePermissions('smart:view')
  @Post('whatsapp/send')
  sendWhatsapp(@Req() req: any, @Body() body: any) {
    return this.smartService.sendWhatsappMessage(req.user.restaurantId, req.user.branchId, body);
  }
}
