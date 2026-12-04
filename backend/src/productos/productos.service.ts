import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CrearProductoDto } from './dto/producto.dto';
import { ActualizarProductoDto } from './dto/actualizar-producto.dto';
import { FiltroProductoDto } from './dto/filtro-producto.dto';

/** Quita tildes y pasa a minusculas, igual que la busqueda de la carta en el frontend. */
function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

@Injectable()
export class ProductosService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(filtro: FiltroProductoDto = {}) {
    const where: Prisma.ProductoWhereInput = {};
    if (filtro.idCategoria) where.idCategoria = filtro.idCategoria;
    if (filtro.disponible !== undefined) where.disponible = filtro.disponible;
    if (filtro.destacado !== undefined) where.destacado = filtro.destacado;

    const productos = await this.prisma.producto.findMany({
      where,
      include: { categoria: true },
      orderBy: { idProducto: 'asc' },
    });

    if (!filtro.buscar) return productos;
    const termino = normalizar(filtro.buscar);
    return productos.filter(
      (p) =>
        normalizar(p.nombre).includes(termino) ||
        normalizar(p.descripcion).includes(termino) ||
        p.sinonimosVoz.some((s) => normalizar(s).includes(termino)),
    );
  }

  async findOne(id: number) {
    const producto = await this.prisma.producto.findUnique({
      where: { idProducto: id },
      include: { categoria: true },
    });
    if (!producto) throw new NotFoundException(`Producto ${id} no encontrado.`);
    return producto;
  }

  create(dto: CrearProductoDto) {
    return this.prisma.producto.create({
      data: { ...dto, sinonimosVoz: dto.sinonimosVoz ?? [] },
      include: { categoria: true },
    });
  }

  async update(id: number, dto: ActualizarProductoDto) {
    await this.findOne(id);
    return this.prisma.producto.update({
      where: { idProducto: id },
      data: dto,
      include: { categoria: true },
    });
  }

  async toggleDisponibilidad(id: number) {
    const producto = await this.findOne(id);
    return this.prisma.producto.update({
      where: { idProducto: id },
      data: { disponible: !producto.disponible },
      include: { categoria: true },
    });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.producto.delete({ where: { idProducto: id } });
    return { eliminado: true };
  }
}
