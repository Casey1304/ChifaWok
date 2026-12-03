import { ApiProperty } from '@nestjs/swagger';
import { CanalCliente, NivelCliente } from '@prisma/client';
import { IsEmail, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class CrearClienteDto {
  @ApiProperty({ example: 'Maria' })
  @IsString()
  @MaxLength(80)
  nombre: string;

  @ApiProperty({ example: 'Lopez' })
  @IsString()
  @MaxLength(80)
  apellido: string;

  @ApiProperty({ example: '+51 999 111 222' })
  @IsString()
  @MaxLength(30)
  telefono: string;

  @ApiProperty({ example: 'maria.lopez@email.pe' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'Av. Larco 123' })
  @IsString()
  direccion: string;

  @ApiProperty({ example: 'Miraflores' })
  @IsString()
  @MaxLength(80)
  distrito: string;

  @ApiProperty({ enum: NivelCliente, required: false, default: 'NUEVO' })
  @IsOptional()
  @IsEnum(NivelCliente)
  nivel?: NivelCliente;

  @ApiProperty({ enum: CanalCliente, required: false, default: 'WEB' })
  @IsOptional()
  @IsEnum(CanalCliente)
  canalHabitual?: CanalCliente;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  platoFavorito?: string;
}
