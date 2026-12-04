import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { CrearSesionVozDto } from './dto/crear-sesion-voz.dto';

export function datosSesionVoz(
  dto: CrearSesionVozDto,
  clienteNombre: string,
): Prisma.SesionVozUncheckedCreateInput {
  const ahora = new Date();
  return {
    ...dto,
    codigoLlamada: `#CW-${randomUUID().replace(/-/g, '').slice(0, 20)}`,
    clienteNombre,
    fecha: ahora,
    hora: ahora.toLocaleTimeString('es-PE', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'America/Lima',
    }),
    platosIdentificados: dto.platosIdentificados ?? [],
    modificadoresJerga: dto.modificadoresJerga ?? [],
    estado: dto.estado ?? 'EN_CURSO',
  };
}
