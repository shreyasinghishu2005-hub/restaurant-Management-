import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/rbac';
import { FinanceService } from './finance.service';

@ApiTags('Expenses & Profit (P&L)')
@ApiBearerAuth()
@Controller('finance')
export class FinanceController {
  constructor(private readonly financeService: FinanceService) {}

  @RequirePermissions('finance:view')
  @Get('expenses')
  listExpenses(@Req() req: any) {
    return this.financeService.listExpenses(req.user.restaurantId, req.user.branchId);
  }

  @RequirePermissions('finance:write')
  @Post('expenses')
  createExpense(@Req() req: any, @Body() body: any) {
    return this.financeService.createExpense(
      req.user.restaurantId,
      req.user.branchId,
      req.user.userId,
      body,
    );
  }

  @RequirePermissions('finance:view')
  @Get('pnl')
  getPnl(@Req() req: any) {
    return this.financeService.getProfitAndLoss(req.user.restaurantId, req.user.branchId);
  }
}
