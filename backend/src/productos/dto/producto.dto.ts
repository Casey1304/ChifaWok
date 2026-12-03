import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Min,
  MaxLength,
} from 'class-validator';

export class CrearProductoDto {
  @ApiProperty({ example: 'Arroz Chaufa Especial' })
  @IsString()
  @MaxLength(150)
  nombre: string;

  @ApiProperty({ example: 'Una vibrante mezcla de arroz frito al wok...' })
  @IsString()
  descripcion: string;

  @ApiProperty({ example: 32.0 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  precio: number;

  @ApiProperty({ example: 45 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  stock: number;

  @ApiProperty({ example: 2 })
  @Type(() => Number)
  @IsInt()
  idCategoria: number;

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  disponible?: boolean;

  @ApiProperty({ example: 'https://images.unsplash.com/foto.jpg' })
  @IsUrl({}, { message: 'La imagen debe ser una URL valida.' })
  imagen: string;

  @ApiProperty({ required: false, default: false })
  @IsOptional()
  @IsBoolean()
  destacado?: boolean;

  @ApiProperty({ required: false, example: 'Familiar (2 personas)' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  porciones?: string;

  @ApiProperty({ required: false, type: [String], example: ['chaufa especial', 'arroz chaufa'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  sinonimosVoz?: string[];

  @ApiProperty({ required: false, example: 8 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  tiempoPreparacionMin?: number;
}
