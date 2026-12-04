import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { agregarCarta } from './agregar-carta';

/**
 * Datos de demostracion para PostgreSQL, equivalentes a los que StorageService
 * cargaba en LocalStorage (src/app/services/storage.service.ts del frontend).
 * Permite levantar el backend con la misma carta, pedidos, clientes y cuentas demo.
 */
const prisma = new PrismaClient();

async function main() {
  console.log('Sembrando datos de demostracion...');

  // ---------------------------------------------------------------------
  // Categorias
  // ---------------------------------------------------------------------
  const categorias = await Promise.all(
    [
      { idCategoria: 1, nombre: 'Especialidades', slug: 'especialidades', descripcion: 'Recetas maestras del Wok con tecnica ancestral cantonesa y sazon criolla', icono: 'star' },
      { idCategoria: 2, nombre: 'Chaufas', slug: 'chaufas', descripcion: 'Arroz al wok con fuego alto, sillao oriental, cebollita china y carnes selectas', icono: 'rice_bowl' },
      { idCategoria: 3, nombre: 'Saltados', slug: 'saltados', descripcion: 'Cortes jugosos al wok flameados con pisco, cebolla morada, tomate y aji amarillo', icono: 'skillet' },
      { idCategoria: 4, nombre: 'Sopas & Entradas', slug: 'sopas', descripcion: 'Wantanes crujientes, siu mai artesanal y caldos reconfortantes', icono: 'ramen_dining' },
      { idCategoria: 5, nombre: 'Bebidas', slug: 'bebidas', descripcion: 'Refrescos tipicos, cervezas y gaseosas para acompanar tu banquete', icono: 'local_bar' },
    ].map((c) =>
      prisma.categoria.upsert({ where: { idCategoria: c.idCategoria }, create: c, update: c }),
    ),
  );
  console.log(`  categorias: ${categorias.length}`);

  // ---------------------------------------------------------------------
  // Productos (misma carta de 11 platos del seed del frontend)
  // ---------------------------------------------------------------------
  const productos = [
    { idProducto: 1, nombre: 'Arroz Chaufa Especial', descripcion: 'Una vibrante mezcla de arroz frito al wok con chancho asado al cilindro, lomo tierno, langostinos frescos, huevo y cebollita china, salteado a fuego rugiente.', precio: 32.0, stock: 45, idCategoria: 2, disponible: true, imagen: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=800&q=80', destacado: true, porciones: 'Familiar (2 personas)', sinonimosVoz: ['chaufa especial', 'arroz chaufa', 'chaufa mixto', 'chaufa con todo'], tiempoPreparacionMin: 8, ventasMes: 412 },
    { idProducto: 2, nombre: 'Pollo Tipa Kay', descripcion: 'Trozos de pechuga de pollo crocantes banados en nuestra salsa agridulce especial de tamarindo y pina golden, con ajonjoli tostado y durazno.', precio: 28.0, stock: 32, idCategoria: 1, disponible: true, imagen: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&w=800&q=80', destacado: true, porciones: 'Individual generoso', sinonimosVoz: ['tipakay', 'pollo agridulce', 'pollo con pina', 'tipa kay'], tiempoPreparacionMin: 10, ventasMes: 285 },
    { idProducto: 3, nombre: 'Tallarin Saltado de Lomo', descripcion: 'Fideos gruesos de huevo salteados al wok con tiernas tiras de lomo fino, cebolla roja crujiente, tomates jugosos y reduccion de sillao y salsa de ostion.', precio: 35.0, stock: 28, idCategoria: 3, disponible: true, imagen: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80', destacado: true, porciones: 'Individual generoso', sinonimosVoz: ['tallarin saltado', 'tallarines con lomo', 'saltado de fideos'], tiempoPreparacionMin: 9, ventasMes: 310 },
    { idProducto: 4, nombre: 'Aeropuerto Familiar', descripcion: 'La combinacion definitiva: arroz chaufa y fideos salteados al wok con frijolito chino, pollo en cubos, chancho y cubierto con crujiente wantan frito.', precio: 30.0, stock: 40, idCategoria: 2, disponible: true, imagen: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80', destacado: true, porciones: 'Familiar', sinonimosVoz: ['aeropuerto', 'arroz aeropuerto', 'aeropuerto mixto', 'aeropuerto de pollo'], tiempoPreparacionMin: 11, ventasMes: 240 },
    { idProducto: 5, nombre: 'Kam Lu Wantan Especial', descripcion: 'Wantanes crocantes artesanales rellenos de cerdo y langostino, coronados con pina, durazno, pollo, langostinos y lomo banados en salsa agridulce de la casa.', precio: 38.0, stock: 18, idCategoria: 1, disponible: true, imagen: 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?auto=format&fit=crop&w=800&q=80', destacado: false, porciones: 'Familiar', sinonimosVoz: ['kam lu wantan', 'wantan agridulce', 'kamlu'], tiempoPreparacionMin: 12, ventasMes: 195 },
    { idProducto: 6, nombre: 'Pollo Chi Jau Kay', descripcion: 'Pechuga deshuesada crujiente cubierta con aromatica salsa de ostion, canela china, cebollita china y pimiento rojo.', precio: 29.0, stock: 25, idCategoria: 1, disponible: true, imagen: 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=800&q=80', destacado: false, porciones: 'Individual', sinonimosVoz: ['chijaukay', 'pollo chi jau kay', 'chi jau kai'], tiempoPreparacionMin: 10, ventasMes: 215 },
    { idProducto: 7, nombre: 'Sopa Wantan Especial', descripcion: 'Caldo reconfortante de gallina y kion con wantanes rellenos de cerdo y langostinos, col china, fideos de arroz, chancho asado y huevo de codorniz.', precio: 22.0, stock: 20, idCategoria: 4, disponible: true, imagen: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80', destacado: false, porciones: 'Tazon grande', sinonimosVoz: ['sopa wantan', 'sopa wantan especial', 'sopa chifa'], tiempoPreparacionMin: 7, ventasMes: 198 },
    { idProducto: 8, nombre: 'Wantan Frito Clasico (12 unidades)', descripcion: 'Crujientes wantanes dorados al instante acompanados de generosa salsa de tamarindo casera.', precio: 16.0, stock: 60, idCategoria: 4, disponible: true, imagen: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=800&q=80', destacado: false, porciones: '12 unidades', sinonimosVoz: ['wantan frito', 'wantanes', 'docena de wantanes'], tiempoPreparacionMin: 5, ventasMes: 520 },
    { idProducto: 9, nombre: 'Siu Mai Artesanal al Vapor (6 unidades)', descripcion: 'Bocaditos al vapor rellenos de carne de cerdo magra, langostinos finamente picados y hongos shiitake con un toque de aceite de ajonjoli.', precio: 18.0, stock: 30, idCategoria: 4, disponible: true, imagen: 'https://images.unsplash.com/photo-1576618148400-f54bed99fcfd?auto=format&fit=crop&w=800&q=80', destacado: false, porciones: '6 unidades', sinonimosVoz: ['siu mai', 'shiu mai', 'dim sum'], tiempoPreparacionMin: 8, ventasMes: 140 },
    { idProducto: 10, nombre: 'Inka Kola 1L (Helada)', descripcion: 'La bebida de sabor nacional bien helada, el maridaje perfecto para un autentico banquete chifero.', precio: 9.0, stock: 85, idCategoria: 5, disponible: true, imagen: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=800&q=80', destacado: false, porciones: 'Botella 1 Litro', sinonimosVoz: ['inka kola', 'inca kola', 'gaseosa helada', 'inka kola de litro'], tiempoPreparacionMin: 1, ventasMes: 530 },
    { idProducto: 11, nombre: 'Chicha Morada Clasica de Maiz Morado (1L)', descripcion: 'Elaborada artesanalmente con maiz morado culli, pina, manzana, canela, clavo de olor y gotas de limon sutil.', precio: 10.0, stock: 50, idCategoria: 5, disponible: true, imagen: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=800&q=80', destacado: false, porciones: 'Jarra 1 Litro', sinonimosVoz: ['chicha', 'chicha morada', 'jarra de chicha'], tiempoPreparacionMin: 2, ventasMes: 310 },
  ];
  for (const p of productos) {
    await prisma.producto.upsert({ where: { idProducto: p.idProducto }, create: p, update: p });
  }
  const adicionales = await agregarCarta(prisma);
  console.log(`  productos base: ${productos.length}; nuevos en carta ampliada: ${adicionales}`);

  // ---------------------------------------------------------------------
  // Usuarios demo (ADMIN y CLIENTE) con password hasheado via bcrypt
  // ---------------------------------------------------------------------
  const saltRounds = 12;
  const hashAdmin = await bcrypt.hash('ChifaSabor2025', saltRounds);
  const hashCliente = await bcrypt.hash('Comensal2025', saltRounds);

  const admin = await prisma.usuario.upsert({
    where: { email: 'gerencia@chifawok.pe' },
    create: {
      nombre: 'Carlos',
      apellido: 'Wong (Chef & Admin)',
      email: 'gerencia@chifawok.pe',
      rol: 'ADMIN',
      passwordHash: hashAdmin,
      passwordSalt: 'bcrypt',
    },
    update: {},
  });

  const usuarioCliente = await prisma.usuario.upsert({
    where: { email: 'carlos.mendoza@email.pe' },
    create: {
      nombre: 'Carlos',
      apellido: 'Mendoza',
      email: 'carlos.mendoza@email.pe',
      telefono: '+51 987 654 321',
      direccion: 'Av. Pardo 450, Dpto 602, Miraflores',
      rol: 'CLIENTE',
      passwordHash: hashCliente,
      passwordSalt: 'bcrypt',
    },
    update: {},
  });
  console.log(`  usuarios demo: ADMIN (${admin.email}), CLIENTE (${usuarioCliente.email})`);

  // ---------------------------------------------------------------------
  // Clientes (directorio / CRM)
  // ---------------------------------------------------------------------
  const clientesSeed = [
    { idCliente: 1, idUsuario: usuarioCliente.idUsuario, nombre: 'Carlos', apellido: 'Mendoza', telefono: '+51 987 654 321', email: 'carlos.mendoza@email.pe', direccion: 'Av. Pardo 450, Dpto 602', distrito: 'Miraflores', nivel: 'ORO_VIP' as const, pedidosTotales: 28, gastoTotal: 1840.0, canalHabitual: 'VOICE_AI' as const, platoFavorito: 'Chaufa Especial + Wantan', ultimoPedido: 'Hoy 12:40 PM', puntosDragon: 1420, perfilVoz: { acento_detectado: 'Limeno / Rapido', preferencias_culinarias: 'Prefiere chaufa poco sillao, aji en pote aparte, sin cebollita china.', horario_habitual: 'Almuerzo (12:30 - 1:30 PM)' } },
    { idCliente: 2, nombre: 'Lucia', apellido: 'Salazar', telefono: '+51 912 345 678', email: 'lucia.salazar@peru.com', direccion: 'Calle Los Pinos 230', distrito: 'San Isidro', nivel: 'FRECUENTE' as const, pedidosTotales: 14, gastoTotal: 920.0, canalHabitual: 'VOICE_AI' as const, platoFavorito: 'Pollo Tipakay', ultimoPedido: 'Ayer 7:30 PM', puntosDragon: 780, perfilVoz: { acento_detectado: 'Estandar', preferencias_culinarias: 'Gusta de salsas agridulces y pina fresca.', horario_habitual: 'Cena (7:00 - 8:30 PM)' } },
    { idCliente: 3, nombre: 'Jorge', apellido: 'Alva', telefono: '+51 999 888 777', email: 'jorge.alva@gmail.com', direccion: 'Jr. Monte Umbroso 140', distrito: 'Surco', nivel: 'FRECUENTE' as const, pedidosTotales: 11, gastoTotal: 690.0, canalHabitual: 'WEB' as const, platoFavorito: 'Tallarin Saltado Lomo', ultimoPedido: 'Hace 3 dias', puntosDragon: 520, perfilVoz: { acento_detectado: 'Neutro', preferencias_culinarias: 'Tallarines con lomo jugoso y chicha morada.', horario_habitual: 'Almuerzo (1:00 PM)' } },
    { idCliente: 4, nombre: 'Ana Maria', apellido: 'Wong', telefono: '+51 945 112 233', email: 'am.wong@empresa.com.pe', direccion: 'Av. San Borja Sur 890', distrito: 'San Borja', nivel: 'ORO_VIP' as const, pedidosTotales: 22, gastoTotal: 1410.0, canalHabitual: 'VOICE_AI' as const, platoFavorito: 'Aeropuerto Especial', ultimoPedido: 'Hoy 1:15 PM', puntosDragon: 1180, perfilVoz: { acento_detectado: 'Cantones-Peruano', preferencias_culinarias: 'Conocedora experta del Wok Hei, pide puntos exactos de coccion.', horario_habitual: 'Fines de semana y almuerzos familiares' } },
    { idCliente: 5, nombre: 'Diego', apellido: 'Morales', telefono: '+51 933 221 144', email: 'diego.morales@outlook.com', direccion: 'Jr. Bolognesi 345', distrito: 'Magdalena', nivel: 'NUEVO' as const, pedidosTotales: 2, gastoTotal: 115.0, canalHabitual: 'VOICE_AI' as const, platoFavorito: 'Kam Lu Wantan', ultimoPedido: 'Esta semana', puntosDragon: 115, perfilVoz: { acento_detectado: 'Juvenil / Urbano', preferencias_culinarias: 'Le gustan los wantanes crujientes y comida abundante bien taipa.', horario_habitual: 'Noches de fin de semana' } },
  ];
  for (const c of clientesSeed) {
    await prisma.cliente.upsert({ where: { idCliente: c.idCliente }, create: c, update: c });
  }
  console.log(`  clientes: ${clientesSeed.length}`);

  // ---------------------------------------------------------------------
  // Sesiones de voz (Mei) y pedidos ligados
  // ---------------------------------------------------------------------
  const sesionesSeed = [
    { idSesion: 4812, codigoLlamada: '#CW-4812', idCliente: 1, clienteNombre: 'Carlos Mendoza', ubicacion: 'Miraflores - Web Desktop', canal: 'Voice AI Web', fecha: new Date('2026-11-20'), hora: '12:43 PM', duracionSegundos: 36, exitosa: true, confianza: 99.1, transcripcionUsuario: 'Quiero un arroz chaufa especial con poco sillao y dos Inka Kola heladas al toque por favor.', respuestaMei: 'Excelente eleccion. He anadido a tu pedido 1 Arroz Chaufa Especial con poco sillao y 2 Inka Kola de 1L bien heladas.', platosIdentificados: ['Arroz Chaufa Especial', 'Inka Kola 1L (x2)'], modificadoresJerga: ['Poco sillao', 'Al toque (Prioridad Alta)'], estado: 'FINALIZADA' as const },
    { idSesion: 4811, codigoLlamada: '#CW-4811', idCliente: 5, clienteNombre: 'Diego Morales', ubicacion: 'San Isidro - Movil', canal: 'Voice AI Movil', fecha: new Date('2026-11-20'), hora: '12:39 PM', duracionSegundos: 48, exitosa: true, confianza: 98.6, transcripcionUsuario: 'Mandame un Aeropuerto de pollo bien taipa, sin cebollita china y harto aji.', respuestaMei: 'Entendido, prepararemos un Aeropuerto de pollo generoso bien taipa, sin cebollita china y con harto aji chifero en pote aparte.', platosIdentificados: ['Aeropuerto Familiar'], modificadoresJerga: ['Bien taipa (Porcion generosa)', 'Sin cebollita china', 'Harto aji'], estado: 'FINALIZADA' as const },
    { idSesion: 4810, codigoLlamada: '#CW-4810', idCliente: 3, clienteNombre: 'Jorge Alva', ubicacion: 'Surco - Movil', canal: 'Voice AI Movil', fecha: new Date('2026-11-20'), hora: '12:31 PM', duracionSegundos: 29, exitosa: true, confianza: 99.4, transcripcionUsuario: 'Un Pollo Tipakay con arroz chaufa y una docena de wantanes fritos con tamarindo.', respuestaMei: 'Perfecto, anotado: 1 Pollo Tipakay con chaufa y 1 docena de Wantanes Fritos con salsa tamarindo artesanal. Total S/ 44.00.', platosIdentificados: ['Pollo Tipa Kay', 'Wantan Frito Clasico (12 unidades)'], modificadoresJerga: ['Con tamarindo'], estado: 'FINALIZADA' as const },
  ];
  for (const s of sesionesSeed) {
    await prisma.sesionVoz.upsert({ where: { idSesion: s.idSesion }, create: s, update: s });
  }
  console.log(`  sesiones de voz: ${sesionesSeed.length}`);

  const pedidosSeed = [
    { idPedido: 1042, codigo: '#1042', idCliente: 1, clienteNombre: 'Carlos Mendoza', clienteTelefono: '+51 987 654 321', idSesionVoz: 4812, fechaPedido: new Date('2026-11-20'), horaPedido: '12:43 PM', tiempoEstimadoEntrega: '15 min', estado: 'PENDIENTE' as const, subtotal: 50.0, impuestos: 8.0, total: 58.0, tipoEntrega: 'SALON' as const, mesa: 'Mesa 4 - Salon Principal', notas: 'Sin cebollita china en el chaufa. Bien taipa.', origen: 'VOICE_AI' as const, prioridad: 'ALTA' as const,
      detalles: [
        { idProducto: 1, nombreProducto: 'Arroz Chaufa Especial', cantidad: 1, precioUnitario: 32.0, subtotal: 32.0, notasEspeciales: 'Sin cebollita china' },
        { idProducto: 10, nombreProducto: 'Inka Kola 1L (Helada)', cantidad: 2, precioUnitario: 9.0, subtotal: 18.0, notasEspeciales: 'Bien heladas' },
      ] },
    { idPedido: 1043, codigo: '#1043', idCliente: 5, clienteNombre: 'Diego Morales', clienteTelefono: '+51 933 221 144', idSesionVoz: 4811, fechaPedido: new Date('2026-11-20'), horaPedido: '12:45 PM', tiempoEstimadoEntrega: '20 min', estado: 'PENDIENTE' as const, subtotal: 62.5, impuestos: 10.0, total: 72.5, tipoEntrega: 'RECOJO' as const, notas: 'Harto aji en pote aparte y salsa de tamarindo extra.', origen: 'VOICE_AI' as const, prioridad: 'NORMAL' as const,
      detalles: [
        { idProducto: 5, nombreProducto: 'Kam Lu Wantan Especial', cantidad: 1, precioUnitario: 38.0, subtotal: 38.0 },
        { idProducto: 7, nombreProducto: 'Sopa Wantan Especial', cantidad: 1, precioUnitario: 22.0, subtotal: 22.0 },
      ] },
    { idPedido: 1030, codigo: '#1030', idCliente: 1, clienteNombre: 'Carlos Mendoza', clienteTelefono: '+51 987 654 321', fechaPedido: new Date('2026-11-19'), horaPedido: '08:15 PM', estado: 'ENTREGADO' as const, subtotal: 24.0, impuestos: 4.0, total: 28.0, tipoEntrega: 'DELIVERY' as const, origen: 'VOICE_AI' as const,
      detalles: [
        { idProducto: 3, nombreProducto: 'Tallarin Saltado de Lomo', cantidad: 1, precioUnitario: 28.0, subtotal: 28.0 },
      ] },
  ];
  for (const { detalles, ...pedido } of pedidosSeed) {
    await prisma.pedido.upsert({
      where: { idPedido: pedido.idPedido },
      create: { ...pedido, detalles: { create: detalles } },
      update: pedido,
    });
  }
  console.log(`  pedidos: ${pedidosSeed.length}`);

  console.log('Siembra completada.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
