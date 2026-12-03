import express from 'express';

import {
  obtenerEtiquetas,
  obtenerAuditoria,
  obtenerReporteTurno,
  exportarEtiquetasExcel,
  obtenerEtiquetaPorId,
  crearEtiqueta,
  reimprimirEtiqueta,
  actualizarEtiqueta,
  eliminarEtiqueta
} from '../controllers/etiquetaController.js';

import {
  protegerRuta,
  soloAdmin,
  soloOperador
} from '../middlewares/authMiddleware.js';

const router = express.Router();

// Todas las rutas requieren autenticación.
router.use(protegerRuta);

// Consultar etiquetas.
// El controlador aplica el filtro correspondiente al rol.
router.get('/', obtenerEtiquetas);

// Funciones exclusivas del administrador.
router.get('/auditoria', soloAdmin, obtenerAuditoria);
router.get('/exportar', soloAdmin, exportarEtiquetasExcel);

// Reporte del turno del empleado autenticado.
router.get('/reporte-turno', obtenerReporteTurno);

// Generar etiquetas: solamente operadores.
router.post('/', soloOperador, crearEtiqueta);

// Consultar una etiqueta específica.
router.get('/:id', obtenerEtiquetaPorId);

// Reimprimir una etiqueta.
router.post('/:id/reimprimir', reimprimirEtiqueta);

// Editar y eliminar.
// El controlador verifica la propiedad y el turno.
router.put('/:id', actualizarEtiqueta);
router.delete('/:id', eliminarEtiqueta);

export default router;
