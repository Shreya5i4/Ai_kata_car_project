import { Body, Controller, Delete, Get, Param, Post, Put, Query, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { CreateVehicleDto, PurchaseDto, RestockDto, UpdateVehicleDto } from './vehicle.dto';
import { VehiclesService } from './vehicles.service';

@Controller('vehicles')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Post()
  create(@Body() body: CreateVehicleDto) {
    return this.vehiclesService.create(body);
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  list(@Query('page') page = 1, @Query('limit') limit = 12) {
    return this.vehiclesService.list(Number(page), Number(limit));
  }

  @UseGuards(JwtAuthGuard)
  @Get('search')
  search(@Query() filters: any) {
    return this.vehiclesService.search(filters);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Put(':id')
  update(@Param('id') id: string, @Body() body: UpdateVehicleDto) {
    return this.vehiclesService.update(id, body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.vehiclesService.remove(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/purchase')
  purchase(@Param('id') id: string, @Body() body: PurchaseDto, @Request() req: any) {
    return this.vehiclesService.purchase(id, { ...body, userId: req.user.id });
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  @Post(':id/restock')
  restock(@Param('id') id: string, @Body() body: RestockDto) {
    return this.vehiclesService.restock(id, body.quantity);
  }
}
