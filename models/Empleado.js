import mongoose from 'mongoose';

const empleadoSchema = new mongoose.Schema({
  numero_empleado: {
    type: Number,
    required: [true, 'El número de empleado es obligatorio'],
    unique: true
  },
  nombre: {
    type: String,
    required: [true, 'El nombre es obligatorio'],
    trim: true
  },
  apellido: {
    type: String,
    required: [true, 'El apellido es obligatorio'],
    trim: true
  },
  turno: {
    type: String,
    enum: ['Matutino', 'Vespertino', 'Nocturno'],
    required: [true, 'El turno es obligatorio']
  },
  rol: {
    type: String,
    enum: ['Administrador', 'Operador'],
    required: [true, 'El rol es obligatorio']
  },
  password: {
    type: String,
    required: [true, 'La contraseña es obligatoria']
  },
  correo: {
    type: String,
    trim: true,
    lowercase: true,
    unique: true,
    sparse: true // Opcional, pero único si el empleado inicia sesión con Google
  }
}, {
  timestamps: true
});

export default mongoose.model('Empleado', empleadoSchema);