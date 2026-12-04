import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { agregarCarta } from './agregar-carta';
import { categorias, productos } from './catalogo-base';

const prisma = new PrismaClient();

async function iniciar() {
  const email = process.env.CHIFAWOK_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.CHIFAWOK_ADMIN_PASSWORD;
  if (Boolean(email) !== Boolean(password)) {
    throw new Error('Configura conjuntamente el correo y la contraseña del administrador inicial.');
  }
  if (email && password) {
    const bytes = Buffer.byteLength(password, 'utf8');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || bytes < 16 || bytes > 72) {
      throw new Error('Se requiere un correo válido y una contraseña de 16 a 72 bytes.');
    }
  }

  await prisma.$transaction([
    prisma.categoria.createMany({ data: categorias, skipDuplicates: true }),
    prisma.producto.createMany({ data: productos, skipDuplicates: true }),
  ]);
  await agregarCarta(prisma);

  if (email && password) {
    const existente = await prisma.usuario.findUnique({ where: { email } });
    if (existente && (existente.rol !== 'ADMIN' || !existente.activo)) {
      throw new Error('El correo de administración corresponde a otra cuenta o está desactivado.');
    }
    if (!existente) {
      const passwordSalt = await bcrypt.genSalt(12);
      await prisma.usuario.create({
        data: {
          nombre: 'Administración',
          apellido: 'Chifa Wok',
          email,
          rol: 'ADMIN',
          passwordSalt,
          passwordHash: await bcrypt.hash(password, passwordSalt),
        },
      });
    }
  }
  console.log('Catálogo de Chifa Wok listo.');
}

iniciar()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : 'Error desconocido.';
    console.error(message);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
