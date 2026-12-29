import { Body, Controller, Get, Param, Patch, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { RequirePermissions } from '../../common/rbac';
import { KdsService } from './kds.service';

class UpdateKdsStatusDto {
  @IsString() status!: string;
}

class UpdateItemKdsStatusDto {
  @IsString() kdsStatus!: string;
}

@ApiTags('Kitchen Display System (KDS)')
@ApiBearerAuth()
@Controller('kds')
export class KdsController {
  constructor(private readonly kdsService: KdsService) {}

  @RequirePermissions('kds:read')
  @Get('tickets')
  getTickets(@Req() req: any, @Query('station') station?: string) {
    return this.kdsService.getTickets(req.user.restaurantId, req.user.branchId, station);
  }

  @RequirePermissions('kds:manage')
  @Patch('tickets/:id/status')
  updateStatus(@Req() req: any, @Param('id') id: string, @Body() dto: UpdateKdsStatusDto) {
    return this.kdsService.updateTicketStatus(req.user.restaurantId, id, dto.status);
  }

  @RequirePermissions('kds:manage')
  @Patch('tickets/:id/items/:itemId')
  updateItemStatus(
    @Req() req: any,
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateItemKdsStatusDto,
  ) {
    return this.kdsService.updateItemStatus(req.user.restaurantId, id, itemId, dto.kdsStatus);
  }
}
