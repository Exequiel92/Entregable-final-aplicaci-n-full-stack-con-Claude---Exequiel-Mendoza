export function errorHandler(error, _req, res, _next) {
  const status = Number.isInteger(error.status) ? error.status : 500;
  const knownApiError = status >= 400 && status < 500;
  if (!knownApiError) {
    // Keep internal details in server logs, never in the API response.
    console.error(error);
  }

  res.status(status).json({
    success: false,
    error: {
      code: knownApiError ? error.code : 'INTERNAL_SERVER_ERROR',
      message: knownApiError ? error.message : 'Ocurrió un error interno del servidor'
    }
  });
}
