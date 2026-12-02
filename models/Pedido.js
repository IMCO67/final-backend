import mongoose from 'mongoose';

const pedidoSchema = new mongoose.Schema({
  id_pedido: {
    type: Number,
    required: true,
    unique: true
  },
  id_cliente: {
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
  cantidad: {
    type: Number,
    required: true,
    min: [1, 'La cantidad debe ser mayor a 0']
  },
  piezas_por_caja: {
    type: Number,
    default: 50,
    min: [1, 'Debe haber al menos una pieza por caja']
  },
  numero_cajas: {
    type: Number,
    required: true // Calculado al importar: Math.ceil(cantidad / 50)
  },
  cajas_generadas: {
    type: Number,
    default: 0
  },
  estatus: {
    type: String,
    enum: ['no iniciada', 'progreso', 'terminado'],
    default: 'no iniciada'
  },
  porcentaje_avance: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  fecha: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

export default mongoose.model('Pedido', pedidoSchema);