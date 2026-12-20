const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const { getAllowedOrigins } = require('./config/corsOrigins');
const { isCloudinaryConfigured } = require('./config/cloudinary');
const { getClientAppUrl } = require('./config/clientAppUrl');
const { isGoogleOAuthEnabled } = require('./config/googleOAuth');
const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const profileRoutes = require('./routes/profileRoutes');
const keysRoutes = require('./routes/keysRoutes');
const payloadRoutes = require('./routes/payloadRoutes');
const errorHandler = require('./middleware/errorHandler');
const {
  requireApiClientHeader,
  API_CLIENT_HEADER,
} = require('./middleware/requireApiClientHeader');
const { renderApiRootPage } = require('./utils/renderApiRootPage');

function requireEnv(name) {
  if (!process.env[name]) {
    throw new Error(`${name} is not set.`);
  }
}

requireEnv('JWT_SECRET');
requireEnv('MONGO_URI');

const app = express();
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';
const allowedOrigins = getAllowedOrigins();

if (isProduction) {
  app.set('trust proxy', 1);

  const hasPublicOrigin = allowedOrigins.some(
    (origin) => !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin),
  );
  if (!hasPublicOrigin) {
    console.warn(
      'Production CORS: set CORS_ORIGINS to your Vercel URL (comma-separated). Current allowed origins look local-only.',
    );
  }
}

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      return callback(null, allowedOrigins.includes(origin));
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Accept', API_CLIENT_HEADER],
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  }),
);
/** POST /api/payloads sends several base64 fields; ~4/3× plaintext plus JSON overhead (client max 12 MiB). */
app.use(express.json({ limit: '52mb' }));
app.use(cookieParser());
app.use('/static', express.static(path.join(__dirname, 'public')));

app.get('/', (_req, res) => {
  const html = renderApiRootPage({
    clientAppUrl: getClientAppUrl(),
    mongoReadyState: mongoose.connection.readyState,
    cloudinary: isCloudinaryConfigured(),
    googleOAuth: isGoogleOAuthEnabled(),
    nodeEnv: process.env.NODE_ENV || 'development',
  });
  res.type('html').send(html);
});

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'mixencryption-api',
    cloudinary: isCloudinaryConfigured(),
  });
});

app.use('/api', requireApiClientHeader);

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users/me', profileRoutes);
app.use('/api/keys', keysRoutes);
app.use('/api/payloads', payloadRoutes);

app.use(errorHandler);

let server;

function shutdown() {
  if (!server) {
    process.exit(0);
    return;
  }
  server.close(() => {
    mongoose.connection.close(false).finally(() => process.exit(0));
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.once('SIGUSR2', () => {
  if (!server) {
    process.kill(process.pid, 'SIGUSR2');
    return;
  }
  server.close(() => {
    mongoose.connection.close(false).finally(() => process.kill(process.pid, 'SIGUSR2'));
  });
});

connectDB()
  .then(() => {
    server = app.listen(PORT, () => {
      console.log(`MixEncryption API listening on http://localhost:${PORT}`);
      console.log(`CORS allowed origins: ${allowedOrigins.join(', ')}`);
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(
          `Port ${PORT} is already in use. Close the other terminal or run: Get-NetTCPConnection -LocalPort ${PORT} | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }`,
        );
        process.exit(1);
      }
      throw err;
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  });
