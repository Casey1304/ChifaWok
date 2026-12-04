import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CrearPedidoDto } from './dto/crear-pedido.dto';
import { ActualizarEstadoPedidoDto } from './dto/actualizar-estado-pedido.dto';
import { FiltroPedidoDto } from './dto/filtro-pedido.dto';
import { datosSesionVoz } from '../sesiones-voz/datos-sesion-voz';
import { PedidosEventosService } from './pedidos-eventos.service';

/** Tasa del IGV en Peru. */
const TASA_IGV = 0.18;
const redondear = (n: number) => Math.round(n * 100) / 100;

/**
 * Los precios de la carta ya incluyen IGV (precio final al consumidor).
 * Se desglosa el impuesto contenido, igual que src/app/utils/totales.util.ts del frontend:
 * total = suma de precios, subtotal = total / 1.18.
 */
function calcularTotales(importeConIgv: number) {
  const total = redondear(importeConIgv);
  const subtotal = redondear(total / (1 + TASA_IGV));
  return { subtotal, impuestos: redondear(total - subtotal), total };
}

const INCLUDE_PEDIDO = {
  detalles: { include: { producto: true } },
  cliente: true,
  sesionVoz: true,
} satisfies Prisma.PedidoInclude;

@Injectable()
export class PedidosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventos: PedidosEventosService,
  ) {}

  async findAll(filtro: FiltroPedidoDto = {}) {
    const where: Prisma.PedidoWhereInput = {};
    if (filtro.estado) where.estado = filtro.estado;
    if (filtro.origen) where.origen = filtro.origen;
    if (filtro.idCliente) where.idCliente = filtro.idCliente;
    return this.prisma.pedido.findMany({
      where,
      include: INCLUDE_PEDIDO,
      orderBy: { creadoEn: 'desc' },
    });
  }

  async findByCliente(idCliente: number) {
    return this.prisma.pedido.findMany({
      where: { idCliente },
      include: INCLUDE_PEDIDO,
      orderBy: { creadoEn: 'desc' },
    });
  }

  async findOne(id: number) {
    const pedido = await this.prisma.pedido.findUnique({
      where: { idPedido: id },
      include: INCLUDE_PEDIDO,
    });
    if (!pedido) throw new NotFoundException(`Pedido ${id} no encontrado.`);
    return pedido;
  }

  /** Agrupa los pedidos activos como las columnas del Monitor de Pedidos (KDS) del panel admin. */
  async tableroKds() {
    const pedidos = await this.prisma.pedido.findMany({
      where: { estado: { in: ['PENDIENTE', 'EN_PREPARACION'] } },
      include: INCLUDE_PEDIDO,
      orderBy: { creadoEn: 'asc' },
    });
    return {
      nuevos: pedidos.filter((p) => p.estado === 'PENDIENTE'),
      enCocina: pedidos.filter(
        (p) => p.estado === 'EN_PREPARACION' && !p.tiempoEstimadoEntrega?.includes('Listo'),
      ),
      listos: pedidos.filter(
        (p) => p.estado === 'EN_PREPARACION' && p.tiempoEstimadoEntrega?.includes('Listo'),
      ),
    };
  }

  async ventasDelDia() {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const pedidos = await this.prisma.pedido.findMany({
      where: { creadoEn: { gte: hoy }, estado: { not: 'CANCELADO' } },
    });
    const totalVentas = pedidos.reduce((sum, p) => sum + Number(p.total), 0);
    return { totalVentas: redondear(totalVentas), totalPedidos: pedidos.length };
  }

  /**
   * Crea un pedido completo en una sola transaccion:
   * 1. valida stock y existencia de cada producto,
   * 2. calcula subtotal/impuestos/total con IGV incluido,
   * 3. descuenta el stock vendido,
   * 4. actualiza el contador y gasto del cliente para el CRM.
   * Si cualquier paso falla, Prisma revierte todo (atomicidad real de base de datos).
   */
  async create(dto: CrearPedidoDto) {
    const pedidoCreado = await this.prisma.$transaction(async (tx) => {
      const cliente = await tx.cliente.findUnique({ where: { idCliente: dto.idCliente } });
      if (!cliente) throw new NotFoundException(`Cliente ${dto.idCliente} no encontrado.`);
      const clienteNombre = `${cliente.nombre} ${cliente.apellido}`.trim();
      let idSesionVoz = dto.idSesionVoz;
      if (dto.sesionVoz) {
        if (idSesionVoz || dto.origen !== 'VOICE_AI') {
          throw new BadRequestException(
            'La sesión de Mei debe corresponder a un único pedido de voz.',
          );
        }
        const sesion = await tx.sesionVoz.create({
          data: datosSesionVoz(
            { ...dto.sesionVoz, idCliente: cliente.idCliente, estado: 'FINALIZADA', exitosa: true },
            clienteNombre,
          ),
        });
        idSesionVoz = sesion.idSesion;
      } else if (idSesionVoz) {
        const sesion = await tx.sesionVoz.findUnique({ where: { idSesion: idSesionVoz } });
        if (sesion?.idCliente !== cliente.idCliente) {
          throw new BadRequestException('La sesión de Mei debe pertenecer al mismo cliente.');
        }
      }

      const productos = await tx.producto.findMany({
        where: { idProducto: { in: dto.detalles.map((d) => d.idProducto) } },
      });
      const porId = new Map(productos.map((p) => [p.idProducto, p]));

      let importeTotal = 0;
      const detallesData: Prisma.DetallePedidoCreateWithoutPedidoInput[] = [];
      const consumoPorProducto = new Map<number, { cantidad: Prisma.Decimal; ventas: number }>();

      for (const detalle of dto.detalles) {
        const producto = porId.get(detalle.idProducto);
        if (!producto) {
          throw new NotFoundException(`Producto ${detalle.idProducto} no encontrado.`);
        }
        if (!producto.disponible) {
          throw new BadRequestException(`"${producto.nombre}" no esta disponible actualmente.`);
        }
        const subtotalLinea = redondear(Number(producto.precio) * detalle.cantidad);
        importeTotal += subtotalLinea;
        detallesData.push({
          producto: { connect: { idProducto: producto.idProducto } },
          nombreProducto: producto.nombre,
          cantidad: detalle.cantidad,
          precioUnitario: producto.precio,
          subtotal: subtotalLinea,
          notasEspeciales: detalle.notasEspeciales,
        });

        const consumo = consumoPorProducto.get(producto.idProducto);
        consumoPorProducto.set(producto.idProducto, {
          cantidad: (consumo?.cantidad ?? new Prisma.Decimal(0)).plus(detalle.cantidad),
          ventas: (consumo?.ventas ?? 0) + Math.ceil(detalle.cantidad),
        });
      }

      // Actualizar en el mismo orden evita bloqueos cruzados entre pedidos simultaneos.
      for (const [idProducto, consumo] of [...consumoPorProducto].sort(([a], [b]) => a - b)) {
        const filas = await tx.$executeRaw`
          UPDATE productos
          SET stock = stock::numeric - ${consumo.cantidad},
              ventas_mes = ventas_mes + ${consumo.ventas},
              actualizado_en = CURRENT_TIMESTAMP
          WHERE id_producto = ${idProducto}
            AND disponible
            AND stock::numeric >= ${consumo.cantidad}
        `;
        if (filas === 0) {
          throw new BadRequestException(
            `Stock insuficiente o producto no disponible: "${porId.get(idProducto)?.nombre}".`,
          );
        }
      }

      const { subtotal, impuestos, total } = calcularTotales(importeTotal);
      const ahora = new Date();
      const hora = ahora.toLocaleTimeString('es-PE', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

      const [{ id: siguienteId }] = await tx.$queryRaw<[{ id: number }]>`
        SELECT nextval(pg_get_serial_sequence('pedidos', 'id_pedido'))::integer AS id
      `;

      const pedido = await tx.pedido.create({
        data: {
          idPedido: siguienteId,
          codigo: `#${siguienteId}`,
          idCliente: cliente.idCliente,
          clienteNombre,
          clienteTelefono: cliente.telefono,
          clienteDireccion: dto.clienteDireccion,
          idSesionVoz,
          horaPedido: hora,
          tiempoEstimadoEntrega: '20-25 min',
          estado: 'PENDIENTE',
          subtotal,
          impuestos,
          total,
          tipoEntrega: dto.tipoEntrega,
          mesa: dto.mesa,
          notas: dto.notas,
          origen: dto.origen ?? 'WEB',
          prioridad: dto.origen === 'VOICE_AI' ? 'ALTA' : 'NORMAL',
          detalles: { create: detallesData },
        },
        include: INCLUDE_PEDIDO,
      });

      await tx.cliente.update({
        where: { idCliente: cliente.idCliente },
        data: {
          pedidosTotales: { increment: 1 },
          gastoTotal: { increment: total },
          ultimoPedido: `Hoy ${hora}`,
        },
      });

      return pedido;
    });
    this.eventos.avisar();
    return pedidoCreado;
  }

  async actualizarEstado(id: number, dto: ActualizarEstadoPedidoDto) {
    const pedido = await this.findOne(id);

    let notas = pedido.notas ?? undefined;
    if (dto.estado === 'CANCELADO') {
      const motivo = dto.motivoCancelacion || 'Solicitud cliente';
      notas = notas ? `${notas} | Cancelado: ${motivo}` : `Cancelado: ${motivo}`;
    }

    const actualizado = await this.prisma.pedido.update({
      where: { idPedido: id },
      data: {
        estado: dto.estado,
        tiempoEstimadoEntrega: dto.tiempoEstimadoEntrega ?? pedido.tiempoEstimadoEntrega,
        notas,
      },
      include: INCLUDE_PEDIDO,
    });
    this.eventos.avisar();
    return actualizado;
  }
}
