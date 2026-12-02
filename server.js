import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';
import './config/firebase.js';
import authRoutes from './routes/authRoutes.js';
import empleadoRoutes from './routes/empleadoRoutes.js';
import pedidoRoutes from './routes/pedidoRoutes.js';
import etiquetaRoutes from './routes/etiquetaRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';

const app = express();

const allowedOrigins = [
  ...(process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(',') : [])
].map(url => url.trim().replace(/\/$/, ''));

app.use(cors({
  origin: (origin, callback) => {
    // Permite Postman/curl (sin origin), cualquier puerto de localhost en desarrollo y los dominios de FRONTEND_URL
    if (
      !origin ||
      /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) ||
      allowedOrigins.includes(origin)
    ) {
      return callback(null, true);
    }
    return callback(new Error(`Origen no permitido por CORS: ${origin}`));
  },
  credentials: true
}));

app.use(express.json());

connectDB();

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    sistema: 'Empresa BIC - Control de Etiquetas',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/empleados', empleadoRoutes);
app.use('/api/pedidos', pedidoRoutes);
app.use('/api/etiquetas', etiquetaRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use((err, req, res, next) => {
  if (err) {
    return res.status(400).json({ mensaje: err.message });
  }
  next();
});

const PORT = process.env.PORT || 8000;

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});