import { RolUsuario } from '@prisma/client';

export interface JwtPayload {
  sub: number;
  email: string;
  rol: RolUsuario;
}

export interface UsuarioAutenticado {
  idUsuario: number;
  idCliente: number | null;
  email: string;
  rol: RolUsuario;
}
