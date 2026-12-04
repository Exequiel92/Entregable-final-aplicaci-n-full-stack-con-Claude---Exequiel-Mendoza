import { Router } from 'express';
import { listarTalleresDisponibles } from '../controllers/tallerController.js';

const router = Router();

router.get('/', listarTalleresDisponibles);

export default router;
