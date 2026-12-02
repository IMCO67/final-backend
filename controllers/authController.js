import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { auth } from '../config/firebase.js';
import Empleado from '../models/Empleado.js';

const generarToken = (empleado) => {
  return jwt.sign(
    {
      id: empleado._id,
      numero_empleado: empleado.numero_empleado,
      rol: empleado.rol,
      turno: empleado.turno
    },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );
};

// POST /api/auth/login
export const loginCredenciales = async (req, res) => {
  try {
    const { numero_empleado, password } = req.body;

    if (!numero_empleado || !password) {
      return res.status(400).json({ mensaje: 'Ingresa número de empleado y contraseña' });
    }

    const empleado = await Empleado.findOne({ numero_empleado: Number(numero_empleado) });

    console.log('Empleado encontrado:', !!empleado);
    console.log('Password recibido:', !!password);
    console.log('Hash almacenado:', empleado?.password?.startsWith('$2'));
    if (!empleado) {
      return res.status(401).json({ mensaje: 'Número de empleado o contraseña incorrectos' });
    }

    const passwordValido = await bcrypt.compare(password, empleado.password);
    console.log('Password válida:', passwordValido);
    if (!passwordValido) {
      return res.status(401).json({ mensaje: 'Número de empleado o contraseña incorrectos' });
    }

    const token = generarToken(empleado);

    res.json({
      token,
      empleado: {
        id: empleado._id,
        numero_empleado: empleado.numero_empleado,
        nombre: empleado.nombre,
        apellido: empleado.apellido,
        turno: empleado.turno,
        rol: empleado.rol,
        correo: empleado.correo || null
      }
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error en el servidor al iniciar sesión', error: error.message });
  }
};

// POST /api/auth/google
export const loginGoogle = async (req, res) => {
  try {
    const { idToken } = req.body;

    if (!idToken) {
      return res.status(400).json({ mensaje: 'Token de Google no recibido' });
    }

    const decodedToken = await auth.verifyIdToken(idToken);
    const emailGoogle = decodedToken.email?.toLowerCase();

    if (!emailGoogle) {
      return res.status(400).json({ mensaje: 'No se pudo obtener el correo de la cuenta de Google' });
    }

    const empleado = await Empleado.findOne({ correo: emailGoogle });
    if (!empleado) {
      return res.status(403).json({
        mensaje: 'Tu correo de Google no está vinculado a ningún empleado autorizado. Solicita acceso al Administrador.'
      });
    }

    const token = generarToken(empleado);

    res.json({
      token,
      empleado: {
        id: empleado._id,
        numero_empleado: empleado.numero_empleado,
        nombre: empleado.nombre,
        apellido: empleado.apellido,
        turno: empleado.turno,
        rol: empleado.rol,
        correo: empleado.correo
      }
    });
  } catch (error) {
    res.status(401).json({ mensaje: 'Token de Google inválido o expirado', error: error.message });
  }
};

// GET /api/auth/perfil
export const obtenerPerfil = async (req, res) => {
  res.json({ empleado: req.empleado });
};