import { afterEach, describe, expect, it, vi } from 'vitest';
import { inscribirEnTaller } from './inscripcionService.js';

afterEach(() => vi.unstubAllGlobals());

describe('inscribirEnTaller', () => {
  it('envía el POST con JSON y devuelve el contenido exitoso', async () => {
    const respuesta = {
      success: true,
      data: { tallerId: '65a000000000000000000001', lugaresDisponibles: 1 },
      message: 'Inscripción realizada correctamente'
    };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => respuesta });
    vi.stubGlobal('fetch', fetchMock);

    await expect(inscribirEnTaller('65a000000000000000000001', {
      nombre: 'Ana María', email: 'ana@example.com'
    })).resolves.toEqual(respuesta);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/talleres/65a000000000000000000001/inscripciones',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: 'Ana María', email: 'ana@example.com' })
      }
    );
  });

  it('rechaza la promesa con el mensaje de error de la API', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        success: false,
        error: { code: 'WORKSHOP_FULL', message: 'El taller no tiene lugares disponibles' }
      })
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(inscribirEnTaller('65a000000000000000000001', {
      nombre: 'Ana', email: 'ana@example.com'
    })).rejects.toThrow('El taller no tiene lugares disponibles');
  });
});
