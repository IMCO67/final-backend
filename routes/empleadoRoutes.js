import express from 'express';
import {
  obtenerEmpleados,
  obtenerEmpleadoPorId,
  crearEmpleado,
  actualizarEmpleado,
  eliminarEmpleado
} from '../controllers/empleadoController.js';
import { protegerRuta, soloAdmin } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Todas las rutas de empleados requieren sesión válida y rol Administrador
router.use(protegerRuta, soloAdmin);

router.route('/')
  .get(obtenerEmpleados)
  .post(crearEmpleado);

router.route('/:id')
  .get(obtenerEmpleadoPorId)
  .put(actualizarEmpleado)
  .delete(eliminarEmpleado);

export default router;