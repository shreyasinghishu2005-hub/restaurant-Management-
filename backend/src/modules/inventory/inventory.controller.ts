import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/rbac';
import { InventoryService } from './inventory.service';

@ApiTags('Inventory & BOM Stock')
@ApiBearerAuth()
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @RequirePermissions('inventory:read')
  @Get('ingredients')
  getIngredients(@Req() req: any) {
    return this.inventoryService.getIngredients(req.user.restaurantId, req.user.branchId);
  }

  @RequirePermissions('inventory:write')
  @Post('ingredients')
  createIngredient(@Req() req: any, @Body() body: any) {
    return this.inventoryService.createIngredient(req.user.restaurantId, req.user.branchId, body);
  }

  @RequirePermissions('inventory:write')
  @Post('stock-movement')
  recordMovement(@Req() req: any, @Body() body: any) {
    return this.inventoryService.recordMovement(
      req.user.restaurantId,
      req.user.branchId,
      req.user.userId,
      body,
    );
  }

  @RequirePermissions('inventory:wastage')
  @Post('wastage')
  recordWastage(@Req() req: any, @Body() body: any) {
    return this.inventoryService.recordMovement(req.user.restaurantId, req.user.branchId, req.user.userId, {
      ...body,
      movementType: 'WASTAGE',
    });
  }

  @RequirePermissions('inventory:read')
  @Get('movements')
  getMovements(@Req() req: any) {
    return this.inventoryService.getMovements(req.user.restaurantId, req.user.branchId);
  }

  @RequirePermissions('inventory:read')
  @Get('alerts')
  getAlerts(@Req() req: any) {
    return this.inventoryService.getSmartAlerts(req.user.restaurantId, req.user.branchId);
  }
}
