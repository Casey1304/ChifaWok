import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsOptional, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'carlos.mendoza@email.pe' })
  @IsEmail({}, { message: 'El correo no tiene un formato valido.' })
  email: string;

  @ApiProperty({ example: 'Comensal2025' })
  @IsString()
  @MinLength(4, { message: 'La contrasena debe tener al menos 4 caracteres.' })
  password: string;

  @ApiProperty({ required: false, default: true })
  @IsOptional()
  @IsBoolean()
  recordar?: boolean;
}
