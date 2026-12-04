import { Router } from 'express';
import {
  inscribirEnTaller,
  listarTalleresDisponibles
} from '../controllers/tallerController.js';

const router = Router();

router.get('/', listarTalleresDisponibles);
router.post('/:id/inscripciones', inscribirEnTaller);

export default router;
