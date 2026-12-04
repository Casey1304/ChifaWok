import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegistroDto } from './dto/registro.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const usuario = await this.prisma.usuario.findUnique({ where: { email } });

    if (!usuario || !usuario.activo) {
      throw new UnauthorizedException('Credenciales invalidas.');
    }

    const passwordValida = await bcrypt.compare(dto.password, usuario.passwordHash);
    if (!passwordValida) {
      throw new UnauthorizedException('Credenciales invalidas.');
    }

    const cliente =
      usuario.rol === 'CLIENTE'
        ? await this.prisma.cliente.findUnique({ where: { idUsuario: usuario.idUsuario } })
        : null;

    return {
      accessToken: this.firmarToken(usuario.idUsuario, usuario.email, usuario.rol),
      usuario: this.aSalida(usuario, cliente?.idCliente),
    };
  }

  async registro(dto: RegistroDto) {
    const email = dto.email.trim().toLowerCase();
    const existente = await this.prisma.usuario.findUnique({ where: { email } });
    if (existente) {
      throw new ConflictException('El correo electronico ya se encuentra registrado.');
    }

    const saltRounds = this.config.get<number>('app.bcryptSaltRounds', 12);
    const passwordSalt = await bcrypt.genSalt(saltRounds);
    const passwordHash = await bcrypt.hash(dto.password, passwordSalt);

    const { usuario, cliente } = await this.prisma.$transaction(async (tx) => {
      const usuarioCreado = await tx.usuario.create({
        data: {
          nombre: dto.nombre,
          apellido: dto.apellido,
          email,
          telefono: dto.telefono,
          direccion: `${dto.direccion}, ${dto.distrito}`,
          rol: 'CLIENTE',
          passwordHash,
          passwordSalt,
        },
      });

      const clienteCreado = await tx.cliente.create({
        data: {
          idUsuario: usuarioCreado.idUsuario,
          nombre: dto.nombre,
          apellido: dto.apellido,
          telefono: dto.telefono,
          email,
          direccion: dto.direccion,
          distrito: dto.distrito,
          nivel: 'NUEVO',
          canalHabitual: 'WEB',
          ultimoPedido: 'Sin pedidos recientes',
        },
      });

      return { usuario: usuarioCreado, cliente: clienteCreado };
    });

    return {
      accessToken: this.firmarToken(usuario.idUsuario, usuario.email, usuario.rol),
      usuario: this.aSalida(usuario, cliente.idCliente),
    };
  }

  private firmarToken(sub: number, email: string, rol: JwtPayload['rol']): string {
    const payload: JwtPayload = { sub, email, rol };
    return this.jwt.sign(payload);
  }

  private aSalida(
    usuario: {
      idUsuario: number;
      nombre: string;
      apellido: string;
      email: string;
      telefono: string | null;
      direccion: string | null;
      rol: string;
    },
    idCliente?: number,
  ) {
    return {
      id: usuario.idUsuario,
      idCliente,
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      email: usuario.email,
      telefono: usuario.telefono ?? undefined,
      direccion: usuario.direccion ?? undefined,
      rol: usuario.rol,
    };
  }
}
