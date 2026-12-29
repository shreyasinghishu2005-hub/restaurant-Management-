import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsBoolean, IsString } from 'class-validator';
import { Public, RequirePermissions } from '../../common/rbac';
import { RestaurantsService } from './restaurants.service';

class CreateBranchDto {
  @IsString() name!: string;
  @IsString() code!: string;
  @IsString() location!: string;
  @IsString() phone!: string;
}

class ToggleBranchDto {
  @IsBoolean() isActive!: boolean;
}

@ApiTags('Restaurants & Branches')
@Controller('restaurants')
export class RestaurantsController {
  constructor(private readonly restaurantsService: RestaurantsService) {}

  @Public()
  @Get('public')
  getPublic() {
    return this.restaurantsService.getPublicRestaurants();
  }

  @ApiBearerAuth()
  @Get('current')
  getCurrent(@Req() req: any) {
    return this.restaurantsService.getCurrent(req.user.restaurantId);
  }

  @ApiBearerAuth()
  @Get('branches')
  getBranches(@Req() req: any) {
    return this.restaurantsService.getBranches(req.user.restaurantId);
  }

  @ApiBearerAuth()
  @RequirePermissions('branches:manage')
  @Post('branches')
  createBranch(@Req() req: any, @Body() dto: CreateBranchDto) {
    return this.restaurantsService.createBranch(
      req.user.restaurantId,
      req.user.userId,
      req.user.name,
      dto,
    );
  }

  @ApiBearerAuth()
  @RequirePermissions('branches:manage')
  @Patch('branches/:id')
  toggleBranch(@Req() req: any, @Param('id') id: string, @Body() dto: ToggleBranchDto) {
    return this.restaurantsService.toggleBranch(req.user.restaurantId, id, dto.isActive);
  }
}
