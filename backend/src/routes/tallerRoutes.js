import { Router } from 'express';
import {
  darDeBajaInscripcion,
  crearTaller,
  eliminarTalleres,
  editarInscripcion,
  inscribirEnTaller,
  listarInscriptos,
  listarTalleresParaGestion,
  listarTalleresDisponibles
} from '../controllers/tallerController.js';

const router = Router();

router.get('/gestion', listarTalleresParaGestion);
router.get('/', listarTalleresDisponibles);
router.post('/', crearTaller);
router.delete('/', eliminarTalleres);
router.get('/:id/inscripciones', listarInscriptos);
router.post('/:id/inscripciones', inscribirEnTaller);
router.put('/:id/inscripciones/:inscripcionId', editarInscripcion);
router.delete('/:id/inscripciones/:inscripcionId', darDeBajaInscripcion);

export default router;
