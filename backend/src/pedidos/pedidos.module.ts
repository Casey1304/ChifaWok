import { Module } from '@nestjs/common';
import { PedidosService } from './pedidos.service';
import { PedidosController } from './pedidos.controller';
import { PedidosEventosController } from './pedidos-eventos.controller';
import { PedidosEventosService } from './pedidos-eventos.service';

@Module({
  controllers: [PedidosController, PedidosEventosController],
  providers: [PedidosService, PedidosEventosService],
  exports: [PedidosService],
})
export class PedidosModule {}
