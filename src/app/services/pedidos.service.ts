import { Injectable, signal, computed, effect } from '@angular/core';
import { StorageService } from './storage.service';
import { Pedido, EstadoPedido, DetallePedido, TipoEntrega } from '../models/pedido.model';
import { calcularTotales } from '../utils/totales.util';
import { PedidoApi, pedidoDesdeApi } from '../models/api.model';
import { ApiService, mensajeApi } from './api.service';
import { AuthService } from './auth.service';
import { ProductosService } from './productos.service';
import { API_BASE } from '../api-mode';

@Injectable({
  providedIn: 'root'
})
export class PedidosService {
  private readonly PEDIDOS_KEY = 'pedidos';
  
  readonly pedidos = signal<Pedido[]>([]);
  readonly error = signal('');
  private versionPedidos = 0;

  // Categorized order signals for Admin KDS
  readonly pedidosNuevos = computed(() => 
    this.pedidos().filter(p => p.estado === 'pendiente')
  );
  
  readonly pedidosEnCocina = computed(() => 
    this.pedidos().filter(p => p.estado === 'en_preparacion' && (!p.tiempo_estimado_entrega || !p.tiempo_estimado_entrega.includes('Listo')))
  );

  readonly pedidosListos = computed(() => 
    this.pedidos().filter(p => p.estado === 'en_preparacion' && p.tiempo_estimado_entrega && p.tiempo_estimado_entrega.includes('Listo'))
  );

  readonly pedidosEntregados = computed(() => 
    this.pedidos().filter(p => p.estado === 'entregado')
  );

  readonly pedidosCancelados = computed(() => 
    this.pedidos().filter(p => p.estado === 'cancelado')
  );

  readonly totalVentasDia = computed(() => {
    const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Lima' });
    return this.pedidos()
      .filter(p => p.fecha_pedido === hoy && p.estado !== 'cancelado')
      .reduce((sum, p) => sum + p.total, 0);
  });

  readonly totalPedidosDia = computed(() => {
    const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Lima' });
    return this.pedidos().filter(p => p.fecha_pedido === hoy && p.estado !== 'cancelado').length;
  });

  constructor(
    private storage: StorageService,
    private api: ApiService,
    private auth: AuthService,
    private productos: ProductosService
  ) {
    if (api.activa) {
      effect(onCleanup => {
        const usuario = this.auth.currentUser();
        this.pedidos.set([]);
        this.error.set('');
        if (!usuario) return;
        void this.loadPedidos();
        const eventos = new EventSource(`${API_BASE}/eventos-pedidos`);
        eventos.onmessage = evento => {
          if (evento.data === 'actualizar') void this.loadPedidos();
        };
        const timer = setInterval(() => {
          if (document.visibilityState === 'visible') void this.loadPedidos();
        }, 10000);
        onCleanup(() => {
          eventos.close();
          clearInterval(timer);
        });
      }, { allowSignalWrites: true });
      return;
    }
    void this.loadPedidos();
  }

  async loadPedidos(): Promise<void> {
    if (this.api.activa) {
      const token = this.auth.currentUser()?.token;
      if (!token) return;
      const version = this.versionPedidos;
      try {
        const lista = await this.api.request<PedidoApi[]>('GET', '/pedidos');
        if (token !== this.auth.currentUser()?.token || version !== this.versionPedidos) return;
        this.pedidos.set(lista.map(pedidoDesdeApi));
        this.error.set('');
      } catch (error) {
        if (token === this.auth.currentUser()?.token) this.error.set(mensajeApi(error));
      }
      return;
    }
    const list = this.storage.get<Pedido[]>(this.PEDIDOS_KEY, []);
    this.pedidos.set(list);
  }

  getPedidoById(id: number): Pedido | undefined {
    return this.pedidos().find(p => p.id_pedido === id);
  }

  getPedidosByCliente(idCliente: number): Pedido[] {
    return this.pedidos().filter(p => p.id_cliente === idCliente);
  }

  async crearPedido(datos: {
    idCliente: number;
    clienteNombre: string;
    clienteTelefono: string;
    clienteDireccion?: string;
    tipoEntrega: TipoEntrega;
    mesa?: string;
    notas?: string;
    detalles: DetallePedido[];
    origen?: 'voice_ai' | 'web';
    idSesionVoz?: number;
    sesionVoz?: {
      ubicacion: string;
      canal: string;
      duracionSegundos: number;
      confianza: number;
      transcripcionUsuario: string;
      respuestaMei: string;
      platosIdentificados: string[];
      modificadoresJerga: string[];
    };
  }): Promise<Pedido> {
    if (this.api.activa) {
      const token = this.auth.currentUser()?.token;
      const pedido = pedidoDesdeApi(await this.api.request<PedidoApi>('POST', '/pedidos', {
        idCliente: datos.idCliente,
        clienteDireccion: datos.clienteDireccion,
        tipoEntrega: datos.tipoEntrega.toUpperCase(),
        mesa: datos.mesa,
        notas: datos.notas,
        origen: (datos.origen ?? 'web').toUpperCase(),
        idSesionVoz: datos.idSesionVoz,
        sesionVoz: datos.sesionVoz,
        detalles: datos.detalles.map(d => ({
          idProducto: d.id_producto,
          cantidad: d.cantidad,
          notasEspeciales: d.notas_especiales
        }))
      }));
      if (token === this.auth.currentUser()?.token) {
        this.versionPedidos++;
        this.pedidos.update(lista => [pedido, ...lista.filter(p => p.id_pedido !== pedido.id_pedido)]);
      }
      void this.productos.loadProductos();
      return pedido;
    }
    // Correlativo a partir del mayor id existente (evita colisiones del id aleatorio anterior).
    const id = Math.max(1044, ...this.pedidos().map(p => p.id_pedido)) + 1;
    // Los precios de la carta incluyen IGV: se desglosa el impuesto contenido.
    const { subtotal, impuestos, total } = calcularTotales(datos.detalles.reduce((sum, d) => sum + d.subtotal, 0));

    const now = new Date();
    const hora = now.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', hour12: true });
    const fecha = now.toISOString().split('T')[0];

    const nuevoPedido: Pedido = {
      id_pedido: id,
      codigo: `#${id}`,
      id_cliente: datos.idCliente,
      cliente_nombre: datos.clienteNombre,
      cliente_telefono: datos.clienteTelefono,
      cliente_direccion: datos.clienteDireccion,
      id_sesion_voz: datos.idSesionVoz,
      fecha_pedido: fecha,
      hora_pedido: hora,
      tiempo_estimado_entrega: '20-25 min',
      estado: 'pendiente',
      subtotal,
      impuestos,
      total,
      tipo_entrega: datos.tipoEntrega,
      mesa: datos.mesa,
      notas: datos.notas,
      origen: datos.origen || 'web',
      prioridad: datos.origen === 'voice_ai' ? 'alta' : 'normal',
      detalles: datos.detalles
    };

    const updated = [nuevoPedido, ...this.pedidos()];
    this.savePedidos(updated);
    return nuevoPedido;
  }

  async actualizarEstado(id: number, nuevoEstado: EstadoPedido, notasTiempo?: string): Promise<boolean> {
    if (this.api.activa) return this.actualizarEnApi(id, nuevoEstado, { tiempoEstimadoEntrega: notasTiempo });
    const updated = this.pedidos().map(p => {
      if (p.id_pedido === id) {
        return {
          ...p,
          estado: nuevoEstado,
          tiempo_estimado_entrega: notasTiempo || p.tiempo_estimado_entrega
        };
      }
      return p;
    });
    this.savePedidos(updated);
    return true;
  }

  marcarListo(id: number): Promise<boolean> {
    return this.actualizarEstado(id, 'en_preparacion', 'Listo para despacho');
  }

  marcarEntregado(id: number): Promise<boolean> {
    return this.actualizarEstado(id, 'entregado', 'Entregado con éxito');
  }

  async cancelarPedido(id: number, motivo?: string): Promise<boolean> {
    if (this.api.activa) return this.actualizarEnApi(id, 'cancelado', { motivoCancelacion: motivo });
    const updated = this.pedidos().map(p => {
      if (p.id_pedido === id) {
        return {
          ...p,
          estado: 'cancelado' as EstadoPedido,
          notas: p.notas ? `${p.notas} | Cancelado: ${motivo || 'Solicitud cliente'}` : `Cancelado: ${motivo || 'Solicitud cliente'}`
        };
      }
      return p;
    });
    this.savePedidos(updated);
    return true;
  }

  private savePedidos(list: Pedido[]): void {
    this.pedidos.set(list);
    this.storage.set(this.PEDIDOS_KEY, list);
  }

  private async actualizarEnApi(id: number, estado: EstadoPedido, datos: object): Promise<boolean> {
    const token = this.auth.currentUser()?.token;
    const actualizado = pedidoDesdeApi(await this.api.request<PedidoApi>('PATCH', `/pedidos/${id}/estado`, {
      ...datos, estado: estado.toUpperCase()
    }));
    if (token === this.auth.currentUser()?.token) {
      this.versionPedidos++;
      this.pedidos.update(lista => lista.map(p => p.id_pedido === id ? actualizado : p));
    }
    return true;
  }
}
