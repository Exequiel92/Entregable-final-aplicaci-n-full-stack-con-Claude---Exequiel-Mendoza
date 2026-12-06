const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/u, '');

export class ApiRequestError extends Error {
  constructor(message, { status, code, contentType }) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
    this.contentType = contentType;
  }
}

export async function listarTalleresDisponibles() {
  let response;
  try {
    response = await fetch(`${apiBaseUrl}/api/talleres`);
  } catch {
    throw new Error('No se pudo conectar con el servidor. Intentá nuevamente.');
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('El servidor devolvió una respuesta inválida.');
  }

  if (!response.ok || payload.success !== true || !Array.isArray(payload.data)) {
    throw new Error(payload.error?.message || 'No se pudieron cargar los talleres.');
  }

  return payload.data;
}

async function solicitarJson(url, opciones, mensajeGenerico, validarData = (data) => (
  Boolean(data)
  && typeof data === 'object'
  && !Array.isArray(data)
)) {
  let response;
  try {
    response = await fetch(url, opciones);
  } catch {
    throw new Error('No se pudo conectar con el servidor. Intentá nuevamente.');
  }

  const diagnostico = {
    status: response.status,
    contentType: response.headers?.get?.('content-type') || ''
  };
  const contentTypeEsJson = /\b(?:application|text)\/(?:[\w.-]+\+)?json\b/iu.test(diagnostico.contentType);
  let payload;
  try {
    payload = await response.json();
  } catch {
    const message = contentTypeEsJson
      ? `El servidor indicó JSON, pero devolvió contenido inválido (HTTP ${diagnostico.status}).`
      : diagnostico.status === 404
        ? 'El backend no reconoce la ruta solicitada (HTTP 404). Reinicialo para cargar las rutas actualizadas.'
        : `El servidor devolvió una respuesta no JSON (HTTP ${diagnostico.status}, ${diagnostico.contentType || 'Content-Type no informado'}). Revisá la configuración o los registros del backend.`;
    throw new ApiRequestError(message, diagnostico);
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload) || typeof payload.success !== 'boolean') {
    throw new ApiRequestError('El servidor devolvió una respuesta con formato inesperado.', diagnostico);
  }

  if (!response.ok || payload.success !== true) {
    const error = payload.error && typeof payload.error === 'object' && !Array.isArray(payload.error)
      ? payload.error
      : {};
    throw new ApiRequestError(
      typeof error.message === 'string' ? error.message : mensajeGenerico,
      {
        ...diagnostico,
        code: typeof error.code === 'string' ? error.code : undefined
      }
    );
  }

  if (!validarData(payload.data)) {
    throw new ApiRequestError('El servidor devolvió una respuesta con formato inesperado.', diagnostico);
  }

  return payload;
}

export async function listarTalleresParaGestion() {
  const payload = await solicitarJson(
    `${apiBaseUrl}/api/talleres/gestion`,
    undefined,
    'No se pudieron cargar los talleres para la gestión.',
    Array.isArray
  );
  return payload.data;
}

export async function obtenerInscriptos(tallerId) {
  const payload = await solicitarJson(
    `${apiBaseUrl}/api/talleres/${encodeURIComponent(tallerId)}/inscripciones`,
    undefined,
    'No se pudieron cargar las inscripciones.'
  );
  return payload.data;
}

export async function crearTaller(taller) {
  return solicitarJson(
    `${apiBaseUrl}/api/talleres`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taller)
    },
    'No se pudo crear el taller.'
  );
}

export async function eliminarTalleres(ids) {
  return solicitarJson(
    `${apiBaseUrl}/api/talleres`,
    {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids })
    },
    'No se pudieron eliminar los talleres.'
  );
}

export async function actualizarInscripcion(tallerId, inscripcionId, persona) {
  const payload = await solicitarJson(
    `${apiBaseUrl}/api/talleres/${encodeURIComponent(tallerId)}/inscripciones/${encodeURIComponent(inscripcionId)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(persona)
    },
    'No se pudo actualizar la inscripción.'
  );
  return payload;
}

export async function eliminarInscripcion(tallerId, inscripcionId) {
  const payload = await solicitarJson(
    `${apiBaseUrl}/api/talleres/${encodeURIComponent(tallerId)}/inscripciones/${encodeURIComponent(inscripcionId)}`,
    { method: 'DELETE' },
    'No se pudo cancelar la inscripción.'
  );
  return payload;
}

export async function inscribirEnTaller(tallerId, persona) {
  let response;
  try {
    response = await fetch(
      `${apiBaseUrl}/api/talleres/${encodeURIComponent(tallerId)}/inscripciones`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(persona)
      }
    );
  } catch {
    throw new Error('No se pudo conectar con el servidor. Intentá nuevamente.');
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error('El servidor devolvió una respuesta inválida.');
  }

  if (!response.ok || payload.success !== true) {
    throw new Error(payload.error?.message || 'No se pudo completar la inscripción.');
  }

  return payload;
}
