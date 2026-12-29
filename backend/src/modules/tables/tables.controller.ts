import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';
import { Public, RequirePermissions } from '../../common/rbac';
import { TablesService } from './tables.service';

class CreateTableDto {
  @IsString() tableNumber!: string;
  @IsOptional() @IsNumber() seatingCapacity?: number;
  @IsOptional() @IsString() zone?: string;
}

class TableStatusDto {
  @IsString() status!: string;
}

class CheckInDto {
  @IsString() customerName!: string;
  @IsOptional() @IsString() waiterId?: string;
  @IsOptional() @IsString() waiterName?: string;
}

class TransferTableDto {
  @IsString() fromTableId!: string;
  @IsString() toTableId!: string;
}

class MergeTableDto {
  @IsString() primaryTableId!: string;
  @IsString() secondaryTableId!: string;
}

@ApiTags('Tables & Reservations')
@Controller('tables')
export class TablesController {
  constructor(private readonly tablesService: TablesService) {}

  @Public()
  @Get('public-qr/:branchId/:tableId')
  resolvePublicQr(@Param('branchId') branchId: string, @Param('tableId') tableId: string) {
    return this.tablesService.resolvePublicQr(branchId, tableId);
  }

  @ApiBearerAuth()
  @RequirePermissions('tables:read')
  @Get()
  getTables(@Req() req: any) {
    return this.tablesService.getTables(req.user.restaurantId, req.user.branchId);
  }

  @ApiBearerAuth()
  @RequirePermissions('tables:manage')
  @Post()
  createTable(@Req() req: any, @Body() dto: CreateTableDto) {
    return this.tablesService.createTable(req.user.restaurantId, req.user.branchId, dto);
  }

  @ApiBearerAuth()
  @RequirePermissions('tables:manage')
  @Patch(':id/status')
  updateStatus(@Req() req: any, @Param('id') id: string, @Body() dto: TableStatusDto) {
    return this.tablesService.updateStatus(req.user.restaurantId, id, dto.status);
  }

  @ApiBearerAuth()
  @RequirePermissions('tables:manage')
  @Post(':id/checkin')
  checkIn(@Req() req: any, @Param('id') id: string, @Body() dto: CheckInDto) {
    return this.tablesService.checkIn(req.user.restaurantId, id, dto);
  }

  @ApiBearerAuth()
  @RequirePermissions('tables:manage')
  @Post('transfer')
  transfer(@Req() req: any, @Body() dto: TransferTableDto) {
    return this.tablesService.transferTable(req.user.restaurantId, dto.fromTableId, dto.toTableId);
  }

  @ApiBearerAuth()
  @RequirePermissions('tables:manage')
  @Post('merge')
  merge(@Req() req: any, @Body() dto: MergeTableDto) {
    return this.tablesService.mergeTables(req.user.restaurantId, dto.primaryTableId, dto.secondaryTableId);
  }

  @ApiBearerAuth()
  @RequirePermissions('tables:read')
  @Get(':id/qr')
  getQr(@Req() req: any, @Param('id') id: string, @Query('origin') origin?: string) {
    return this.tablesService.getTableQr(req.user.restaurantId, id, origin);
  }

  @ApiBearerAuth()
  @RequirePermissions('tables:read')
  @Get('reservations/list')
  getReservations(@Req() req: any) {
    return this.tablesService.getReservations(req.user.restaurantId, req.user.branchId);
  }

  @ApiBearerAuth()
  @RequirePermissions('tables:manage')
  @Post('reservations')
  createReservation(@Req() req: any, @Body() body: any) {
    return this.tablesService.createReservation(req.user.restaurantId, req.user.branchId, body);
  }

  @ApiBearerAuth()
  @RequirePermissions('tables:manage')
  @Patch('reservations/:id/status')
  updateReservation(@Req() req: any, @Param('id') id: string, @Body() dto: TableStatusDto) {
    return this.tablesService.updateReservationStatus(req.user.restaurantId, id, dto.status);
  }
}
