import cors from 'cors';
import { ApiError } from './utils/ApiError.js';
import tallerRoutes from './routes/tallerRoutes.js';
import { errorHandler } from './middlewares/errorHandler.js';

export function createApp(express) {
  const app = express();
  const frontendOrigin = process.env.FRONTEND_ORIGIN?.trim();

  app.use(cors({
    origin: (origin, callback) => {
      callback(null, Boolean(origin && frontendOrigin && origin === frontendOrigin));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type']
  }));
  app.use(express.json());
  app.use('/api/talleres', tallerRoutes);
  app.use((_req, _res, next) => {
    next(new ApiError(404, 'ROUTE_NOT_FOUND', 'La ruta solicitada no existe'));
  });
  app.use(errorHandler);

  return app;
}
