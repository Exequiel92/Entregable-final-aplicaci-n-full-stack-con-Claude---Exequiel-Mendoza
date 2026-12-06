import mongoose from 'mongoose';
import { NOMBRE_NORMALIZADO_INDEX } from '../utils/nombreTaller.js';

const inscriptoSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true }
  }
);

const tallerSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  nombreNormalizado: { type: String, select: false },
  descripcion: { type: String, required: true, trim: true },
  cupo: {
    type: Number,
    required: true,
    min: 1,
    validate: {
      validator: Number.isInteger,
      message: 'El cupo debe ser un número entero'
    }
  },
  inscriptos: { type: [inscriptoSchema], default: [] },
  fechaInicio: { type: Date, required: true }
});

tallerSchema.index(NOMBRE_NORMALIZADO_INDEX.key, NOMBRE_NORMALIZADO_INDEX.options);

const Taller = mongoose.models.Taller || mongoose.model('Taller', tallerSchema);

export default Taller;
