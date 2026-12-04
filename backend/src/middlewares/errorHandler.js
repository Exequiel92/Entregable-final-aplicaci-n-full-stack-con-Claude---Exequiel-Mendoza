export function errorHandler(error, _req, res, _next) {
  // Do not expose implementation details or database errors to API clients.
  console.error(error);
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Ocurrió un error interno del servidor'
    }
  });
}
