import mongoose from 'mongoose';

const auditoriaEtiquetaSchema = new mongoose.Schema({
  etiqueta: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Etiqueta',
    default: null // Queda en null si la etiqueta se elimina, conservando la bitácora
  },
  id_etiqueta: {
    type: Number,
    required: true
  },
  accion: {
    type: String,
    enum: ['creacion', 'reimpresion', 'edicion', 'eliminacion'],
    required: true
  },
  empleado: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Empleado',
    required: true
  },
  detalles: {
    type: String,
    default: ''
  },
  fecha: {
    type: Date,
    default: Date.now
  }
});

export default mongoose.model('AuditoriaEtiqueta', auditoriaEtiquetaSchema);