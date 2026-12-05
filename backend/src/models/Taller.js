import mongoose from 'mongoose';

const inscriptoSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true }
  }
);

const tallerSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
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

const Taller = mongoose.models.Taller || mongoose.model('Taller', tallerSchema);

export default Taller;
