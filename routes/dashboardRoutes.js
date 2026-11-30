import express from 'express';
import { obtenerResumenDashboard } from '../controllers/dashboardController.js';
import { protegerRuta, soloAdmin } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', protegerRuta, soloAdmin, obtenerResumenDashboard);

export default router;