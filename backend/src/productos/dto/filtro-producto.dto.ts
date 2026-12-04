import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString } from 'class-validator';

function parseBooleanQuery(value: unknown): unknown {
  if (value === 'true') return true;
  if (value === 'false') return false;
  return value;
}

export class FiltroProductoDto {
  @ApiProperty({ required: false, description: 'Busqueda por nombre, ignora tildes y mayusculas.' })
  @IsOptional()
  @IsString()
  buscar?: string;

  @ApiProperty({ required: false, description: 'Filtra por id de categoria.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  idCategoria?: number;

  @ApiProperty({ required: false, description: 'Filtra por disponibilidad.' })
  @IsOptional()
  @Transform(({ obj, key }) => parseBooleanQuery(obj[key]))
  @IsBoolean()
  disponible?: boolean;

  @ApiProperty({ required: false, description: 'Solo platos destacados.' })
  @IsOptional()
  @Transform(({ obj, key }) => parseBooleanQuery(obj[key]))
  @IsBoolean()
  destacado?: boolean;
}
