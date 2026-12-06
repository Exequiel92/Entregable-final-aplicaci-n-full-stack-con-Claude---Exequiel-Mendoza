import mongoose from 'mongoose';
import Taller from '../models/Taller.js';
import { ApiError } from '../utils/ApiError.js';
import { normalizarNombreTaller } from '../utils/nombreTaller.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
}

function emailNormalizadoRegex(email) {
  return `^\\s*${escapeRegex(email.trim().toLowerCase())}\\s*$`;
}

function normalizarPersonaInscripta(inscripto) {
  return {
    _id: inscripto._id?.toString() ?? null,
    nombre: typeof inscripto.nombre === 'string' ? inscripto.nombre.trim() : '',
    email: typeof inscripto.email === 'string' ? inscripto.email.trim().toLowerCase() : ''
  };
}

function emailDeInscripto(variable) {
  return {
    $toLower: {
      $trim: { input: { $ifNull: [`$$${variable}.email`, ''] } }
    }
  };
}

export async function obtenerTalleresDisponibles() {
  return Taller.aggregate([
    {
      $addFields: {
        cantidadInscriptos: {
          $size: { $ifNull: ['$inscriptos', []] }
        },
        lugaresDisponibles: {
          $max: [
            0,
            { $subtract: ['$cupo', { $size: { $ifNull: ['$inscriptos', []] } }] }
          ]
        }
      }
    },
    { $match: { lugaresDisponibles: { $gt: 0 } } },
    {
      $project: {
        _id: 1,
        nombre: 1,
        descripcion: 1,
        fechaInicio: 1,
        cantidadInscriptos: 1,
        lugaresDisponibles: 1
      }
    }
  ]);
}

export async function obtenerTalleresParaGestion() {
  return Taller.aggregate([
    {
      $addFields: {
        cantidadInscriptos: {
          $size: { $ifNull: ['$inscriptos', []] }
        },
        lugaresDisponibles: {
          $max: [
            0,
            { $subtract: ['$cupo', { $size: { $ifNull: ['$inscriptos', []] } }] }
          ]
        }
      }
    },
    {
      $project: {
        _id: 1,
        nombre: 1,
        descripcion: 1,
        cupo: 1,
        fechaInicio: 1,
        cantidadInscriptos: 1,
        lugaresDisponibles: 1
      }
    },
    { $sort: { nombre: 1, _id: 1 } }
  ]);
}

export async function crearTaller(datos) {
  const nombre = datos.nombre.replace(/\s+/gu, ' ').trim();
  const nombreNormalizado = normalizarNombreTaller(nombre);
  const nombreRegex = nombreNormalizado
    .split(' ')
    .map(escapeRegex)
    .join('\\s+');
  const tallerExistente = await Taller.exists({
    $or: [
      { nombreNormalizado },
      { nombre: { $regex: `^\\s*${nombreRegex}\\s*$`, $options: 'i' } }
    ]
  });
  if (tallerExistente) {
    throw new ApiError(
      409,
      'DUPLICATE_WORKSHOP_NAME',
      'Ya existe un taller con ese nombre'
    );
  }

  let taller;
  try {
    taller = await Taller.create({
      nombre,
      nombreNormalizado,
      descripcion: datos.descripcion,
      cupo: datos.cupo,
      fechaInicio: datos.fechaInicio,
      inscriptos: []
    });
  } catch (error) {
    if (error?.code === 11000 && error.keyPattern?.nombreNormalizado) {
      throw new ApiError(
        409,
        'DUPLICATE_WORKSHOP_NAME',
        'Ya existe un taller con ese nombre'
      );
    }
    throw error;
  }

  return {
    _id: taller._id.toString(),
    nombre: taller.nombre,
    descripcion: taller.descripcion,
    cupo: taller.cupo,
    fechaInicio: taller.fechaInicio,
    cantidadInscriptos: 0,
    lugaresDisponibles: taller.cupo
  };
}

export async function eliminarTalleres(tallerIds) {
  const session = await mongoose.startSession();
  let resultado;
  try {
    await session.withTransaction(async () => {
      const talleresExistentes = await Taller.find({ _id: { $in: tallerIds } })
        .select('_id')
        .session(session)
        .lean();
      if (talleresExistentes.length !== tallerIds.length) {
        throw new ApiError(404, 'WORKSHOP_NOT_FOUND', 'Uno o más talleres ya no existen');
      }

      const eliminacion = await Taller.deleteMany({ _id: { $in: tallerIds } }).session(session);
      if (eliminacion.deletedCount !== tallerIds.length) {
        throw new ApiError(404, 'WORKSHOP_NOT_FOUND', 'Uno o más talleres ya no existen');
      }

      resultado = {
        deletedCount: eliminacion.deletedCount,
        deletedIds: tallerIds.map((id) => id.toString())
      };
    });
  } finally {
    await session.endSession();
  }

  return resultado;
}

export async function registrarInscripcion(tallerId, persona) {
  const email = persona.email.trim().toLowerCase();
  const emailRegex = emailNormalizadoRegex(email);
  const tallerActualizado = await Taller.findOneAndUpdate(
    {
      _id: tallerId,
      inscriptos: {
        $not: {
          $elemMatch: {
            email: { $regex: emailRegex, $options: 'i' }
          }
        }
      },
      $expr: {
        $lt: [
          { $size: { $ifNull: ['$inscriptos', []] } },
          '$cupo'
        ]
      }
    },
    { $push: { inscriptos: { ...persona, email } } },
    { returnDocument: 'after', runValidators: true }
  );

  if (!tallerActualizado) {
    const taller = await Taller.findById(tallerId).select('inscriptos').lean();
    if (!taller) {
      throw new ApiError(404, 'WORKSHOP_NOT_FOUND', 'El taller no existe');
    }

    const yaInscripto = taller.inscriptos.some(
      (inscripto) => typeof inscripto.email === 'string'
        && inscripto.email.trim().toLowerCase() === email
    );
    if (yaInscripto) {
      throw new ApiError(
        409,
        'DUPLICATE_INSCRIPTION',
        'Este correo electrónico ya está inscripto en el taller'
      );
    }

    throw new ApiError(409, 'WORKSHOP_FULL', 'El taller no tiene lugares disponibles');
  }

  return {
    tallerId: tallerActualizado._id.toString(),
    lugaresDisponibles: Math.max(0, tallerActualizado.cupo - tallerActualizado.inscriptos.length)
  };
}

export async function obtenerInscriptos(tallerId) {
  const taller = await Taller.findById(tallerId).select('inscriptos cupo').lean();
  if (!taller) {
    throw new ApiError(404, 'WORKSHOP_NOT_FOUND', 'El taller no existe');
  }

  return {
    tallerId: taller._id.toString(),
    lugaresDisponibles: Math.max(0, taller.cupo - (taller.inscriptos || []).length),
    inscriptos: (taller.inscriptos || []).map(normalizarPersonaInscripta)
  };
}

export async function actualizarInscripcion(tallerId, inscripcionId, persona) {
  const objectId = new mongoose.Types.ObjectId(inscripcionId);
  const emailNuevo = persona.email.trim().toLowerCase();
  const hayDuplicadoExpr = {
    $eq: [
      {
        $size: {
          $filter: {
            input: { $ifNull: ['$inscriptos', []] },
            as: 'persona',
            cond: {
              $and: [
                { $eq: [emailDeInscripto('persona'), emailNuevo] },
                { $ne: ['$$persona._id', objectId] }
              ]
            }
          }
        }
      },
      0
    ]
  };

  const tallerActualizado = await Taller.findOneAndUpdate(
    {
      _id: tallerId,
      inscriptos: { $elemMatch: { _id: objectId } },
      $expr: hayDuplicadoExpr
    },
    {
      $set: {
        'inscriptos.$.nombre': persona.nombre.trim(),
        'inscriptos.$.email': emailNuevo
      }
    },
    { returnDocument: 'after', runValidators: true }
  );

  if (!tallerActualizado) {
    const taller = await Taller.findById(tallerId).select('inscriptos').lean();
    if (!taller) {
      throw new ApiError(404, 'WORKSHOP_NOT_FOUND', 'El taller no existe');
    }

    const inscripcionExiste = taller.inscriptos.some(
      ({ _id }) => _id?.toString() === objectId.toString()
    );
    if (!inscripcionExiste) {
      throw new ApiError(404, 'INSCRIPTION_NOT_FOUND', 'La persona no está inscripta en este taller');
    }

    throw new ApiError(409, 'DUPLICATE_INSCRIPTION', 'Este correo electrónico ya está inscripto en el taller');
  }

  return {
    tallerId: tallerActualizado._id.toString(),
    lugaresDisponibles: Math.max(0, tallerActualizado.cupo - tallerActualizado.inscriptos.length)
  };
}

export async function eliminarInscripcion(tallerId, inscripcionId) {
  const objectId = new mongoose.Types.ObjectId(inscripcionId);
  const tallerActualizado = await Taller.findOneAndUpdate(
    {
      _id: tallerId,
      inscriptos: { $elemMatch: { _id: objectId } }
    },
    [{
      $set: {
        inscriptos: {
          $let: {
            vars: {
              resultado: {
                $reduce: {
                  input: { $ifNull: ['$inscriptos', []] },
                  initialValue: { personas: [], eliminado: false },
                  in: {
                    $cond: [
                      {
                        $and: [
                          { $eq: ['$$value.eliminado', false] },
                          { $eq: ['$$this._id', objectId] }
                        ]
                      },
                      { personas: '$$value.personas', eliminado: true },
                      {
                        personas: { $concatArrays: ['$$value.personas', ['$$this']] },
                        eliminado: '$$value.eliminado'
                      }
                    ]
                  }
                }
              }
            },
            in: '$$resultado.personas'
          }
        }
      }
    }],
    { returnDocument: 'after' }
  );

  if (!tallerActualizado) {
    const taller = await Taller.findById(tallerId).select('_id').lean();
    if (!taller) {
      throw new ApiError(404, 'WORKSHOP_NOT_FOUND', 'El taller no existe');
    }
    throw new ApiError(404, 'INSCRIPTION_NOT_FOUND', 'La persona no está inscripta en este taller');
  }

  return {
    tallerId: tallerActualizado._id.toString(),
    lugaresDisponibles: Math.max(0, tallerActualizado.cupo - tallerActualizado.inscriptos.length)
  };
}
