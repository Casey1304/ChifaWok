import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { UsuarioAutenticado } from '../auth/interfaces/jwt-payload.interface';
import { PedidosService } from './pedidos.service';
import { CrearPedidoDto } from './dto/crear-pedido.dto';
import { ActualizarEstadoPedidoDto } from './dto/actualizar-estado-pedido.dto';
import { FiltroPedidoDto } from './dto/filtro-pedido.dto';

@ApiTags('Pedidos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('pedidos')
export class PedidosController {
  constructor(private readonly pedidosService: PedidosService) {}

  @Get()
  findAll(@Query() filtro: FiltroPedidoDto, @CurrentUser() usuario: UsuarioAutenticado) {
    if (usuario.rol !== 'ADMIN') {
      if (usuario.idCliente === null) return [];
      this.verificarCliente(usuario, filtro.idCliente ?? usuario.idCliente);
      filtro = { ...filtro, idCliente: usuario.idCliente };
    }
    return this.pedidosService.findAll(filtro);
  }

  @Get('kds')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  tableroKds() {
    return this.pedidosService.tableroKds();
  }

  @Get('metricas/ventas-dia')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  ventasDelDia() {
    return this.pedidosService.ventasDelDia();
  }

  @Get('cliente/:idCliente')
  findByCliente(
    @Param('idCliente', ParseIntPipe) idCliente: number,
    @CurrentUser() usuario: UsuarioAutenticado,
  ) {
    this.verificarCliente(usuario, idCliente);
    return this.pedidosService.findByCliente(idCliente);
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() usuario: UsuarioAutenticado) {
    const pedido = await this.pedidosService.findOne(id);
    this.verificarCliente(usuario, pedido.idCliente);
    return pedido;
  }

  @Post()
  create(@Body() dto: CrearPedidoDto, @CurrentUser() usuario: UsuarioAutenticado) {
    this.verificarCliente(usuario, dto.idCliente);
    return this.pedidosService.create(dto);
  }

  @Patch(':id/estado')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  actualizarEstado(@Param('id', ParseIntPipe) id: number, @Body() dto: ActualizarEstadoPedidoDto) {
    return this.pedidosService.actualizarEstado(id, dto);
  }

  private verificarCliente(usuario: UsuarioAutenticado, idCliente: number): void {
    if (usuario.rol !== 'ADMIN' && usuario.idCliente !== idCliente) {
      throw new ForbiddenException('El pedido debe pertenecer a tu cuenta.');
    }
  }
}
