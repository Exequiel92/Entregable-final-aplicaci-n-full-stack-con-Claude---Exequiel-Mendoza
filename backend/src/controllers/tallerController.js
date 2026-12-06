import {
  actualizarInscripcion,
  crearTaller as crearTallerEnServicio,
  eliminarTalleres as eliminarTalleresEnServicio,
  eliminarInscripcion,
  obtenerInscriptos,
  obtenerTalleresParaGestion,
  obtenerTalleresDisponibles,
  registrarInscripcion
} from '../services/tallerService.js';
import { ApiError } from '../utils/ApiError.js';
import { parsearFechaInicio } from '../utils/fechaTaller.js';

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

export async function listarTalleresParaGestion(_req, res, next) {
  try {
    const talleres = await obtenerTalleresParaGestion();
    res.status(200).json({
      success: true,
      data: talleres,
      message: 'Talleres obtenidos correctamente'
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
      errores.push('La fecha de inicio debe ser válida entre hoy y los próximos cinco años.');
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

export async function eliminarTalleres(req, res, next) {
  try {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? req.body
      : {};
    const ids = body.ids;
    if (
      Object.keys(body).some((campo) => campo !== 'ids')
      || !Array.isArray(ids)
      || ids.length === 0
      || ids.some((id) => typeof id !== 'string' || !/^[a-f\d]{24}$/iu.test(id))
      || new Set(ids.map((id) => id.toLowerCase())).size !== ids.length
    ) {
      throw new ApiError(
        400,
        'INVALID_WORKSHOP_IDS',
        'Ingresá una lista no vacía de identificadores válidos y sin duplicados'
      );
    }

    const data = await eliminarTalleresEnServicio(ids);
    res.status(200).json({
      success: true,
      data,
      message: 'Talleres eliminados correctamente'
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
