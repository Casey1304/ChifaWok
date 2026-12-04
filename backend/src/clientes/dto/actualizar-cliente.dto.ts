import { PartialType } from '@nestjs/swagger';
import { CrearClienteDto } from './cliente.dto';

export class ActualizarClienteDto extends PartialType(CrearClienteDto) {}
