import mongoose from 'mongoose';

const inscriptoSchema = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true }
  },
  { _id: false }
);

const tallerSchema = new mongoose.Schema({
  nombre: { type: String, required: true, trim: true },
  descripcion: { type: String, required: true, trim: true },
  cupo: { type: Number, required: true, min: 0 },
  inscriptos: { type: [inscriptoSchema], default: [] },
  fechaInicio: { type: Date, required: true }
});

const Taller = mongoose.models.Taller || mongoose.model('Taller', tallerSchema);

export default Taller;
