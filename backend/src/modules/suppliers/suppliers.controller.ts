import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/rbac';
import { SuppliersService } from './suppliers.service';

@ApiTags('Suppliers & Purchase Orders')
@ApiBearerAuth()
@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @RequirePermissions('suppliers:manage')
  @Get()
  listSuppliers(@Req() req: any) {
    return this.suppliersService.listSuppliers(req.user.restaurantId);
  }

  @RequirePermissions('suppliers:manage')
  @Post()
  createSupplier(@Req() req: any, @Body() body: any) {
    return this.suppliersService.createSupplier(req.user.restaurantId, body);
  }

  @RequirePermissions('suppliers:manage')
  @Get('price-comparison')
  priceComparison(@Req() req: any) {
    return this.suppliersService.getPriceComparison(req.user.restaurantId);
  }

  @RequirePermissions('suppliers:manage')
  @Get('purchase-orders')
  listPOs(@Req() req: any) {
    return this.suppliersService.listPurchaseOrders(req.user.restaurantId, req.user.branchId);
  }

  @RequirePermissions('suppliers:manage')
  @Post('purchase-orders')
  createPO(@Req() req: any, @Body() body: any) {
    return this.suppliersService.createPurchaseOrder(req.user.restaurantId, req.user.branchId, body);
  }

  @RequirePermissions('suppliers:manage')
  @Patch('purchase-orders/:id/receive')
  receivePO(@Req() req: any, @Param('id') id: string, @Body() body: { invoiceNumber?: string }) {
    return this.suppliersService.receivePurchaseOrder(req.user.restaurantId, id, body?.invoiceNumber);
  }

  @RequirePermissions('suppliers:manage')
  @Patch('purchase-orders/:id/pay')
  payPO(@Req() req: any, @Param('id') id: string) {
    return this.suppliersService.markPoPaid(req.user.restaurantId, id);
  }
}
