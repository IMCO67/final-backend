import mongoose from 'mongoose';

const etiquetaSchema = new mongoose.Schema({
  id_etiqueta: {
    type: Number,
    required: true,
    unique: true
  },
  pedido: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Pedido',
    required: true
  },
  id_pedido: {
    type: Number,
    required: true
  },
  cliente: {
    type: String,
    required: true,
    trim: true
  },
  producto: {
    type: String,
    required: true,
    trim: true
  },
  caja: {
    type: Number,
    required: true,
    min: [1, 'El número de caja debe ser mayor a 0']
  },
  piezas: {
    type: Number,
    required: true,
    min: [1, 'La cantidad de piezas debe ser mayor a 0']
  },
  operador: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Empleado',
    required: true
  },
  turno: {
    type: String,
    enum: ['Matutino', 'Vespertino', 'Nocturno'],
    required: true
  },
  fecha: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Evita cajas duplicadas dentro del mismo pedido
etiquetaSchema.index({ id_pedido: 1, caja: 1 }, { unique: true });

export default mongoose.model('Etiqueta', etiquetaSchema);