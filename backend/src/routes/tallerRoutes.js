import { Router } from 'express';
import {
  darDeBajaInscripcion,
  editarInscripcion,
  inscribirEnTaller,
  listarInscriptos,
  listarTalleresDisponibles
} from '../controllers/tallerController.js';

const router = Router();

router.get('/', listarTalleresDisponibles);
router.get('/:id/inscripciones', listarInscriptos);
router.post('/:id/inscripciones', inscribirEnTaller);
router.patch('/:id/inscripciones/:email', editarInscripcion);
router.delete('/:id/inscripciones/:email', darDeBajaInscripcion);

export default router;
