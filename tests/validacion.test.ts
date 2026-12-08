// Pruebas de las reglas del formulario.
import { describe, expect, it } from 'vitest';
import { validar } from '../src/lib/validacion';
import { juan, cotizacion } from './ayudas';

const error = (campo: string, valor: unknown) => {
  const r = validar({ ...juan, [campo]: valor });
  return r.ok ? undefined : (r.errores as Record<string, string>)[campo];
};

describe('validación', () => {
  it('acepta una cotización correcta y limpia el formato', () => {
    const d = cotizacion({
      nombres: '  Juan   Carlos ',
      numeroDocumento: '1.010.101.010',
      celular: '300 123 4567',
      valorInmueble: '$ 200.000.000',
    });
    expect(d).toMatchObject({
      nombres: 'Juan Carlos',
      numeroDocumento: '1010101010',
      celular: '3001234567',
      valorInmueble: 200_000_000,
    });
    expect(cotizacion({ celular: '+57 300 123 4567' }).celular).toBe('3001234567');
  });

  it.each([
    ['nombres', ''],
    ['nombres', 'Ana2'],
    ['nombres', '<script>alert(1)</script>'],
    ['apellidos', "'; DROP TABLE"],
    ['nombres', { $ne: 1 }],
    ['tipoDocumento', 'TI'],
    ['numeroDocumento', '12345'],
    ['numeroDocumento', '1234567890123'],
    ['correo', 'juan@'],
    ['correo', '=cmd@correo.com'],
    ['correo', '%%x%%@correo.com'],
    ['correo', 'juan@correo..com'],
    ['celular', '2001234567'],
    ['celular', '300123456'],
    ['ciudad', 'Springfield'],
    ['valorInmueble', 49_999_999],
    ['valorInmueble', 3_000_000_001],
    ['valorInmueble', '1e9'],
    ['valorInmueble', -200_000_000],
    ['autorizacion', false],
    ['autorizacion', 'true'],
    ['marca', 'otra'],
  ])('rechaza %s = %j', (campo, valor) => expect(error(campo, valor)).toBeTruthy());

  it.each([50_000_000, 3_000_000_000])('acepta el límite %d', (v) =>
    expect(error('valorInmueble', v)).toBeUndefined(),
  );

  it('rechaza una autorización dada sobre otra versión del texto', () => {
    const r = validar({ ...juan, versionPolitica: '0.9' });
    expect(r.ok).toBe(false);
  });

  it('limpia las UTM sin perder el lead', () => {
    expect(cotizacion({ utmSource: '=%%[<b>face-book</b>]%%', utmMedium: 7 })).toMatchObject({
      utmSource: 'bface-bookb',
      utmMedium: '',
    });
  });

  it.each([null, [], 'texto', 5])('no se rompe con %j', (v) => expect(validar(v).ok).toBe(false));
});
