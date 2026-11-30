import express from 'express';
import {
  obtenerPedidos,
  obtenerPedidoPorId,
  importarPedidos,
  eliminarPedido
} from '../controllers/pedidoController.js';
import { protegerRuta, soloAdmin } from '../middlewares/authMiddleware.js';
import { uploadArchivo } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

router.use(protegerRuta);

router.get('/', obtenerPedidos);
router.get('/:id', obtenerPedidoPorId);
router.post('/importar', soloAdmin, uploadArchivo.single('archivo'), importarPedidos);
router.delete('/:id', soloAdmin, eliminarPedido);

export default router;