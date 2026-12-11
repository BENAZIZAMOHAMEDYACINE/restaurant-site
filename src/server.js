/**
 * Point d'entrée : lit la configuration, ouvre la base et démarre le serveur.
 */
const crypto = require('node:crypto');
const { openDatabase } = require('./db');
const { createApp } = require('./app');

try {
  process.loadEnvFile?.();
} catch {
  // pas de fichier .env : on utilise les variables d'environnement du système
}

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

let adminPassword = process.env.ADMIN_PASSWORD;
if (!adminPassword) {
  if (isProd) {
    console.error('ADMIN_PASSWORD est obligatoire en production (voir .env.example).');
    process.exit(1);
  }
  adminPassword = 'demo';
  console.warn('[auth] ADMIN_PASSWORD non défini : mot de passe de développement "demo".');
}
if (isProd && adminPassword.length < 12) {
  console.error('ADMIN_PASSWORD doit faire au moins 12 caractères en production.');
  process.exit(1);
}

const db = openDatabase();
const app = createApp({
  db,
  adminPassword,
  // Sans SESSION_SECRET, les sessions sont perdues à chaque redémarrage.
  sessionSecret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  secureCookies: isProd,
  trustProxy: process.env.TRUST_PROXY === 'true',
});

const server = app.listen(PORT, () => {
  console.log(`Site public   : http://localhost:${PORT}/`);
  console.log(`Back-office   : http://localhost:${PORT}/admin`);
});

const shutdown = () => {
  server.close(() => {
    db.close();
    process.exit(0);
  });
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
