import express from 'express';
import {
  obtenerEtiquetas,
  obtenerAuditoria,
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
router.post('/', crearEtiqueta);
router.post('/:id/reimprimir', reimprimirEtiqueta);
router.get('/:id', obtenerEtiquetaPorId);
router.put('/:id', soloAdmin, actualizarEtiqueta);
router.delete('/:id', soloAdmin, eliminarEtiqueta);

export default router;