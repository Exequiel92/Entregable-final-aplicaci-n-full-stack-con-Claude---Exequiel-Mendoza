import Taller from '../models/Taller.js';
import { ApiError } from '../utils/ApiError.js';

export async function obtenerTalleresDisponibles() {
  return Taller.aggregate([
    {
      $addFields: {
        lugaresDisponibles: {
          $subtract: ['$cupo', { $size: { $ifNull: ['$inscriptos', []] } }]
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
        lugaresDisponibles: 1
      }
    }
  ]);
}

export async function registrarInscripcion(tallerId, persona) {
  const tallerActualizado = await Taller.findOneAndUpdate(
    {
      _id: tallerId,
      $expr: {
        $lt: [
          { $size: { $ifNull: ['$inscriptos', []] } },
          '$cupo'
        ]
      }
    },
    { $push: { inscriptos: persona } },
    { returnDocument: 'after', runValidators: true }
  );

  if (!tallerActualizado) {
    const existe = await Taller.exists({ _id: tallerId });
    if (!existe) {
      throw new ApiError(404, 'WORKSHOP_NOT_FOUND', 'El taller no existe');
    }
    throw new ApiError(409, 'WORKSHOP_FULL', 'El taller no tiene lugares disponibles');
  }

  return {
    tallerId: tallerActualizado._id.toString(),
    lugaresDisponibles: tallerActualizado.cupo - tallerActualizado.inscriptos.length
  };
}
