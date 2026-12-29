import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/rbac';
import { BillingService } from './billing.service';

@ApiTags('Billing & Payments')
@ApiBearerAuth()
@Controller('billing')
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @RequirePermissions('billing:manage')
  @Post('checkout')
  checkout(@Req() req: any, @Body() body: any) {
    return this.billingService.checkout(req.user.restaurantId, req.user.userId, req.user.name, body);
  }

  @RequirePermissions('billing:manage')
  @Post('refund')
  refund(@Req() req: any, @Body() body: any) {
    return this.billingService.refund(req.user.restaurantId, req.user.userId, req.user.name, body);
  }

  @RequirePermissions('billing:manage')
  @Get('invoices')
  getInvoices(@Req() req: any) {
    return this.billingService.getInvoices(req.user.restaurantId, req.user.branchId);
  }

  @RequirePermissions('billing:manage')
  @Get('reconciliation')
  getReconciliation(@Req() req: any) {
    return this.billingService.getDailyReconciliationSummary(req.user.restaurantId, req.user.branchId);
  }

  @RequirePermissions('billing:manage')
  @Post('reconciliation')
  submitReconciliation(@Req() req: any, @Body() body: any) {
    return this.billingService.submitReconciliation(
      req.user.restaurantId,
      req.user.branchId,
      req.user.userId,
      req.user.name,
      body,
    );
  }
}
