export function errorHandler(error, _req, res, _next) {
  const jsonInvalido = error.type === 'entity.parse.failed';
  const status = jsonInvalido ? 400 : Number.isInteger(error.status) ? error.status : 500;
  const knownApiError = status >= 400 && status < 500;
  if (!knownApiError) {
    // Keep internal details in server logs, never in the API response.
    console.error(error);
  }

  res.status(status).json({
    success: false,
    error: {
      code: jsonInvalido ? 'INVALID_JSON' : knownApiError ? error.code : 'INTERNAL_SERVER_ERROR',
      message: jsonInvalido
        ? 'El cuerpo de la solicitud debe ser JSON válido'
        : knownApiError ? error.message : 'Ocurrió un error interno del servidor'
    }
  });
}
