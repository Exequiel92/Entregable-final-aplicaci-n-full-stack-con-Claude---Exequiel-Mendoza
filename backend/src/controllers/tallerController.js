import {
  obtenerTalleresDisponibles,
  registrarInscripcion
} from '../services/tallerService.js';
import { ApiError } from '../utils/ApiError.js';

export async function listarTalleresDisponibles(_req, res, next) {
  try {
    const talleres = await obtenerTalleresDisponibles();
    res.status(200).json({
      success: true,
      data: talleres,
      message: 'Talleres disponibles obtenidos correctamente'
    });
  } catch (error) {
    next(error);
  }
}

export async function inscribirEnTaller(req, res, next) {
  try {
    const { id } = req.params;
    if (!/^[a-f\d]{24}$/iu.test(id)) {
      throw new ApiError(400, 'INVALID_WORKSHOP_ID', 'El identificador del taller no es válido');
    }

    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
    const nombre = typeof body.nombre === 'string'
      ? body.nombre.replace(/\s+/gu, ' ').trim()
      : '';
    const email = typeof body.email === 'string'
      ? body.email.trim().toLowerCase()
      : '';

    if (!nombre || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Ingresá un nombre y un correo electrónico válido'
      );
    }

    const data = await registrarInscripcion(id, { nombre, email });
    res.status(201).json({
      success: true,
      data,
      message: 'Inscripción realizada correctamente'
    });
  } catch (error) {
    next(error);
  }
}
