import { Categoria } from './categoria.model';
import { EstadoPedido, Pedido, TipoEntrega } from './pedido.model';
import { Producto } from './producto.model';

export type CategoriaApi = Omit<Categoria, 'id_categoria'> & { idCategoria: number };

export interface ProductoApi {
  idProducto: number;
  nombre: string;
  descripcion: string;
  precio: string | number;
  stock: number;
  categoria: CategoriaApi;
  disponible: boolean;
  imagen: string;
  destacado: boolean;
  porciones: string | null;
  sinonimosVoz: string[];
  tiempoPreparacionMin: number | null;
  ventasMes: number;
}

export function categoriaDesdeApi(categoria: CategoriaApi): Categoria {
  const { idCategoria, ...datos } = categoria;
  return { ...datos, id_categoria: idCategoria };
}

export function productoDesdeApi(producto: ProductoApi): Producto {
  return {
    id_producto: producto.idProducto,
    nombre: producto.nombre,
    descripcion: producto.descripcion,
    precio: Number(producto.precio),
    stock: producto.stock,
    id_categoria: producto.categoria.idCategoria,
    categoria_nombre: producto.categoria.nombre,
    disponible: producto.disponible,
    imagen: producto.imagen,
    destacado: producto.destacado,
    porciones: producto.porciones ?? undefined,
    sinonimos_voz: producto.sinonimosVoz,
    tiempo_preparacion_min: producto.tiempoPreparacionMin ?? undefined,
    ventas_mes: producto.ventasMes
  };
}

export interface PedidoApi {
  idPedido: number;
  codigo: string;
  idCliente: number;
  clienteNombre: string;
  clienteTelefono: string;
  clienteDireccion: string | null;
  idSesionVoz: number | null;
  fechaPedido: string;
  horaPedido: string;
  tiempoEstimadoEntrega: string | null;
  estado: Uppercase<EstadoPedido>;
  total: string;
  subtotal: string;
  impuestos: string;
  tipoEntrega: Uppercase<TipoEntrega>;
  mesa: string | null;
  repartidor: string | null;
  notas: string | null;
  origen: 'VOICE_AI' | 'WEB';
  prioridad: 'ALTA' | 'NORMAL';
  detalles: {
    idDetalle: number;
    idProducto: number;
    nombreProducto: string;
    cantidad: string;
    precioUnitario: string;
    subtotal: string;
    notasEspeciales: string | null;
  }[];
}

export function pedidoDesdeApi(pedido: PedidoApi): Pedido {
  return {
    id_pedido: pedido.idPedido,
    codigo: pedido.codigo,
    id_cliente: pedido.idCliente,
    cliente_nombre: pedido.clienteNombre,
    cliente_telefono: pedido.clienteTelefono,
    cliente_direccion: pedido.clienteDireccion ?? undefined,
    id_sesion_voz: pedido.idSesionVoz ?? undefined,
    fecha_pedido: pedido.fechaPedido.slice(0, 10),
    hora_pedido: pedido.horaPedido,
    tiempo_estimado_entrega: pedido.tiempoEstimadoEntrega ?? undefined,
    estado: pedido.estado.toLowerCase() as EstadoPedido,
    total: Number(pedido.total),
    subtotal: Number(pedido.subtotal),
    impuestos: Number(pedido.impuestos),
    tipo_entrega: pedido.tipoEntrega.toLowerCase() as TipoEntrega,
    mesa: pedido.mesa ?? undefined,
    repartidor: pedido.repartidor ?? undefined,
    notas: pedido.notas ?? undefined,
    origen: pedido.origen === 'VOICE_AI' ? 'voice_ai' : 'web',
    prioridad: pedido.prioridad === 'ALTA' ? 'alta' : 'normal',
    detalles: pedido.detalles.map(detalle => ({
      id_detalle: detalle.idDetalle,
      id_producto: detalle.idProducto,
      nombre_producto: detalle.nombreProducto,
      cantidad: Number(detalle.cantidad),
      precio_unitario: Number(detalle.precioUnitario),
      subtotal: Number(detalle.subtotal),
      notas_especiales: detalle.notasEspeciales ?? undefined
    }))
  };
}
