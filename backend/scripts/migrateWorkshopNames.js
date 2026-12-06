import mongoose from 'mongoose';
import { migrateWorkshopNames } from '../src/utils/migrateWorkshopNames.js';

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  throw new Error('La variable de entorno MONGODB_URI es obligatoria');
}

try {
  await mongoose.connect(mongoUri, { autoIndex: false });
  const resultado = await migrateWorkshopNames();
  console.log(`Migración completada: ${resultado.documentsUpdated} talleres normalizados.`);
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
