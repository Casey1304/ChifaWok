import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class DetallePedidoDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IsInt()
  idProducto: number;

  @ApiProperty({ example: 2 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.25, { message: 'La cantidad minima es 0.25 (un cuarto de porcion).' })
  cantidad: number;

  @ApiProperty({ required: false, example: 'Sin cebollita china' })
  @IsOptional()
  @IsString()
  notasEspeciales?: string;
}
