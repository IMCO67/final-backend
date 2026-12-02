import jwt from 'jsonwebtoken';
import Empleado from '../models/Empleado.js';

export const protegerRuta = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ mensaje: 'No autorizado, token no proporcionado' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const empleado = await Empleado.findById(decoded.id).select('-password');
    if (!empleado) {
      return res.status(401).json({ mensaje: 'Token inválido o empleado inexistente' });
    }

    req.empleado = empleado;
    next();
  } catch (error) {
    return res.status(401).json({ mensaje: 'Sesión expirada o token inválido' });
  }
};

export const soloAdmin = (req, res, next) => {
  if (req.empleado && req.empleado.rol === 'Administrador') {
    return next();
  }
  return res.status(403).json({ mensaje: 'Acceso denegado: se requiere rol de Administrador' });
};

export const soloOperador = (req, res, next) => {
  if (req.empleado && req.empleado.rol === 'Operador') {
    return next();
  }

  return res.status(403).json({
    mensaje: 'Acceso denegado: se requiere rol de Operador'
  });
};
