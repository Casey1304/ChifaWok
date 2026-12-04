import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { datosSesionVoz } from './datos-sesion-voz';
import { CrearSesionVozDto } from './dto/crear-sesion-voz.dto';

@Injectable()
export class SesionesVozService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.sesionVoz.findMany({
      include: { cliente: true, pedido: true },
      orderBy: { creadoEn: 'desc' },
    });
  }

  async findOne(id: number) {
    const sesion = await this.prisma.sesionVoz.findUnique({
      where: { idSesion: id },
      include: { cliente: true, pedido: true },
    });
    if (!sesion) throw new NotFoundException(`Sesion de voz ${id} no encontrada.`);
    return sesion;
  }

  async create(dto: CrearSesionVozDto) {
    const cliente = dto.idCliente
      ? await this.prisma.cliente.findUnique({ where: { idCliente: dto.idCliente } })
      : null;

    return this.prisma.sesionVoz.create({
      data: datosSesionVoz(
        { ...dto, exitosa: dto.exitosa ?? true },
        cliente ? [cliente.nombre, cliente.apellido].join(' ').trim() : 'Invitado',
      ),
    });
  }

  /**
   * Metricas calculadas a partir de las sesiones guardadas, equivalentes a la
   * pantalla "Metricas & Voice AI" del panel administrativo: confianza media,
   * duracion media, tasa de conversion a pedido y platos mas pedidos por voz.
   */
  async metricas() {
    const sesiones = await this.prisma.sesionVoz.findMany({
      include: { pedido: { select: { idPedido: true } } },
    });
    const total = sesiones.length;
    if (total === 0) {
      return {
        totalSesiones: 0,
        confianzaPromedio: 0,
        duracionPromedioSegundos: 0,
        tasaConversion: '0%',
        platosMasPedidos: [] as { plato: string; conteo: number }[],
      };
    }

    const sesionesConVoz = sesiones.filter((s) => s.duracionSegundos > 0);
    const cantidadConVoz = sesionesConVoz.length || 1;
    const confianzaPromedio =
      sesionesConVoz.reduce((sum, s) => sum + Number(s.confianza), 0) / cantidadConVoz;
    const duracionPromedio =
      sesionesConVoz.reduce((sum, s) => sum + s.duracionSegundos, 0) / cantidadConVoz;
    const conConversion = sesiones.filter((s) => s.pedido !== null).length;

    const conteoPlatos = new Map<string, number>();
    for (const sesion of sesiones) {
      for (const plato of sesion.platosIdentificados) {
        conteoPlatos.set(plato, (conteoPlatos.get(plato) ?? 0) + 1);
      }
    }
    const platosMasPedidos = [...conteoPlatos.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([plato, conteo]) => ({ plato, conteo }));

    return {
      totalSesiones: total,
      confianzaPromedio: Math.round(confianzaPromedio * 10) / 10,
      duracionPromedioSegundos: Math.round(duracionPromedio),
      tasaConversion: `${Math.round((conConversion / total) * 100)}%`,
      platosMasPedidos,
    };
  }
}
