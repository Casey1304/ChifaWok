import { Injectable } from '@nestjs/common';
import { Subject } from 'rxjs';

@Injectable()
export class PedidosEventosService {
  private readonly cambios = new Subject<void>();
  readonly cambios$ = this.cambios.asObservable();

  avisar(): void {
    this.cambios.next();
  }
}
