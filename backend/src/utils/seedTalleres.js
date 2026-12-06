import Taller from '../models/Taller.js';
import { normalizarNombreTaller } from './nombreTaller.js';

export const talleresIniciales = [
  {
    nombre: 'Cerámica inicial',
    descripcion: 'Técnicas básicas para crear piezas en arcilla.',
    cupo: 12,
    fechaInicio: new Date('2027-06-01T00:00:00.000Z')
  },
  {
    nombre: 'Dibujo y pintura',
    descripcion: 'Exploración de técnicas de dibujo y color.',
    cupo: 15,
    fechaInicio: new Date('2027-06-08T00:00:00.000Z')
  },
  {
    nombre: 'Fotografía urbana',
    descripcion: 'Prácticas de composición y fotografía en la ciudad.',
    cupo: 10,
    fechaInicio: new Date('2027-06-15T00:00:00.000Z')
  }
];

export async function seedTalleres(model = Taller) {
  return model.bulkWrite(talleresIniciales.map((taller) => ({
    updateOne: {
      filter: { nombre: taller.nombre, fechaInicio: taller.fechaInicio },
      update: {
        $setOnInsert: {
          ...taller,
          nombreNormalizado: normalizarNombreTaller(taller.nombre),
          inscriptos: []
        }
      },
      upsert: true
    }
  })));
}
