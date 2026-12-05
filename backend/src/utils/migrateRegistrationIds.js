import mongoose from 'mongoose';
import Taller from '../models/Taller.js';

export async function migrateRegistrationIds(collection = Taller.collection) {
  const documents = await collection
    .find({ inscriptos: { $type: 'array' } })
    .project({ _id: 1, inscriptos: 1 })
    .toArray();
  let documentsUpdated = 0;
  let registrationsUpdated = 0;

  for (const document of documents) {
    let updatedInDocument = 0;
    const inscriptos = document.inscriptos.map((inscripto) => {
      if (!inscripto || typeof inscripto !== 'object') {
        throw new Error('Se encontró una inscripción heredada con formato inválido');
      }
      if (inscripto._id != null) return inscripto;

      updatedInDocument += 1;
      return { ...inscripto, _id: new mongoose.Types.ObjectId() };
    });

    if (updatedInDocument === 0) continue;

    const result = await collection.updateOne(
      { _id: document._id, inscriptos: document.inscriptos },
      { $set: { inscriptos } }
    );
    if (result.matchedCount !== 1) {
      throw new Error('Los datos del taller cambiaron durante la migración; volvé a ejecutarla');
    }

    documentsUpdated += 1;
    registrationsUpdated += updatedInDocument;
  }

  return { documentsUpdated, registrationsUpdated };
}
