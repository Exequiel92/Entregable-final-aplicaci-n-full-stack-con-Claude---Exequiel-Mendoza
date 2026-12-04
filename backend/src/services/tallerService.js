import Taller from '../models/Taller.js';
import { ApiError } from '../utils/ApiError.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
}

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
  const email = persona.email.trim().toLowerCase();
  const emailRegex = `^\\s*${escapeRegex(email)}\\s*$`;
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
    lugaresDisponibles: tallerActualizado.cupo - tallerActualizado.inscriptos.length
  };
}
