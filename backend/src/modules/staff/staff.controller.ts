import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/rbac';
import { StaffService } from './staff.service';

@ApiTags('Staff & Employee Management')
@ApiBearerAuth()
@Controller('staff')
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @RequirePermissions('staff:read')
  @Get('employees')
  listEmployees(@Req() req: any) {
    const includeSalary =
      req.user.permissions.includes('*') || req.user.permissions.includes('staff:salaries');
    return this.staffService.listEmployees(req.user.restaurantId, req.user.branchId, includeSalary);
  }

  @RequirePermissions('staff:salaries')
  @Get('salaries')
  getSalaries(@Req() req: any) {
    return this.staffService.getSalaries(req.user.restaurantId, req.user.branchId);
  }

  @RequirePermissions('staff:write', 'staff:salaries')
  @Post('employees')
  createEmployee(@Req() req: any, @Body() body: any) {
    return this.staffService.createEmployee(
      req.user.restaurantId,
      req.user.branchId,
      req.user.name,
      body,
    );
  }

  @RequirePermissions('staff:self')
  @Post('attendance/clock')
  clock(@Req() req: any, @Body() body: { action: 'IN' | 'OUT'; employeeId?: string }) {
    return this.staffService.clockAttendance(
      req.user.userId,
      req.user.restaurantId,
      body.action || 'IN',
      body.employeeId,
    );
  }

  @RequirePermissions('staff:read')
  @Get('attendance')
  listAttendance(@Req() req: any) {
    return this.staffService.listAttendance(req.user.restaurantId, req.user.branchId);
  }

  @RequirePermissions('staff:read')
  @Get('shifts')
  listShifts(@Req() req: any) {
    return this.staffService.listShifts(req.user.restaurantId, req.user.branchId);
  }

  @RequirePermissions('staff:write')
  @Post('shifts')
  createShift(@Req() req: any, @Body() body: any) {
    return this.staffService.createShift(req.user.restaurantId, req.user.branchId, body);
  }

  @RequirePermissions('staff:read')
  @Get('leaves')
  listLeaves(@Req() req: any) {
    return this.staffService.listLeaves(req.user.restaurantId, req.user.branchId);
  }

  @RequirePermissions('staff:self')
  @Post('leaves')
  requestLeave(@Req() req: any, @Body() body: any) {
    return this.staffService.requestLeave(req.user.userId, req.user.restaurantId, body);
  }

  @RequirePermissions('staff:write')
  @Patch('leaves/:id')
  updateLeave(@Req() req: any, @Param('id') id: string, @Body() body: { status: string }) {
    return this.staffService.updateLeaveStatus(req.user.restaurantId, id, body.status);
  }

  @RequirePermissions('staff:read')
  @Get('tasks')
  listTasks(@Req() req: any) {
    return this.staffService.listTasks(req.user.restaurantId, req.user.branchId);
  }

  @RequirePermissions('staff:write')
  @Post('tasks')
  createTask(@Req() req: any, @Body() body: any) {
    return this.staffService.createTask(req.user.restaurantId, body);
  }

  @RequirePermissions('staff:self')
  @Patch('tasks/:id')
  updateTask(@Req() req: any, @Param('id') id: string, @Body() body: { status: string }) {
    return this.staffService.updateTaskStatus(req.user.restaurantId, id, body.status);
  }

  @RequirePermissions('staff:read')
  @Get('activity-logs')
  getActivityLogs(@Req() req: any) {
    return this.staffService.getActivityLogs(req.user.restaurantId, req.user.branchId);
  }
}
