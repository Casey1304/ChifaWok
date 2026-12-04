import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { EstadoPedido, OrigenPedido } from '@prisma/client';
import { IsEnum, IsInt, IsOptional } from 'class-validator';

export class FiltroPedidoDto {
  @ApiProperty({ enum: EstadoPedido, required: false })
  @IsOptional()
  @IsEnum(EstadoPedido)
  estado?: EstadoPedido;

  @ApiProperty({ enum: OrigenPedido, required: false })
  @IsOptional()
  @IsEnum(OrigenPedido)
  origen?: OrigenPedido;

  @ApiProperty({ required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  idCliente?: number;
}
