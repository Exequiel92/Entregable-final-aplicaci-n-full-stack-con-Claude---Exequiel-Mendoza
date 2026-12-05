import express from 'express';
import { ApiError } from './utils/ApiError.js';
import tallerRoutes from './routes/tallerRoutes.js';
import { errorHandler } from './middlewares/errorHandler.js';

const app = express();

app.use(express.json());
app.use('/api/talleres', tallerRoutes);
app.use((_req, _res, next) => {
  next(new ApiError(404, 'ROUTE_NOT_FOUND', 'La ruta solicitada no existe'));
});
app.use(errorHandler);

export default app;
