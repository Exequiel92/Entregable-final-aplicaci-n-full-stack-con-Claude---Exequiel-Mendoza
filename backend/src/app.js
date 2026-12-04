import express from 'express';
import tallerRoutes from './routes/tallerRoutes.js';
import { errorHandler } from './middlewares/errorHandler.js';

const app = express();

app.use(express.json());
app.use('/api/talleres', tallerRoutes);
app.use(errorHandler);

export default app;
