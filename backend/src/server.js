import express from 'express';
import mongoose from 'mongoose';
import { createApp } from './application.js';

const mongoUri = process.env.MONGODB_URI;
const port = process.env.PORT || 3000;
const app = createApp(express);

if (!mongoUri) {
  throw new Error('La variable de entorno MONGODB_URI es obligatoria');
}

await mongoose.connect(mongoUri, {
  maxPoolSize: 5,
  autoIndex: process.env.NODE_ENV !== 'production'
});
app.listen(port, () => {
  console.log(`Servidor iniciado en el puerto ${port}`);
});
