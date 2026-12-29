import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../../common/rbac';
import { PrismaService } from '../../prisma/prisma.service';
import { ConsumerService } from './consumer.service';

@ApiTags('Consumer & QR Ordering')
@Controller('consumer')
export class ConsumerController {
  constructor(
    private readonly consumerService: ConsumerService,
    private readonly prisma: PrismaService,
  ) {}

  @Public()
  @Get('storefront')
  getStorefront(@Query('restaurantId') restaurantId?: string) {
    return this.consumerService.getPublicStorefront(restaurantId);
  }

  @Public()
  @Post('orders')
  placeOrder(@Body() body: any) {
    return this.consumerService.placePublicQrOrOnlineOrder(body);
  }

  @Public()
  @Get('track/:orderNumber')
  trackOrder(@Param('orderNumber') orderNumber: string) {
    return this.consumerService.trackOrderPublic(orderNumber);
  }

  @Public()
  @Post('reservations')
  reserve(@Body() body: any) {
    return this.consumerService.createConsumerReservation(undefined, body);
  }

  @ApiBearerAuth()
  @Get('profile')
  getProfile(@Req() req: any) {
    return this.consumerService.getMyProfileAndOrders(req.user.userId);
  }

  @ApiBearerAuth()
  @Post('feedback')
  postFeedback(@Req() req: any, @Body() body: any) {
    return this.prisma.feedback.create({
      data: {
        restaurantId: req.user.restaurantId,
        branchId: req.user.branchId,
        customerName: req.user.name,
        orderId: body.orderId ?? null,
        rating: Math.min(5, Math.max(1, Number(body.rating || 5))),
        comment: body.comment ?? '',
      },
    });
  }

  @ApiBearerAuth()
  @Get('notifications')
  getRoleNotifications(@Req() req: any) {
    return this.prisma.notification.findMany({
      where: {
        restaurantId: req.user.restaurantId,
        ...(req.user.branchId ? { branchId: req.user.branchId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
  }

  @ApiBearerAuth()
  @Patch('notifications/:id/read')
  markRead(@Param('id') id: string) {
    return this.prisma.notification.update({ where: { id }, data: { isRead: true } });
  }
}
