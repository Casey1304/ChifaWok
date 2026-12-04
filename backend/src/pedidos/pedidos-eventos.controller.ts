import { Controller, MessageEvent, Sse } from '@nestjs/common';
import { interval, map, merge, Observable, startWith } from 'rxjs';
import { PedidosEventosService } from './pedidos-eventos.service';

@Controller('eventos-pedidos')
export class PedidosEventosController {
  constructor(private readonly eventos: PedidosEventosService) {}

  @Sse()
  cambios(): Observable<MessageEvent> {
    return merge(
      this.eventos.cambios$.pipe(map(() => ({ data: 'actualizar' }))),
      interval(25000).pipe(map(() => ({ data: 'latido' }))),
    ).pipe(startWith({ data: 'actualizar' }));
  }
}
