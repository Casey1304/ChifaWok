import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { SesionesVozService } from './sesiones-voz.service';
import { CrearSesionVozDto } from './dto/crear-sesion-voz.dto';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { UsuarioAutenticado } from '../auth/interfaces/jwt-payload.interface';

@ApiTags('Sesiones de voz (Mei)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sesiones-voz')
export class SesionesVozController {
  constructor(private readonly sesionesVozService: SesionesVozService) {}

  @Get()
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  findAll() {
    return this.sesionesVozService.findAll();
  }

  @Get('metricas')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  metricas() {
    return this.sesionesVozService.metricas();
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() usuario: UsuarioAutenticado) {
    const sesion = await this.sesionesVozService.findOne(id);
    if (
      usuario.rol !== 'ADMIN' &&
      (usuario.idCliente === null || usuario.idCliente !== sesion.idCliente)
    ) {
      throw new ForbiddenException('La conversación debe pertenecer a tu cuenta.');
    }
    return sesion;
  }

  @Post()
  create(@Body() dto: CrearSesionVozDto, @CurrentUser() usuario: UsuarioAutenticado) {
    if (usuario.rol === 'ADMIN') return this.sesionesVozService.create(dto);
    if (
      usuario.idCliente === null ||
      (dto.idCliente != null && dto.idCliente !== usuario.idCliente)
    ) {
      throw new ForbiddenException('La conversación debe pertenecer a tu cuenta.');
    }
    return this.sesionesVozService.create({ ...dto, idCliente: usuario.idCliente });
  }
}
