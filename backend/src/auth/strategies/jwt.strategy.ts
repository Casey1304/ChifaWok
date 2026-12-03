import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtPayload, UsuarioAutenticado } from '../interfaces/jwt-payload.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>('app.jwtSecret') as string,
    });
  }

  async validate(payload: JwtPayload): Promise<UsuarioAutenticado> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { idUsuario: payload.sub },
      include: { cliente: { select: { idCliente: true } } },
    });
    if (!usuario || !usuario.activo) {
      throw new UnauthorizedException('La sesion ya no es valida.');
    }
    return {
      idUsuario: usuario.idUsuario,
      idCliente: usuario.cliente?.idCliente ?? null,
      email: usuario.email,
      rol: usuario.rol,
    };
  }
}
