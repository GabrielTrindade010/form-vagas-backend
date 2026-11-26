const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const path = require('path');
const applicationRoutes = require('./interface/routes/applicationRoutes');
const adminAuthRoutes = require('./interface/routes/adminAuthRoutes');
const adminApplicationRoutes = require('./interface/routes/adminApplicationRoutes');
const sequelize = require('./infrastructure/database');

const rateLimit = require('express-rate-limit');

const app = express();

// Required for Render (and other reverse proxies) so that
// express-rate-limit can read the real IP from X-Forwarded-For
app.set('trust proxy', 1);

// Security middlewares
app.use(helmet({
  crossOriginResourcePolicy: false,
}));

// CORS configurado para origens permitidas
const defaultOrigins = [
  'http://localhost:5173',
  'http://localhost:3000',
  'https://form-vagas-frontend.vercel.app',
];

const envOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(s => s.trim().replace(/\/$/, '')).filter(Boolean)
  : [];

const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

app.use(cors({
  origin: (origin, callback) => {
    // Permitir requisições sem origem (como mobile, curl, Postman ou same-origin server-side)
    if (!origin) {
      return callback(null, true);
    }

    const normalizedOrigin = origin.replace(/\/$/, '');

    // Verifica se está na lista permitida ou é preview da Vercel (*.vercel.app)
    const isAllowed = allowedOrigins.includes(normalizedOrigin) ||
      /\.vercel\.app$/.test(new URL(origin).hostname);

    if (isAllowed) {
      return callback(null, true);
    }

    console.warn(`[CORS] Origem bloqueada: ${origin}`);
    return callback(new Error(`Origem ${origin} não permitida pela política CORS.`));
  },
  credentials: true,
}));

app.use(cookieParser());
app.use(express.json());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 200, // Limite de 200 requisições gerais por IP
  message: { error: 'Muitas requisições vindas deste IP, tente novamente mais tarde.' }
});

app.use('/api/', limiter);

// Routes
app.use('/api/applications', applicationRoutes);
app.use('/api/admin/auth', adminAuthRoutes);
app.use('/api/admin/applications', adminApplicationRoutes);

// Static files for uploads (optional if using direct download)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK' });
});

module.exports = app;
