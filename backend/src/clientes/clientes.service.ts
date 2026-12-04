import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CrearClienteDto } from './dto/cliente.dto';
import { ActualizarClienteDto } from './dto/actualizar-cliente.dto';
import { FiltroClienteDto } from './dto/filtro-cliente.dto';

@Injectable()
export class ClientesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filtro: FiltroClienteDto = {}) {
    const where: Prisma.ClienteWhereInput = {};
    if (filtro.nivel) where.nivel = filtro.nivel;
    if (filtro.buscar) {
      const termino = filtro.buscar.trim();
      where.OR = [
        { nombre: { contains: termino, mode: 'insensitive' } },
        { apellido: { contains: termino, mode: 'insensitive' } },
        { email: { contains: termino, mode: 'insensitive' } },
        { telefono: { contains: termino, mode: 'insensitive' } },
        { distrito: { contains: termino, mode: 'insensitive' } },
      ];
    }
    return this.prisma.cliente.findMany({ where, orderBy: { idCliente: 'asc' } });
  }

  async findOne(id: number) {
    const cliente = await this.prisma.cliente.findUnique({
      where: { idCliente: id },
      include: {
        pedidos: { orderBy: { creadoEn: 'desc' }, take: 20 },
        sesionesVoz: { orderBy: { creadoEn: 'desc' }, take: 10 },
      },
    });
    if (!cliente) throw new NotFoundException(`Cliente ${id} no encontrado.`);
    return cliente;
  }

  resumenEstadisticas() {
    return this.prisma.$transaction(async (tx) => {
      const [total, porNivel, agregados] = await Promise.all([
        tx.cliente.count(),
        tx.cliente.groupBy({ by: ['nivel'], _count: true }),
        tx.cliente.aggregate({ _sum: { gastoTotal: true, pedidosTotales: true } }),
      ]);
      const totalPedidos = agregados._sum.pedidosTotales ?? 0;
      const totalGasto = Number(agregados._sum.gastoTotal ?? 0);
      return {
        totalClientes: total,
        porNivel,
        ticketPromedio: totalPedidos > 0 ? Math.round((totalGasto / totalPedidos) * 100) / 100 : 0,
      };
    });
  }

  create(dto: CrearClienteDto) {
    return this.prisma.cliente.create({
      data: {
        ...dto,
        pedidosTotales: 0,
        gastoTotal: 0,
        puntosDragon: 50,
        ultimoPedido: 'Sin pedidos recientes',
      },
    });
  }

  async update(id: number, dto: ActualizarClienteDto) {
    await this.findOne(id);
    return this.prisma.cliente.update({ where: { idCliente: id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.cliente.delete({ where: { idCliente: id } });
    return { eliminado: true };
  }
}
