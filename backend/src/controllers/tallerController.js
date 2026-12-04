import { obtenerTalleresDisponibles } from '../services/tallerService.js';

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
