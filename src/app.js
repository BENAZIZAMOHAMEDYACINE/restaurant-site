/**
 * Application Express : site public, API et back-office.
 * Séparée de server.js pour pouvoir être testée sans ouvrir de port.
 */
const express = require('express');
const path = require('node:path');
const { createAuth } = require('./lib/auth');
const { rateLimit } = require('./lib/rate-limit');
const { HttpError } = require('./lib/validate');
const publicRoutes = require('./routes/public');
const adminRoutes = require('./routes/admin');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function createApp({ db, adminPassword, sessionSecret, secureCookies = false, trustProxy = false }) {
  const app = express();
  const auth = createAuth({ password: adminPassword, secret: sessionSecret, secureCookies });

  app.disable('x-powered-by');
  if (trustProxy) app.set('trust proxy', 1);

  app.use(securityHeaders);
  app.use(express.json({ limit: '20kb' }));

  // Journal d'activité, visible dans le tableau de bord.
  const logActivity = (venueId, action, details = '') => {
    try {
      db.prepare('INSERT INTO activity_logs (venue_id, action, details) VALUES (?, ?, ?)').run(venueId || null, action, details);
    } catch (err) {
      console.error('[activité]', err);
    }
  };

  const ctx = { db, auth, logActivity };

  // --- Authentification -----------------------------------------------------
  const loginLimiter = rateLimit({ windowMs: 15 * 60_000, max: 10, message: 'Trop de tentatives, réessayez dans 15 minutes.' });
  app.post('/api/auth/login', loginLimiter, (req, res) => {
    if (!auth.checkPassword(req.body?.password)) throw new HttpError(401, 'Mot de passe incorrect');
    auth.issue(res);
    logActivity(null, 'Connexion au back-office');
    res.json({ ok: true });
  });
  app.post('/api/auth/logout', (_req, res) => {
    auth.clear(res);
    res.json({ ok: true });
  });
  app.get('/api/auth/me', (req, res) => res.json({ authenticated: auth.isAuthenticated(req) }));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));

  app.use('/api', publicRoutes(ctx));
  app.use('/api', adminRoutes(ctx));
  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Route inconnue')));

  // --- Pages ----------------------------------------------------------------
  app.use(express.static(PUBLIC_DIR, { index: false, extensions: ['html'], maxAge: '1h' }));
  app.get('/', (_req, res) => res.sendFile(path.join(PUBLIC_DIR, 'index.html')));
  app.get('/admin', (_req, res) => res.sendFile(path.join(PUBLIC_DIR, 'admin.html')));

  // --- Erreurs --------------------------------------------------------------
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') err = new HttpError(400, 'Données JSON invalides');
    if (err.type === 'entity.too.large') err = new HttpError(413, 'Données trop volumineuses');
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Erreur interne du serveur' : err.message });
  });

  return app;
}

function securityHeaders(_req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    // Scripts et polices servis uniquement par le site ; photos depuis n'importe quel hôte HTTPS.
    'Content-Security-Policy': [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "font-src 'self'",
      "connect-src 'self'",
      "frame-ancestors 'self'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  });
  next();
}

module.exports = { createApp };
