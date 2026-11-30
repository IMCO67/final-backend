import express from 'express';
import { loginCredenciales, loginGoogle, obtenerPerfil } from '../controllers/authController.js';
import { protegerRuta } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.post('/login', loginCredenciales);
router.post('/google', loginGoogle);
router.get('/perfil', protegerRuta, obtenerPerfil);

export default router;