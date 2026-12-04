import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class RegistroDto {
  @ApiProperty({ example: 'Maria' })
  @IsString()
  @MinLength(2)
  nombre: string;

  @ApiProperty({ example: 'Lopez' })
  @IsString()
  @MinLength(2)
  apellido: string;

  @ApiProperty({ example: 'maria.lopez@email.pe' })
  @IsEmail({}, { message: 'El correo no tiene un formato valido.' })
  email: string;

  @ApiProperty({ example: '+51 999 111 222' })
  @IsString()
  telefono: string;

  @ApiProperty({ example: 'Av. Larco 123' })
  @IsString()
  direccion: string;

  @ApiProperty({ example: 'Miraflores' })
  @IsString()
  distrito: string;

  @ApiProperty({ example: 'MiClave2025' })
  @IsString()
  @MinLength(4, { message: 'La contrasena debe tener al menos 4 caracteres.' })
  password: string;
}
