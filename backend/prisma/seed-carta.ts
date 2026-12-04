import { PrismaClient } from '@prisma/client';
import { agregarCarta } from './agregar-carta';

const prisma = new PrismaClient();

agregarCarta(prisma)
  .then((cantidad) => console.log(`Productos nuevos: ${cantidad}`))
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
