import mongoose from 'mongoose';
import app from './app.js';

const mongoUri = process.env.MONGODB_URI;
const port = process.env.PORT || 3000;

if (!mongoUri) {
  throw new Error('La variable de entorno MONGODB_URI es obligatoria');
}

await mongoose.connect(mongoUri);
app.listen(port, () => {
  console.log(`Servidor iniciado en el puerto ${port}`);
});
