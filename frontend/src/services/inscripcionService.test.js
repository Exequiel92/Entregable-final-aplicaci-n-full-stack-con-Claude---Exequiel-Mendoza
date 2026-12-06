import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApiRequestError,
  actualizarInscripcion,
  crearTaller,
  eliminarTalleres,
  eliminarInscripcion,
  inscribirEnTaller,
  listarTalleresParaGestion,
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

describe('crearTaller', () => {
  it('envía los datos del taller como JSON mediante POST', async () => {
    const taller = {
      nombre: 'Dibujo',
      descripcion: 'Técnicas iniciales.',
      cupo: 5,
      fechaInicio: '2027-06-01'
    };
    const respuesta = { success: true, data: { _id: 'taller-1' }, message: 'Taller creado correctamente' };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => respuesta });
    vi.stubGlobal('fetch', fetchMock);

    await expect(crearTaller(taller)).resolves.toEqual(respuesta);
    expect(fetchMock).toHaveBeenCalledWith('/api/talleres', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taller)
    });
  });

  it('describe la ruta ausente en lugar de ocultar una respuesta HTML como JSON inválido', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      headers: { get: () => 'text/html; charset=utf-8' },
      json: async () => { throw new SyntaxError('HTML no debe mostrarse'); }
    });
    vi.stubGlobal('fetch', fetchMock);

    const error = await crearTaller({
      nombre: 'Coro',
      descripcion: 'Turno mañana',
      cupo: 15,
      fechaInicio: '2027-05-05'
    }).catch((requestError) => requestError);

    expect(error).toBeInstanceOf(ApiRequestError);
    expect(error).toMatchObject({
      status: 404,
      contentType: 'text/html; charset=utf-8'
    });
    expect(error.message).toMatch(/backend.*ruta.*404/iu);
    expect(error.message).not.toContain('HTML no debe mostrarse');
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

describe('gestión de talleres', () => {
  it('consulta el catálogo completo para gestionar talleres', async () => {
    const talleres = [{ _id: 'taller-1', nombre: 'Completo', lugaresDisponibles: 0 }];
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: talleres })
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(listarTalleresParaGestion()).resolves.toEqual(talleres);
    expect(fetchMock).toHaveBeenCalledWith('/api/talleres/gestion', undefined);
  });

  it('envía los IDs seleccionados en un DELETE y devuelve el resultado', async () => {
    const data = { deletedCount: 2, deletedIds: ['taller-1', 'taller-2'] };
    const respuesta = { success: true, data, message: 'Talleres eliminados correctamente' };
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => respuesta });
    vi.stubGlobal('fetch', fetchMock);

    await expect(eliminarTalleres(data.deletedIds)).resolves.toEqual(respuesta);
    expect(fetchMock).toHaveBeenCalledWith('/api/talleres', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: data.deletedIds })
    });
  });

  it('propaga errores del endpoint de eliminación sin ocultarlos', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      headers: { get: () => 'application/json' },
      json: async () => ({
        success: false,
        error: { code: 'WORKSHOP_NOT_FOUND', message: 'Uno o más talleres ya no existen' }
      })
    }));

    await expect(eliminarTalleres(['taller-1'])).rejects.toMatchObject({
      status: 404,
      code: 'WORKSHOP_NOT_FOUND',
      message: 'Uno o más talleres ya no existen'
    });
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

  it('envía PUT con los datos editados y utiliza el ID estable de inscripción', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: { lugaresDisponibles: 1 } })
    });
    vi.stubGlobal('fetch', fetchMock);
    const persona = { nombre: 'Ana Pérez', email: 'ana@example.com' };

    await actualizarInscripcion('taller-1', '65a000000000000000000010', persona);
    expect(fetchMock).toHaveBeenCalledWith('/api/talleres/taller-1/inscripciones/65a000000000000000000010', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(persona)
    });
  });

  it('envía DELETE por ID estable y propaga errores de la API', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      headers: { get: () => 'application/json; charset=utf-8' },
      json: async () => ({
        success: false,
        error: { code: 'INSCRIPTION_NOT_FOUND', message: 'La inscripción ya no existe' }
      })
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(eliminarInscripcion('taller-1', '65a000000000000000000010')).rejects.toMatchObject({
      name: 'ApiRequestError',
      message: 'La inscripción ya no existe',
      status: 404,
      code: 'INSCRIPTION_NOT_FOUND',
      contentType: 'application/json; charset=utf-8'
    });
    expect(fetchMock).toHaveBeenCalledWith('/api/talleres/taller-1/inscripciones/65a000000000000000000010', {
      method: 'DELETE'
    });
  });

  it('conserva estado y tipo de contenido cuando la respuesta no es JSON válido', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
      headers: { get: () => 'text/html' },
      json: async () => { throw new SyntaxError('respuesta sensible'); }
    }));

    const error = await obtenerInscriptos('taller-1').catch((requestError) => requestError);

    expect(error).toBeInstanceOf(ApiRequestError);
    expect(error).toMatchObject({
      status: 502,
      code: undefined,
      contentType: 'text/html'
    });
    expect(error.message).not.toContain('respuesta sensible');
  });

  it('rechaza respuestas con estructura inesperada sin exponer el cuerpo', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({ detail: 'dato interno' })
    }));

    const error = await obtenerInscriptos('taller-1').catch((requestError) => requestError);

    expect(error).toBeInstanceOf(ApiRequestError);
    expect(error).toMatchObject({
      status: 200,
      contentType: 'application/json'
    });
    expect(error.message).not.toContain('dato interno');
  });
});
