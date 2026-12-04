import { ApiProperty, OmitType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { OrigenPedido, TipoEntrega } from '@prisma/client';
import {
  ArrayMinSize,
  IsArray,
  IsObject,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { DetallePedidoDto } from './detalle-pedido.dto';
import { CrearSesionVozDto } from '../../sesiones-voz/dto/crear-sesion-voz.dto';

export class SesionDelPedidoDto extends OmitType(CrearSesionVozDto, [
  'idCliente',
  'estado',
] as const) {}

export class CrearPedidoDto {
  @ApiProperty({ example: 1, description: 'Id del cliente que realiza el pedido.' })
  @Type(() => Number)
  @IsInt()
  idCliente: number;

  @ApiProperty({ enum: TipoEntrega, example: 'DELIVERY' })
  @IsEnum(TipoEntrega)
  tipoEntrega: TipoEntrega;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  mesa?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  clienteDireccion?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  notas?: string;

  @ApiProperty({ enum: OrigenPedido, required: false, default: 'WEB' })
  @IsOptional()
  @IsEnum(OrigenPedido)
  origen?: OrigenPedido;

  @ApiProperty({
    required: false,
    description: 'Id de la sesion de voz de Mei que origino el pedido.',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  idSesionVoz?: number;

  @ApiProperty({ required: false, type: SesionDelPedidoDto })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => SesionDelPedidoDto)
  sesionVoz?: SesionDelPedidoDto;

  @ApiProperty({ type: [DetallePedidoDto] })
  @IsArray()
  @ArrayMinSize(1, { message: 'El pedido debe tener al menos un plato.' })
  @ValidateNested({ each: true })
  @Type(() => DetallePedidoDto)
  detalles: DetallePedidoDto[];
}
