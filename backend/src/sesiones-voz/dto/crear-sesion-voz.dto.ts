import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { EstadoSesionVoz } from '@prisma/client';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CrearSesionVozDto {
  @ApiProperty({ required: false, description: 'Id del cliente autenticado que hablo con Mei.' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  idCliente?: number;

  @ApiProperty({ example: 'Miraflores - Web Desktop' })
  @IsString()
  ubicacion: string;

  @ApiProperty({ example: 'Voice AI Web' })
  @IsString()
  @MaxLength(60)
  canal: string;

  @ApiProperty({ example: 36 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  duracionSegundos: number;

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  exitosa?: boolean;

  @ApiProperty({ example: 97.5, description: 'Confianza del reconocimiento de voz (0-100).' })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  confianza: number;

  @ApiProperty({ example: 'Quiero un arroz chaufa especial y dos Inka Kola.' })
  @IsString()
  @MaxLength(2000)
  transcripcionUsuario: string;

  @ApiProperty({ example: 'Entendido, agregue 1 Arroz Chaufa Especial y 2 Inka Kola.' })
  @IsString()
  @MaxLength(2000)
  respuestaMei: string;

  @ApiProperty({ type: [String], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  platosIdentificados?: string[];

  @ApiProperty({ type: [String], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  modificadoresJerga?: string[];

  @ApiProperty({ enum: EstadoSesionVoz, required: false, default: 'EN_CURSO' })
  @IsOptional()
  @IsEnum(EstadoSesionVoz)
  estado?: EstadoSesionVoz;
}
