import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { FiltroProductoDto } from './filtro-producto.dto';

describe('FiltroProductoDto', () => {
  it('conserva los valores booleanos de la consulta', () => {
    const filtro = plainToInstance(
      FiltroProductoDto,
      { disponible: 'false', destacado: 'true' },
      { enableImplicitConversion: true },
    );

    expect(validateSync(filtro)).toEqual([]);
    expect(filtro).toMatchObject({ disponible: false, destacado: true });
  });

  it.each([['no'], [''], [['false', 'true']]])('rechaza %j como booleano', (disponible) => {
    const filtro = plainToInstance(
      FiltroProductoDto,
      { disponible },
      { enableImplicitConversion: true },
    );

    expect(validateSync(filtro)).toEqual([expect.objectContaining({ property: 'disponible' })]);
  });
});
