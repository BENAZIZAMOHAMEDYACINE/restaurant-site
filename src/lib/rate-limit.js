/**
 * Limiteur de requêtes en mémoire, par adresse IP.
 * Suffisant pour un établissement sur un seul serveur ; protège les
 * formulaires publics et la connexion contre le spam et la force brute.
 */
const { HttpError } = require('./validate');

function rateLimit({ windowMs, max, message = 'Trop de demandes, réessayez dans quelques minutes.' }) {
  const hits = new Map();

  const timer = setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of hits) if (entry.reset <= now) hits.delete(ip);
  }, windowMs);
  timer.unref();

  return (req, _res, next) => {
    const now = Date.now();
    const ip = req.ip || 'unknown';
    let entry = hits.get(ip);
    if (!entry || entry.reset <= now) {
      entry = { count: 0, reset: now + windowMs };
      hits.set(ip, entry);
    }
    entry.count += 1;
    if (entry.count > max) return next(new HttpError(429, message));
    next();
  };
}

module.exports = { rateLimit };
