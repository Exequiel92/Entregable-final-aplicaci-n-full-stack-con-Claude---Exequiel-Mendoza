import Taller from '../models/Taller.js';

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
        _id: 0,
        nombre: 1,
        descripcion: 1,
        fechaInicio: 1,
        lugaresDisponibles: 1
      }
    }
  ]);
}
