import { PrismaClient } from '@prisma/client';
import carta from './carta-ampliada.json';

export async function agregarCarta(prisma: PrismaClient): Promise<number> {
  return prisma.$transaction(async (tx) => {
    // Serializa las cargas para que dos ejecuciones no creen el mismo plato.
    await tx.$executeRaw`LOCK TABLE productos IN SHARE ROW EXCLUSIVE MODE`;
    const existentes = await tx.producto.findMany({
      select: { idCategoria: true, nombre: true },
    });
    const claves = new Set(
      existentes.map((producto) => clave(producto.idCategoria, producto.nombre)),
    );
    const pendientes = carta.productos
      .filter((producto) => !claves.has(clave(producto.idCategoria, producto.nombre)))
      .map(({ foto, ...producto }) => ({
        ...producto,
        imagen: carta.imagenes[foto as keyof typeof carta.imagenes],
      }));

    if (pendientes.length === 0) return 0;
    return (await tx.producto.createMany({ data: pendientes })).count;
  });
}

function clave(categoria: number, nombre: string): string {
  return `${categoria}:${nombre.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase()}`;
}
