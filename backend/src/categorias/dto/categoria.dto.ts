import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength } from 'class-validator';

export class CrearCategoriaDto {
  @ApiProperty({ example: 'Especialidades' })
  @IsString()
  @MaxLength(80)
  nombre: string;

  @ApiProperty({ example: 'especialidades' })
  @IsString()
  @MaxLength(80)
  slug: string;

  @ApiProperty({ example: 'Recetas maestras del Wok con tecnica ancestral cantonesa.' })
  @IsString()
  descripcion: string;

  @ApiProperty({ example: 'star' })
  @IsString()
  @MaxLength(40)
  icono: string;
}
