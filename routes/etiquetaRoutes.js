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
import { protegerRuta, soloAdmin } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.use(protegerRuta);

router.get('/', obtenerEtiquetas);
router.get('/auditoria', soloAdmin, obtenerAuditoria);
router.get('/reporte-turno', obtenerReporteTurno);
router.get('/exportar', soloAdmin, exportarEtiquetasExcel);
router.post('/', crearEtiqueta);
router.post('/:id/reimprimir', reimprimirEtiqueta);
router.get('/:id', obtenerEtiquetaPorId);
router.put('/:id', actualizarEtiqueta);
router.delete('/:id', eliminarEtiqueta);

export default router;