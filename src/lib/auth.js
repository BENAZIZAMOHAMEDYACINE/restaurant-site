/**
 * Authentification du back-office par mot de passe unique (ADMIN_PASSWORD).
 *
 * - Après connexion, le navigateur reçoit un cookie de session signé (HMAC-SHA256),
 *   HttpOnly et SameSite=Strict, valable 12 heures.
 * - Les requêtes qui modifient des données doivent aussi envoyer l'en-tête
 *   "X-Requested-With: fetch" : un autre site ne peut pas l'ajouter sans
 *   autorisation CORS, ce qui bloque les attaques CSRF.
 */
const crypto = require('node:crypto');
const { HttpError } = require('./validate');

const COOKIE = 'rs_session';
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

function createAuth({ password, secret, secureCookies }) {
  const key = secret || crypto.randomBytes(32).toString('hex');
  const passwordHash = crypto.createHash('sha256').update(password).digest();

  const sign = (payload) => crypto.createHmac('sha256', key).update(payload).digest('base64url');

  function checkPassword(candidate) {
    if (typeof candidate !== 'string') return false;
    const h = crypto.createHash('sha256').update(candidate).digest();
    return crypto.timingSafeEqual(h, passwordHash);
  }

  function issue(res) {
    const payload = Buffer.from(JSON.stringify({ exp: Date.now() + MAX_AGE_MS })).toString('base64url');
    res.cookie(COOKIE, `${payload}.${sign(payload)}`, {
      httpOnly: true,
      sameSite: 'strict',
      secure: secureCookies,
      maxAge: MAX_AGE_MS,
      path: '/',
    });
  }

  function clear(res) {
    res.clearCookie(COOKIE, { path: '/' });
  }

  function isAuthenticated(req) {
    const raw = readCookie(req, COOKIE);
    if (!raw) return false;
    const [payload, sig] = raw.split('.');
    if (!payload || !sig) return false;
    const expected = Buffer.from(sign(payload));
    const given = Buffer.from(sig);
    if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return false;
    try {
      return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Date.now();
    } catch {
      return false;
    }
  }

  /** Middleware : réservé à l'équipe connectée. */
  function requireAdmin(req, _res, next) {
    if (!isAuthenticated(req)) return next(new HttpError(401, 'Connexion requise'));
    if (req.method !== 'GET' && req.get('X-Requested-With') !== 'fetch') {
      return next(new HttpError(403, 'Requête refusée'));
    }
    next();
  }

  return { checkPassword, issue, clear, isAuthenticated, requireAdmin };
}

function readCookie(req, name) {
  const header = req.headers.cookie;
  if (!header) return null;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > -1 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return null;
}

module.exports = { createAuth };
