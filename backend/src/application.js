import cors from 'cors';
import { ApiError } from './utils/ApiError.js';
import tallerRoutes from './routes/tallerRoutes.js';
import { errorHandler } from './middlewares/errorHandler.js';

export function createApp(express) {
  const app = express();
  const allowedFrontendOrigins = new Set(
    (process.env.FRONTEND_ORIGIN || '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
  );

  if (allowedFrontendOrigins.has('*')) {
    throw new Error('FRONTEND_ORIGIN debe contener orígenes explícitos, no comodines');
  }

  app.use(cors({
    origin: (origin, callback) => {
      callback(null, Boolean(origin && allowedFrontendOrigins.has(origin)));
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
