import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';
import { RequirePermissions } from '../../common/rbac';
import { OrdersService } from './orders.service';

class CreateOrderDto {
  @IsString() orderType!: string;
  @IsOptional() @IsString() tableId?: string;
  @IsOptional() @IsString() customerId?: string;
  @IsOptional() @IsString() customerName?: string;
  @IsOptional() @IsString() customerPhone?: string;
  @IsOptional() @IsString() deliveryAddress?: string;
  @IsOptional() @IsString() notes?: string;
  @IsOptional() @IsBoolean() sendToKitchenImmediately?: boolean;
  @IsOptional() @IsNumber() discountAmount?: number;
  @IsOptional() @IsString() discountReason?: string;
  @IsArray() items!: any[];
}

class OrderStatusDto {
  @IsString() status!: string;
}

class DiscountDto {
  @IsNumber() discountAmount!: number;
  @IsOptional() @IsString() discountReason?: string;
}

class CancelDto {
  @IsString() cancelReason!: string;
}

class SplitOrderDto {
  @IsString() orderId!: string;
  @IsArray() itemIds!: string[];
}

class MergeOrderDto {
  @IsString() primaryOrderId!: string;
  @IsString() secondaryOrderId!: string;
}

@ApiTags('Orders')
@ApiBearerAuth()
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @RequirePermissions('orders:read')
  @Get()
  list(@Req() req: any, @Query('status') status?: string) {
    return this.ordersService.listOrders(req.user.restaurantId, req.user.branchId, status);
  }

  @RequirePermissions('orders:read')
  @Get(':id')
  getOne(@Req() req: any, @Param('id') id: string) {
    return this.ordersService.getOrder(req.user.restaurantId, id);
  }

  @RequirePermissions('orders:write')
  @Post()
  create(@Req() req: any, @Body() dto: CreateOrderDto) {
    return this.ordersService.createOrder({
      restaurantId: req.user.restaurantId,
      branchId: req.user.branchId,
      userId: req.user.userId,
      userName: req.user.name,
      ...dto,
    });
  }

  @RequirePermissions('orders:write')
  @Patch(':id/status')
  updateStatus(@Req() req: any, @Param('id') id: string, @Body() dto: OrderStatusDto) {
    return this.ordersService.updateStatus(
      req.user.restaurantId,
      id,
      dto.status,
      req.user.userId,
      req.user.name,
    );
  }

  @RequirePermissions('orders:write')
  @Post(':id/items')
  addItem(@Req() req: any, @Param('id') id: string, @Body() body: any) {
    return this.ordersService.addItemToOrder(req.user.restaurantId, id, body);
  }

  @RequirePermissions('orders:write')
  @Patch(':id/discount')
  applyDiscount(@Req() req: any, @Param('id') id: string, @Body() dto: DiscountDto) {
    return this.ordersService.applyDiscount(
      req.user.restaurantId,
      id,
      dto.discountAmount,
      dto.discountReason,
    );
  }

  @RequirePermissions('orders:write')
  @Post(':id/cancel')
  cancel(@Req() req: any, @Param('id') id: string, @Body() dto: CancelDto) {
    return this.ordersService.cancelOrder(
      req.user.restaurantId,
      id,
      dto.cancelReason,
      req.user.userId,
      req.user.name,
    );
  }

  @RequirePermissions('orders:write')
  @Post('split')
  split(@Req() req: any, @Body() dto: SplitOrderDto) {
    return this.ordersService.splitOrder(req.user.restaurantId, dto.orderId, dto.itemIds);
  }

  @RequirePermissions('orders:write')
  @Post('merge')
  merge(@Req() req: any, @Body() dto: MergeOrderDto) {
    return this.ordersService.mergeOrders(
      req.user.restaurantId,
      dto.primaryOrderId,
      dto.secondaryOrderId,
    );
  }

  @RequirePermissions('orders:write')
  @Post(':id/reprint')
  reprint(@Req() req: any, @Param('id') id: string, @Body() body: { docType?: 'KOT' | 'BILL' }) {
    return this.ordersService.reprintKotOrBill(
      req.user.restaurantId,
      id,
      body?.docType === 'BILL' ? 'BILL' : 'KOT',
      req.user.userId,
      req.user.name,
    );
  }
}
