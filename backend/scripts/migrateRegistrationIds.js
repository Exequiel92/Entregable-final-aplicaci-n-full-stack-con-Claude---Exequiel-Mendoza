import mongoose from 'mongoose';
import { isLocalMongoUri } from '../src/utils/localMongoUri.js';
import { migrateRegistrationIds } from '../src/utils/migrateRegistrationIds.js';

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  console.error('La variable de entorno MONGODB_URI es obligatoria.');
  process.exitCode = 1;
} else if (!isLocalMongoUri(mongoUri)) {
  console.error('La migración solo puede ejecutarse contra MongoDB local (localhost, 127.0.0.1 o ::1).');
  process.exitCode = 1;
} else {
  try {
    await mongoose.connect(mongoUri);
    const resultado = await migrateRegistrationIds();
    console.log(`Migración completada: ${resultado.registrationsUpdated} inscripciones actualizadas en ${resultado.documentsUpdated} talleres.`);
  } catch {
    console.error('La migración local falló. Verificá la disponibilidad de MongoDB y los datos.');
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
