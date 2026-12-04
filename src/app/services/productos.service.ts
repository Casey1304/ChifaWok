import { Injectable, signal, computed } from '@angular/core';
import { StorageService } from './storage.service';
import { Producto } from '../models/producto.model';
import { Categoria, CATEGORIAS_CHIFA } from '../models/categoria.model';
import { CategoriaApi, ProductoApi, categoriaDesdeApi, productoDesdeApi } from '../models/api.model';
import { ApiService, mensajeApi } from './api.service';

@Injectable({
  providedIn: 'root'
})
export class ProductosService {
  private readonly PRODUCTOS_KEY = 'productos';
  
  readonly productos = signal<Producto[]>([]);
  readonly categorias = signal<Categoria[]>(CATEGORIAS_CHIFA);
  readonly cargando = signal(false);
  readonly error = signal('');

  readonly productosActivos = computed(() => this.productos().filter(p => p.disponible));
  readonly productosDestacados = computed(() => this.productos().filter(p => p.destacado && p.disponible));
  
  readonly totalPlatos = computed(() => this.productos().length);
  readonly totalActivos = computed(() => this.productos().filter(p => p.disponible).length);
  readonly totalPausados = computed(() => this.productos().filter(p => !p.disponible).length);

  constructor(private storage: StorageService, private api: ApiService) {
    void this.loadProductos();
  }

  async loadProductos(): Promise<void> {
    if (this.api.activa) {
      if (this.cargando()) return;
      this.cargando.set(true);
      this.error.set('');
      try {
        const [productos, categorias] = await Promise.all([
          this.api.request<ProductoApi[]>('GET', '/productos'),
          this.api.request<CategoriaApi[]>('GET', '/categorias')
        ]);
        this.productos.set(productos.map(productoDesdeApi));
        this.categorias.set(categorias.map(categoriaDesdeApi));
      } catch (error) {
        this.error.set(mensajeApi(error));
      } finally {
        this.cargando.set(false);
      }
      return;
    }
    const list = this.storage.get<Producto[]>(this.PRODUCTOS_KEY, []);
    this.productos.set(list);
  }

  getProductoById(id: number): Producto | undefined {
    return this.productos().find(p => p.id_producto === id);
  }

  async crearProducto(prod: Omit<Producto, 'id_producto'>): Promise<Producto> {
    if (this.api.activa) return this.guardarEnApi('POST', '/productos', prod);
    const nuevo: Producto = {
      ...prod,
      id_producto: Date.now(),
      ventas_mes: 0
    };
    const updated = [nuevo, ...this.productos()];
    this.saveProductos(updated);
    return nuevo;
  }

  async actualizarProducto(id: number, cambios: Partial<Producto>): Promise<boolean> {
    if (this.api.activa) {
      await this.guardarEnApi('PATCH', `/productos/${id}`, cambios);
      return true;
    }
    const updated = this.productos().map(p => {
      if (p.id_producto === id) {
        return { ...p, ...cambios };
      }
      return p;
    });
    this.saveProductos(updated);
    return true;
  }

  async toggleDisponibilidad(id: number): Promise<boolean> {
    const prod = this.getProductoById(id);
    if (!prod) return false;
    return this.actualizarProducto(id, { disponible: !prod.disponible });
  }

  async eliminarProducto(id: number): Promise<boolean> {
    if (this.api.activa) {
      await this.api.request('DELETE', `/productos/${id}`);
      this.productos.update(lista => lista.filter(p => p.id_producto !== id));
      return true;
    }
    const updated = this.productos().filter(p => p.id_producto !== id);
    this.saveProductos(updated);
    return true;
  }

  private saveProductos(list: Producto[]): void {
    this.productos.set(list);
    this.storage.set(this.PRODUCTOS_KEY, list);
  }

  private async guardarEnApi(method: 'POST' | 'PATCH', path: string, p: Partial<Producto>): Promise<Producto> {
    const guardado = productoDesdeApi(await this.api.request<ProductoApi>(method, path, {
      nombre: p.nombre,
      descripcion: p.descripcion,
      precio: p.precio,
      stock: p.stock,
      idCategoria: p.id_categoria,
      disponible: p.disponible,
      destacado: p.destacado,
      imagen: p.imagen,
      porciones: p.porciones,
      sinonimosVoz: p.sinonimos_voz,
      tiempoPreparacionMin: p.tiempo_preparacion_min
    }));
    this.productos.update(lista => method === 'POST'
      ? [guardado, ...lista]
      : lista.map(actual => actual.id_producto === guardado.id_producto ? guardado : actual));
    return guardado;
  }
}
