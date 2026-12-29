import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/rbac';
import { CrmService } from './crm.service';

@ApiTags('Customer CRM & Loyalty')
@ApiBearerAuth()
@Controller('crm')
export class CrmController {
  constructor(private readonly crmService: CrmService) {}

  @RequirePermissions('crm:manage')
  @Get('customers')
  listCustomers(@Req() req: any) {
    return this.crmService.listCustomers(req.user.restaurantId);
  }

  @RequirePermissions('crm:manage')
  @Post('customers')
  createCustomer(@Req() req: any, @Body() body: any) {
    return this.crmService.createCustomer(req.user.restaurantId, req.user.branchId, body);
  }

  @RequirePermissions('crm:manage')
  @Get('coupons')
  listCoupons(@Req() req: any) {
    return this.crmService.listCoupons(req.user.restaurantId);
  }

  @RequirePermissions('crm:manage')
  @Post('coupons')
  createCoupon(@Req() req: any, @Body() body: any) {
    return this.crmService.createCoupon(req.user.restaurantId, body);
  }

  @RequirePermissions('orders:read')
  @Post('coupons/validate')
  validateCoupon(@Req() req: any, @Body() body: { code: string; subtotal: number }) {
    return this.crmService.validateCoupon(req.user.restaurantId, body.code, Number(body.subtotal || 0));
  }

  @RequirePermissions('crm:manage')
  @Get('feedback')
  listFeedback(@Req() req: any) {
    return this.crmService.listFeedback(req.user.restaurantId);
  }

  @RequirePermissions('crm:manage')
  @Post('feedback')
  createFeedback(@Req() req: any, @Body() body: any) {
    return this.crmService.createFeedback(req.user.restaurantId, req.user.branchId, body);
  }
}
