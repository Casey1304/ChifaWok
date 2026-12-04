import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CrearCategoriaDto } from './dto/categoria.dto';
import { ActualizarCategoriaDto } from './dto/actualizar-categoria.dto';

@Injectable()
export class CategoriasService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.categoria.findMany({ orderBy: { idCategoria: 'asc' } });
  }

  async findOne(id: number) {
    const categoria = await this.prisma.categoria.findUnique({ where: { idCategoria: id } });
    if (!categoria) throw new NotFoundException(`Categoria ${id} no encontrada.`);
    return categoria;
  }

  create(dto: CrearCategoriaDto) {
    return this.prisma.categoria.create({ data: dto });
  }

  async update(id: number, dto: ActualizarCategoriaDto) {
    await this.findOne(id);
    return this.prisma.categoria.update({ where: { idCategoria: id }, data: dto });
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.categoria.delete({ where: { idCategoria: id } });
    return { eliminado: true };
  }
}
