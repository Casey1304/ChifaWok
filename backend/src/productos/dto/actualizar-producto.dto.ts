import { PartialType } from '@nestjs/swagger';
import { CrearProductoDto } from './producto.dto';

export class ActualizarProductoDto extends PartialType(CrearProductoDto) {}
