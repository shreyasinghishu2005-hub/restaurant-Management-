import { Controller, Get, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/rbac';
import { ReportsService } from './reports.service';

@ApiTags('Dashboard & Analytics Reports')
@ApiBearerAuth()
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @RequirePermissions('dashboard:view')
  @Get('dashboard')
  getDashboard(@Req() req: any) {
    return this.reportsService.getDashboardKpis(req.user.restaurantId, req.user.branchId);
  }

  @RequirePermissions('reports:view')
  @Get('analytics')
  getAnalytics(@Req() req: any) {
    return this.reportsService.getAnalytics(req.user.restaurantId, req.user.branchId);
  }
}
