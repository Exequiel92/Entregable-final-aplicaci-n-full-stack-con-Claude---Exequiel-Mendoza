import mongoose from 'mongoose';
import { seedTalleres } from '../src/utils/seedTalleres.js';

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  throw new Error('La variable de entorno MONGODB_URI es obligatoria');
}

try {
  await mongoose.connect(mongoUri);
  const resultado = await seedTalleres();
  console.log(`Seed completado: ${resultado.upsertedCount} talleres nuevos.`);
} finally {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
