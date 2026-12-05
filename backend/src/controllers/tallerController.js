import {
  actualizarInscripcion,
  crearTaller as crearTallerEnServicio,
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

function validarIdInscripcion(id) {
  if (!/^[a-f\d]{24}$/iu.test(id)) {
    throw new ApiError(400, 'INVALID_INSCRIPTION_ID', 'El identificador de la inscripción no es válido');
  }
}

function normalizarCampo(valor) {
  return typeof valor === 'string' ? valor.replace(/\s+/gu, ' ').trim() : '';
}

function parsearFechaInicio(valor) {
  if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/u.test(valor)) {
    return null;
  }

  const fechaCalendario = valor.slice(0, 10);
  const inicioDelDia = new Date(`${fechaCalendario}T00:00:00.000Z`);
  if (
    Number.isNaN(inicioDelDia.getTime())
    || inicioDelDia.toISOString().slice(0, 10) !== fechaCalendario
  ) {
    return null;
  }

  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? null : fecha;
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

export async function crearTaller(req, res, next) {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
    const camposPermitidos = new Set(['nombre', 'descripcion', 'cupo', 'fechaInicio']);
    const contieneCamposNoPermitidos = Object.keys(body).some((campo) => !camposPermitidos.has(campo));
    const nombre = normalizarCampo(body.nombre);
    const descripcion = normalizarCampo(body.descripcion);
    const fechaInicio = parsearFechaInicio(body.fechaInicio);
    const errores = [];

    if (contieneCamposNoPermitidos) {
      errores.push('No se admiten campos adicionales para crear talleres.');
    }
    if (!nombre) {
      errores.push('El nombre del taller es obligatorio.');
    }
    if (!descripcion) {
      errores.push('La descripción del taller es obligatoria.');
    }
    if (typeof body.cupo !== 'number' || !Number.isInteger(body.cupo) || body.cupo < 1) {
      errores.push('El cupo debe ser un número entero positivo.');
    }
    if (!fechaInicio) {
      errores.push('La fecha de inicio debe ser una fecha ISO válida.');
    }
    if (errores.length > 0) {
      throw new ApiError(400, 'VALIDATION_ERROR', errores.join(' '));
    }

    const data = await crearTallerEnServicio({
      nombre,
      descripcion,
      cupo: body.cupo,
      fechaInicio
    });
    res.status(201).json({ success: true, data, message: 'Taller creado correctamente' });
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
    validarIdInscripcion(req.params.inscripcionId);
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

    const data = await actualizarInscripcion(req.params.id, req.params.inscripcionId, persona);
    res.status(200).json({ success: true, data, message: 'Inscripción actualizada correctamente' });
  } catch (error) {
    next(error);
  }
}

export async function darDeBajaInscripcion(req, res, next) {
  try {
    validarIdTaller(req.params.id);
    validarIdInscripcion(req.params.inscripcionId);
    const data = await eliminarInscripcion(req.params.id, req.params.inscripcionId);
    res.status(200).json({ success: true, data, message: 'Inscripción cancelada correctamente' });
  } catch (error) {
    next(error);
  }
}
