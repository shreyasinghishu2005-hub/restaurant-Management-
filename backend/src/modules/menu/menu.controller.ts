import { Body, Controller, Get, Param, Patch, Post, Put, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsNumber, IsOptional, IsString } from 'class-validator';
import { RequirePermissions } from '../../common/rbac';
import { MenuService } from './menu.service';

class CreateCategoryDto {
  @IsString() name!: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsNumber() sortOrder?: number;
}

class ToggleAvailabilityDto {
  @IsBoolean() isAvailable!: boolean;
}

class DynamicPriceDto {
  @IsBoolean() isDynamicPricing!: boolean;
  @IsOptional() @IsNumber() dynamicPrice?: number;
}

class UpsertRecipeDto {
  @IsArray() items!: Array<{ ingredientId: string; quantity: number }>;
  @IsOptional() @IsString() notes?: string;
}

@ApiTags('Menu & Recipes')
@ApiBearerAuth()
@Controller('menu')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @RequirePermissions('menu:read')
  @Get('categories')
  getCategories(@Req() req: any) {
    return this.menuService.getCategories(req.user.restaurantId);
  }

  @RequirePermissions('menu:write')
  @Post('categories')
  createCategory(@Req() req: any, @Body() dto: CreateCategoryDto) {
    return this.menuService.createCategory(req.user.restaurantId, dto);
  }

  @RequirePermissions('menu:read')
  @Get('items')
  getItems(
    @Req() req: any,
    @Query('categoryId') categoryId?: string,
    @Query('isVeg') isVeg?: string,
    @Query('search') search?: string,
  ) {
    return this.menuService.getMenuItems(req.user.restaurantId, { categoryId, isVeg, search });
  }

  @RequirePermissions('menu:write')
  @Post('items')
  createItem(@Req() req: any, @Body() body: any) {
    return this.menuService.createMenuItem(req.user.restaurantId, body);
  }

  @RequirePermissions('menu:availability')
  @Patch('items/:id/availability')
  toggleAvailability(@Req() req: any, @Param('id') id: string, @Body() dto: ToggleAvailabilityDto) {
    return this.menuService.toggleAvailability(req.user.restaurantId, id, dto.isAvailable);
  }

  @RequirePermissions('menu:dynamic_pricing')
  @Patch('items/:id/dynamic-price')
  updateDynamicPrice(@Req() req: any, @Param('id') id: string, @Body() dto: DynamicPriceDto) {
    return this.menuService.updateDynamicPrice(
      req.user.restaurantId,
      id,
      req.user.userId,
      req.user.name,
      dto,
    );
  }

  @RequirePermissions('menu:read')
  @Get('recipes/:menuItemId')
  getRecipe(@Req() req: any, @Param('menuItemId') menuItemId: string) {
    return this.menuService.getRecipe(req.user.restaurantId, menuItemId);
  }

  @RequirePermissions('menu:write')
  @Put('recipes/:menuItemId')
  upsertRecipe(@Req() req: any, @Param('menuItemId') menuItemId: string, @Body() dto: UpsertRecipeDto) {
    return this.menuService.upsertRecipe(req.user.restaurantId, menuItemId, dto.items, dto.notes);
  }
}
