import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../common/rbac';
import { SaasService } from './saas.service';

@ApiTags('Super Admin SaaS Platform')
@ApiBearerAuth()
@Roles('SUPER_ADMIN')
@Controller('saas')
export class SaasController {
  constructor(private readonly saasService: SaasService) {}

  @Get('overview')
  getOverview() {
    return this.saasService.getPlatformOverview();
  }

  @Post('tenants')
  createTenant(@Body() body: any) {
    return this.saasService.createTenant(body);
  }

  @Patch('tenants/:id/status')
  toggleStatus(@Param('id') id: string, @Body() body: { isActive: boolean }) {
    return this.saasService.toggleTenantStatus(id, body.isActive);
  }

  @Patch('tenants/:id/subscription')
  updateSubscription(@Param('id') id: string, @Body() body: any) {
    return this.saasService.updateSubscription(id, body);
  }

  @Patch('tickets/:id')
  updateTicket(@Param('id') id: string, @Body() body: { status: string }) {
    return this.saasService.updateTicket(id, body.status);
  }
}
