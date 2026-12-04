import { PrismaClient } from '@prisma/client';

async function main() {
  const conexion = new URL(process.env.DATABASE_URL ?? '');
  if (
    conexion.hostname !== 'db' ||
    conexion.pathname !== '/chifawok' ||
    process.env.CHIFAWOK_SEED_VOZ !== '1'
  ) {
    throw new Error('La carga de sesiones requiere la base y la opción autorizadas.');
  }

  const prisma = new PrismaClient();
  try {
    await prisma.$transaction(async (tx) => {
      const pedidos = await tx.pedido.findMany({
        where: { cliente: { email: { endsWith: '@example.invalid' } } },
        include: { detalles: true },
        orderBy: { idPedido: 'asc' },
      });
      if (pedidos.length !== 100) throw new Error('Se esperaban 100 pedidos de muestra.');

      for (const pedido of pedidos.filter((_, indice) => indice % 5 === 0)) {
        if (pedido.idSesionVoz) continue;
        const platos = pedido.detalles.map((detalle) => detalle.nombreProducto);
        const lista = pedido.detalles
          .map((detalle) => `${detalle.cantidad} ${detalle.nombreProducto}`)
          .join(', ');
        const sesion = await tx.sesionVoz.create({
          data: {
            codigoLlamada: `#CW-${pedido.idPedido}`,
            idCliente: pedido.idCliente,
            clienteNombre: pedido.clienteNombre,
            ubicacion: pedido.clienteDireccion ?? pedido.mesa ?? 'Recojo en local',
            canal: 'Mei Web',
            fecha: pedido.fechaPedido,
            hora: pedido.horaPedido,
            duracionSegundos: 22 + (pedido.idPedido % 35),
            exitosa: true,
            confianza: 94 + (pedido.idPedido % 6),
            transcripcionUsuario: `Hola Mei, quisiera ${lista}, por favor.`,
            respuestaMei: `Anotado. Tu pedido incluye ${lista}.`,
            platosIdentificados: platos,
            modificadoresJerga: [],
            estado: 'FINALIZADA',
            creadoEn: pedido.creadoEn,
          },
        });
        await tx.pedido.update({
          where: { idPedido: pedido.idPedido },
          data: { idSesionVoz: sesion.idSesion, origen: 'VOICE_AI' },
        });
        await tx.cliente.update({
          where: { idCliente: pedido.idCliente },
          data: { canalHabitual: 'VOICE_AI' },
        });
      }
    }, { timeout: 30000 });
    console.log('Sesiones de Mei vinculadas a 20 pedidos.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
