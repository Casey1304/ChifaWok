import { ApiProperty } from '@nestjs/swagger';
import { EstadoPedido } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class ActualizarEstadoPedidoDto {
  @ApiProperty({ enum: EstadoPedido, example: 'EN_PREPARACION' })
  @IsEnum(EstadoPedido)
  estado: EstadoPedido;

  @ApiProperty({ required: false, example: 'Listo para despacho' })
  @IsOptional()
  @IsString()
  tiempoEstimadoEntrega?: string;

  @ApiProperty({ required: false, description: 'Motivo cuando el estado es CANCELADO.' })
  @IsOptional()
  @IsString()
  motivoCancelacion?: string;
}
