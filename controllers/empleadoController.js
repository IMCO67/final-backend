import bcrypt from 'bcryptjs';
import Empleado from '../models/Empleado.js';

// GET /api/empleados
export const obtenerEmpleados = async (req, res) => {
  try {
    const empleados = await Empleado.find()
      .select('-password')
      .sort({ numero_empleado: 1 });

    res.json(empleados);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al obtener empleados', error: error.message });
  }
};

// GET /api/empleados/:id
export const obtenerEmpleadoPorId = async (req, res) => {
  try {
    const empleado = await Empleado.findById(req.params.id).select('-password');
    if (!empleado) {
      return res.status(404).json({ mensaje: 'Empleado no encontrado' });
    }
    res.json(empleado);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al buscar el empleado', error: error.message });
  }
};

// POST /api/empleados
export const crearEmpleado = async (req, res) => {
  try {
    const { numero_empleado, nombre, apellido, turno, rol, password, correo } = req.body;

    if (!numero_empleado || !nombre || !apellido || !turno || !rol || !password) {
      return res.status(400).json({ mensaje: 'Todos los campos obligatorios deben completarse' });
    }

    const existeNumero = await Empleado.findOne({ numero_empleado: Number(numero_empleado) });
    if (existeNumero) {
      return res.status(400).json({ mensaje: 'Ya existe un empleado con ese número' });
    }

    const correoLimpio = correo?.trim() ? correo.trim().toLowerCase() : undefined;
    if (correoLimpio) {
      const existeCorreo = await Empleado.findOne({ correo: correoLimpio });
      if (existeCorreo) {
        return res.status(400).json({ mensaje: 'Ese correo ya está vinculado a otro empleado' });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const nuevoEmpleado = await Empleado.create({
      numero_empleado: Number(numero_empleado),
      nombre: nombre.trim(),
      apellido: apellido.trim(),
      turno,
      rol,
      password: passwordHash,
      ...(correoLimpio && { correo: correoLimpio })
    });

    const empleadoRespuesta = nuevoEmpleado.toObject();
    delete empleadoRespuesta.password;

    res.status(201).json({
      mensaje: 'Empleado creado correctamente',
      empleado: empleadoRespuesta
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al crear empleado', error: error.message });
  }
};

// PUT /api/empleados/:id
export const actualizarEmpleado = async (req, res) => {
  try {
    const { numero_empleado, nombre, apellido, turno, rol, password, correo } = req.body;

    const empleado = await Empleado.findById(req.params.id);
    if (!empleado) {
      return res.status(404).json({ mensaje: 'Empleado no encontrado' });
    }

    if (numero_empleado !== undefined && Number(numero_empleado) !== empleado.numero_empleado) {
      const duplicado = await Empleado.findOne({ numero_empleado: Number(numero_empleado) });
      if (duplicado) {
        return res.status(400).json({ mensaje: 'Ese número de empleado ya está en uso' });
      }
      empleado.numero_empleado = Number(numero_empleado);
    }

    if (correo !== undefined) {
      const correoLimpio = correo.trim() ? correo.trim().toLowerCase() : undefined;
      if (correoLimpio && correoLimpio !== empleado.correo) {
        const duplicadoCorreo = await Empleado.findOne({ correo: correoLimpio });
        if (duplicadoCorreo) {
          return res.status(400).json({ mensaje: 'Ese correo ya está vinculado a otro empleado' });
        }
      }
      empleado.correo = correoLimpio;
    }

    if (nombre) empleado.nombre = nombre.trim();
    if (apellido) empleado.apellido = apellido.trim();
    if (turno) empleado.turno = turno;
    if (rol) empleado.rol = rol;

    if (password && password.trim().length > 0) {
      const salt = await bcrypt.genSalt(10);
      empleado.password = await bcrypt.hash(password, salt);
    }

    await empleado.save();

    const empleadoRespuesta = empleado.toObject();
    delete empleadoRespuesta.password;

    res.json({
      mensaje: 'Empleado actualizado correctamente',
      empleado: empleadoRespuesta
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al actualizar empleado', error: error.message });
  }
};

// DELETE /api/empleados/:id
export const eliminarEmpleado = async (req, res) => {
  try {
    if (req.params.id === req.empleado._id.toString()) {
      return res.status(400).json({ mensaje: 'No puedes eliminar tu propia cuenta activa' });
    }

    const empleado = await Empleado.findByIdAndDelete(req.params.id);
    if (!empleado) {
      return res.status(404).json({ mensaje: 'Empleado no encontrado' });
    }

    res.json({ mensaje: 'Empleado eliminado correctamente' });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error al eliminar empleado', error: error.message });
  }
};