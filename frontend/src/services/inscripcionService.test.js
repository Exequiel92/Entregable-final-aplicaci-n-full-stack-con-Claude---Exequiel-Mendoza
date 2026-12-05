import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  actualizarInscripcion,
  eliminarInscripcion,
  inscribirEnTaller,
  listarTalleresDisponibles,
  obtenerInscriptos
} from './inscripcionService.js';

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

describe('listarTalleresDisponibles', () => {
  it('consulta el endpoint de talleres y devuelve su lista', async () => {
    const talleres = [{ _id: 'taller-1', nombre: 'Cerámica', lugaresDisponibles: 3 }];
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: talleres })
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(listarTalleresDisponibles()).resolves.toEqual(talleres);
    expect(fetchMock).toHaveBeenCalledWith('/api/talleres');
  });

  it('expone el mensaje de error devuelto por la API', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        success: false,
        error: { message: 'No se pudieron cargar los talleres' }
      })
    }));

    await expect(listarTalleresDisponibles()).rejects.toThrow('No se pudieron cargar los talleres');
  });
});

describe('gestión de inscriptos', () => {
  it('consulta las personas inscriptas en un taller', async () => {
    const data = { tallerId: 'taller-1', lugaresDisponibles: 1, inscriptos: [] };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ success: true, data }) });
    vi.stubGlobal('fetch', fetchMock);

    await expect(obtenerInscriptos('taller-1')).resolves.toEqual(data);
    expect(fetchMock).toHaveBeenCalledWith('/api/talleres/taller-1/inscripciones', undefined);
  });

  it('envía PATCH con los datos editados y codifica el email actual', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { lugaresDisponibles: 1 } })
    });
    vi.stubGlobal('fetch', fetchMock);
    const persona = { nombre: 'Ana Pérez', email: 'ana@example.com' };

    await actualizarInscripcion('taller-1', 'ana+tag@example.com', persona);
    expect(fetchMock).toHaveBeenCalledWith('/api/talleres/taller-1/inscripciones/ana%2Btag%40example.com', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(persona)
    });
  });

  it('envía DELETE y propaga errores de la API', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ success: false, error: { message: 'La inscripción ya no existe' } })
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(eliminarInscripcion('taller-1', 'ana@example.com')).rejects.toThrow('La inscripción ya no existe');
    expect(fetchMock).toHaveBeenCalledWith('/api/talleres/taller-1/inscripciones/ana%40example.com', {
      method: 'DELETE'
    });
  });
});
