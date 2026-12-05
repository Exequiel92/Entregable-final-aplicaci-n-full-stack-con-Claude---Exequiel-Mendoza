import {
  actualizarInscripcion,
  eliminarInscripcion,
  obtenerInscriptos,
  obtenerTalleresDisponibles,
  registrarInscripcion
} from '../services/tallerService.js';
import { ApiError } from '../utils/ApiError.js';

function validarIdTaller(id) {
  if (!/^[a-f\d]{24}$/iu.test(id)) {
    throw new ApiError(400, 'INVALID_WORKSHOP_ID', 'El identificador del taller no es válido');
  }
}

function normalizarCampo(valor) {
  return typeof valor === 'string' ? valor.replace(/\s+/gu, ' ').trim() : '';
}

function obtenerEmail(body) {
  const email = normalizarCampo(body.email).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Ingresá un correo electrónico válido');
  }
  return email;
}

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
    validarIdTaller(id);

    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
    const nombre = normalizarCampo(body.nombre);
    const email = obtenerEmail(body);

    if (!nombre) {
      throw new ApiError(
        400,
        'VALIDATION_ERROR',
        'Ingresá tu nombre completo'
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

export async function listarInscriptos(req, res, next) {
  try {
    validarIdTaller(req.params.id);
    const data = await obtenerInscriptos(req.params.id);
    res.status(200).json({ success: true, data, message: 'Inscriptos obtenidos correctamente' });
  } catch (error) {
    next(error);
  }
}

export async function editarInscripcion(req, res, next) {
  try {
    validarIdTaller(req.params.id);
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
    const persona = {
      nombre: normalizarCampo(body.nombre),
      email: obtenerEmail(body)
    };

    if (!persona.nombre) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Ingresá el nombre completo');
    }

    const data = await actualizarInscripcion(req.params.id, req.params.email, persona);
    res.status(200).json({ success: true, data, message: 'Inscripción actualizada correctamente' });
  } catch (error) {
    next(error);
  }
}

export async function darDeBajaInscripcion(req, res, next) {
  try {
    validarIdTaller(req.params.id);
    const email = normalizarCampo(req.params.email).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email)) {
      throw new ApiError(400, 'VALIDATION_ERROR', 'Ingresá un correo electrónico válido');
    }

    const data = await eliminarInscripcion(req.params.id, email);
    res.status(200).json({ success: true, data, message: 'Inscripción cancelada correctamente' });
  } catch (error) {
    next(error);
  }
}
