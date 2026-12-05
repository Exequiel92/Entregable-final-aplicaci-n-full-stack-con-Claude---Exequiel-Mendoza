import { Router } from 'express';
import {
  darDeBajaInscripcion,
  crearTaller,
  editarInscripcion,
  inscribirEnTaller,
  listarInscriptos,
  listarTalleresDisponibles
} from '../controllers/tallerController.js';

const router = Router();

router.get('/', listarTalleresDisponibles);
router.post('/', crearTaller);
router.get('/:id/inscripciones', listarInscriptos);
router.post('/:id/inscripciones', inscribirEnTaller);
router.put('/:id/inscripciones/:inscripcionId', editarInscripcion);
router.delete('/:id/inscripciones/:inscripcionId', darDeBajaInscripcion);

export default router;
