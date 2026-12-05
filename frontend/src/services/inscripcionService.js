const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/u, '');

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

async function solicitarJson(url, opciones, mensajeGenerico) {
  let response;
  try {
    response = await fetch(url, opciones);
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
    throw new Error(payload.error?.message || mensajeGenerico);
  }

  return payload;
}

export async function obtenerInscriptos(tallerId) {
  const payload = await solicitarJson(
    `${apiBaseUrl}/api/talleres/${encodeURIComponent(tallerId)}/inscripciones`,
    undefined,
    'No se pudieron cargar las inscripciones.'
  );
  return payload.data;
}

export async function actualizarInscripcion(tallerId, emailActual, persona) {
  const payload = await solicitarJson(
    `${apiBaseUrl}/api/talleres/${encodeURIComponent(tallerId)}/inscripciones/${encodeURIComponent(emailActual)}`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(persona)
    },
    'No se pudo actualizar la inscripción.'
  );
  return payload;
}

export async function eliminarInscripcion(tallerId, email) {
  const payload = await solicitarJson(
    `${apiBaseUrl}/api/talleres/${encodeURIComponent(tallerId)}/inscripciones/${encodeURIComponent(email)}`,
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
