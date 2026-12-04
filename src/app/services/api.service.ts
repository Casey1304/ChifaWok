import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { API_BASE } from '../api-mode';

export function mensajeApi(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    const mensaje: unknown = error.error?.message;
    if (typeof mensaje === 'string') return mensaje;
    if (Array.isArray(mensaje)) return mensaje.filter(m => typeof m === 'string').join(' ');
  }
  return 'No se pudo conectar con Chifa Wok. Inténtalo de nuevo.';
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  readonly activa = API_BASE !== null;

  request<T>(method: 'GET' | 'POST' | 'PATCH' | 'DELETE', path: string, body?: object): Promise<T> {
    if (!API_BASE) return Promise.reject(new Error('API desactivada'));
    return firstValueFrom(this.http.request<T>(method, API_BASE + path, { body }).pipe(timeout(12000)));
  }
}
