const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/u, '');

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
