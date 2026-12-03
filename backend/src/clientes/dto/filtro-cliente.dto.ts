import { ApiProperty } from '@nestjs/swagger';
import { NivelCliente } from '@prisma/client';
import { IsEnum, IsOptional, IsString } from 'class-validator';

export class FiltroClienteDto {
  @ApiProperty({ required: false, description: 'Busca por nombre, correo, telefono o distrito.' })
  @IsOptional()
  @IsString()
  buscar?: string;

  @ApiProperty({ enum: NivelCliente, required: false })
  @IsOptional()
  @IsEnum(NivelCliente)
  nivel?: NivelCliente;
}
