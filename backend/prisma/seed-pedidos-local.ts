import { Cliente, EstadoPedido, Prisma, PrismaClient, TipoEntrega } from '@prisma/client';

const nombres = [
  'Lucía',
  'Mariana',
  'Valeria',
  'Patricia',
  'Rocío',
  'Andrea',
  'Claudia',
  'Carmen',
  'Daniel',
  'Luis',
  'Mateo',
  'Javier',
  'Ricardo',
  'Sergio',
  'Andrés',
  'Diego',
];
const apellidos = [
  'Salazar Ríos',
  'Paredes León',
  'Vargas Soto',
  'Torres Aguilar',
  'Rojas Medina',
  'Mendoza Huamán',
  'Vega Flores',
  'Cárdenas Ruiz',
  'Campos Arias',
  'Castro Núñez',
  'Reyes Silva',
];
const ubicaciones = [
  ['Miraflores', 'Calle Las Magnolias'],
  ['Surquillo', 'Jr. Las Dalias'],
  ['San Borja', 'Calle Los Sauces'],
  ['Lince', 'Jr. Los Álamos'],
  ['Jesús María', 'Calle Los Jazmines'],
  ['Magdalena', 'Jr. Los Cedros'],
  ['Pueblo Libre', 'Calle Las Gardenias'],
  ['San Miguel', 'Jr. Los Olivos'],
];
const notasCocina = [
  'Ají en envase aparte',
  'Con poco sillao',
  'Sin cebollita china',
  'Salsa de tamarindo aparte',
];
const notasEntrega = [
  'Tocar el timbre del departamento',
  'Dejar el pedido en recepción',
  'Avisar por el chat al llegar',
  'La entrada está al lado de la cochera',
];

function generador() {
  let estado = 6137;
  return (limite: number) => {
    estado = (Math.imul(1664525, estado) + 1013904223) >>> 0;
    return Math.floor((estado / 2 ** 32) * limite);
  };
}

async function sembrar(prisma: PrismaClient) {
  const azar = generador();
  const productos = await prisma.producto.findMany({
    where: { disponible: true },
    include: { categoria: true },
    orderBy: { idProducto: 'asc' },
  });
  const grupos = ['chaufas', 'saltados', 'especialidades', 'sopas', 'bebidas'].map((slug) =>
    productos.filter((producto) => producto.categoria.slug === slug),
  );
  if (grupos.some((grupo) => !grupo.length))
    throw new Error('Carga la carta antes de generar pedidos.');
  const hoyLima = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Lima' });
  const inicioHoy = new Date(`${hoyLima}T00:00:00-05:00`);
  const minutosHoy = Math.floor((Date.now() - inicioHoy.getTime()) / 60000);

  await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`LOCK TABLE pedidos IN SHARE ROW EXCLUSIVE MODE`;
      const existentes = await tx.pedido.count();
      if (
        existentes === 100 &&
        (await tx.cliente.count({ where: { email: { endsWith: '@example.invalid' } } })) === 42
      )
        return;
      if (existentes || (await tx.cliente.count()))
        throw new Error('La base de pedidos debe estar vacía.');

      const clientes: Cliente[] = [];
      for (let i = 0; i < 42; i++) {
        const [distrito, calle] = ubicaciones[i % ubicaciones.length];
        const nombre = nombres[i % nombres.length];
        const apellido = apellidos[Math.floor(i / nombres.length) + (i % 7)];
        clientes.push(
          await tx.cliente.create({
            data: {
              nombre,
              apellido,
              distrito,
              email: `cliente.${i + 1}@example.invalid`,
              telefono: '—',
              direccion: `${calle} ${120 + azar(750)}, dpto. ${201 + azar(520)}`,
            },
          }),
        );
      }
      const historial = new Map<
        number,
        { pedidos: number; gasto: Prisma.Decimal; fecha: string; plato: string }
      >();

      for (let i = 0; i < 100; i++) {
        const cliente = clientes[i < 42 ? i : azar(clientes.length)];
        const tipoEntrega: TipoEntrega =
          azar(100) < 59 ? 'DELIVERY' : azar(100) < 64 ? 'RECOJO' : 'SALON';
        const estado: EstadoPedido =
          i >= 94
            ? 'PENDIENTE'
            : i >= 86
              ? 'EN_PREPARACION'
              : i % 18 === 0
                ? 'CANCELADO'
                : 'ENTREGADO';
        const minutos =
          i >= 76
            ? Math.max(0, minutosHoy - (99 - i) * 3 - 1)
            : (azar(100) < 56 ? 12 * 60 : 18 * 60) + azar(174);
        const diasAtras = i >= 76 ? 0 : 1 + Math.floor((75 - i) / 4);
        const creadoEn = new Date(inicioHoy.getTime() + (minutos - diasAtras * 1440) * 60000);
        const dia = creadoEn.toLocaleDateString('sv-SE', { timeZone: 'America/Lima' });
        const horaPedido = `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`;
        const principal = grupos[azar(3)];
        const seleccion = new Map<
          number,
          Prisma.DetallePedidoUncheckedCreateWithoutPedidoInput & { subtotal: Prisma.Decimal }
        >();
        const agregar = (
          producto: (typeof productos)[number],
          cantidad: number,
          notasEspeciales?: string,
        ) => {
          const anterior = seleccion.get(producto.idProducto);
          const unidades = cantidad + Number(anterior?.cantidad ?? 0);
          seleccion.set(producto.idProducto, {
            idProducto: producto.idProducto,
            nombreProducto: producto.nombre,
            cantidad: unidades,
            precioUnitario: producto.precio,
            subtotal: producto.precio.mul(unidades),
            notasEspeciales: anterior?.notasEspeciales ?? notasEspeciales,
          });
        };
        const plato = principal[azar(principal.length)];
        agregar(
          plato,
          1 + (azar(100) < 22 ? 1 : 0),
          azar(100) < 29 ? notasCocina[azar(4)] : undefined,
        );
        if (azar(100) < 43) {
          const otroGrupo = grupos[azar(3)];
          agregar(otroGrupo[azar(otroGrupo.length)], 1);
        }
        if (azar(100) < 48) agregar(grupos[3][azar(grupos[3].length)], 1);
        if (azar(100) < 72) agregar(grupos[4][azar(grupos[4].length)], 1 + azar(2));

        const detalles = [...seleccion.values()];
        const total = detalles.reduce(
          (suma, linea) => suma.plus(linea.subtotal),
          new Prisma.Decimal(0),
        );
        const subtotal = total.div('1.18').toDecimalPlaces(2);
        const [{ id }] = await tx.$queryRaw<
          [{ id: number }]
        >`SELECT nextval(pg_get_serial_sequence('pedidos', 'id_pedido'))::integer AS id`;
        await tx.pedido.create({
          data: {
            idPedido: id,
            codigo: `#${id}`,
            idCliente: cliente.idCliente,
            clienteNombre: `${cliente.nombre} ${cliente.apellido}`,
            clienteTelefono: cliente.telefono,
            clienteDireccion:
              tipoEntrega === 'DELIVERY' ? `${cliente.direccion}, ${cliente.distrito}` : undefined,
            fechaPedido: new Date(`${dia}T00:00:00Z`),
            horaPedido,
            creadoEn,
            estado,
            tipoEntrega,
            mesa: tipoEntrega === 'SALON' ? `Mesa ${1 + azar(12)}` : undefined,
            notas: tipoEntrega === 'DELIVERY' && azar(100) < 36 ? notasEntrega[azar(4)] : undefined,
            tiempoEstimadoEntrega:
              estado === 'EN_PREPARACION' && i % 3 === 0
                ? 'Listo'
                : tipoEntrega === 'DELIVERY'
                  ? '35-45 min'
                  : '15-20 min',
            subtotal,
            impuestos: total.minus(subtotal),
            total,
            detalles: { create: detalles },
          },
        });

        if (estado !== 'CANCELADO') {
          const anterior = historial.get(cliente.idCliente);
          historial.set(cliente.idCliente, {
            pedidos: (anterior?.pedidos ?? 0) + 1,
            gasto: total.plus(anterior?.gasto ?? 0),
            fecha: `${dia} ${horaPedido}`,
            plato: plato.nombre,
          });
        }
      }

      for (const [idCliente, datos] of historial) {
        await tx.cliente.update({
          where: { idCliente },
          data: {
            pedidosTotales: datos.pedidos,
            gastoTotal: datos.gasto,
            ultimoPedido: datos.fecha,
            platoFavorito: datos.plato,
            nivel: datos.pedidos >= 3 ? 'FRECUENTE' : 'NUEVO',
          },
        });
      }
    },
    { timeout: 30000 },
  );
}

async function main() {
  const conexion = new URL(process.env.DATABASE_URL ?? '');
  const local =
    ['localhost', '127.0.0.1'].includes(conexion.hostname) &&
    conexion.pathname === '/chifawok_pedidos_local';
  const nube = conexion.hostname === 'db' && conexion.pathname === '/chifawok_pedidos_nube';
  if (!local && !nube) {
    throw new Error('Utiliza la base separada de pedidos de demostración.');
  }
  const prisma = new PrismaClient();
  try {
    await sembrar(prisma);
    console.log('100 pedidos disponibles en el panel de demostración.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
