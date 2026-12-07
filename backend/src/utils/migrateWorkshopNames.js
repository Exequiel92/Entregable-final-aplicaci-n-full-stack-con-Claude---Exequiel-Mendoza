import Taller from '../models/Taller.js';
import { NOMBRE_NORMALIZADO_INDEX, normalizarNombreTaller } from './nombreTaller.js';

export async function migrateWorkshopNames(collection = Taller.collection) {
  const talleres = await collection
    .find({})
    .project({ _id: 1, nombre: 1, nombreNormalizado: 1 })
    .toArray();
  const cantidadesPorNombre = new Map();

  for (const taller of talleres) {
    if (typeof taller.nombre !== 'string' || !taller.nombre.trim()) {
      throw new Error('Se encontró un taller sin un nombre válido');
    }

    const nombreNormalizado = normalizarNombreTaller(taller.nombre);
    cantidadesPorNombre.set(
      nombreNormalizado,
      (cantidadesPorNombre.get(nombreNormalizado) || 0) + 1
    );
  }

  const gruposDuplicados = [...cantidadesPorNombre.values()].filter((cantidad) => cantidad > 1).length;
  if (gruposDuplicados > 0) {
    throw new Error(`La migración se detuvo: hay ${gruposDuplicados} nombre(s) duplicado(s) tras normalizar`);
  }

  const operaciones = talleres.flatMap((taller) => {
    const nombreNormalizado = normalizarNombreTaller(taller.nombre);
    if (taller.nombreNormalizado === nombreNormalizado) return [];
    return [{
      updateOne: {
        filter: { _id: taller._id, nombre: taller.nombre },
        update: { $set: { nombreNormalizado } }
      }
    }];
  });

  if (operaciones.length > 0) {
    const resultado = await collection.bulkWrite(operaciones);
    if (resultado.matchedCount !== operaciones.length) {
      throw new Error('Los talleres cambiaron durante la migración; verificá el estado y volvé a ejecutarla');
    }
  }

  const indexName = await collection.createIndex(
    NOMBRE_NORMALIZADO_INDEX.key,
    NOMBRE_NORMALIZADO_INDEX.options
  );
  return { documentsUpdated: operaciones.length, indexName };
}
