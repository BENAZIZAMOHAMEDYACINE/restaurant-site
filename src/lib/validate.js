/**
 * Validation des données reçues par l'API.
 * Chaque fonction renvoie la valeur nettoyée ou lève une HttpError(400).
 */
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const bad = (msg) => new HttpError(400, msg);

function text(value, { field, max = 200, required = false } = {}) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string' && typeof value !== 'number') throw bad(`${field} : format invalide`);
  const v = String(value).trim();
  if (required && !v) throw bad(`${field} est obligatoire`);
  if (v.length > max) throw bad(`${field} : ${max} caractères maximum`);
  return v;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function email(value, field = "L'e-mail") {
  const v = text(value, { field, max: 254, required: true }).toLowerCase();
  if (!EMAIL_RE.test(v)) throw bad(`${field} n'est pas valide`);
  return v;
}

function phone(value, field = 'Le téléphone') {
  const v = text(value, { field, max: 30 });
  if (v && !/^[+0-9 ().-]{6,30}$/.test(v)) throw bad(`${field} n'est pas valide`);
  return v;
}

function int(value, { field, min, max, fallback } = {}) {
  if ((value === undefined || value === null || value === '') && fallback !== undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n)) throw bad(`${field} doit être un nombre entier`);
  if (n < min || n > max) throw bad(`${field} doit être entre ${min} et ${max}`);
  return n;
}

function oneOf(value, allowed, field) {
  if (!allowed.includes(value)) throw bad(`${field} invalide (valeurs possibles : ${allowed.join(', ')})`);
  return value;
}

/** Accepte "AAAA-MM-JJ". */
function date(value, field = 'La date') {
  const v = text(value, { field, max: 10, required: true });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) throw bad(`${field} n'est pas valide`);
  return v;
}

/** Accepte "AAAA-MM-JJTHH:MM" (champ datetime-local) ou "AAAA-MM-JJ HH:MM" ; stocke avec un espace. */
function dateTime(value, field = 'La date et l’heure') {
  const v = text(value, { field, max: 19, required: true }).replace('T', ' ').slice(0, 16);
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(v) || Number.isNaN(Date.parse(v.replace(' ', 'T')))) {
    throw bad(`${field} n'est pas valide`);
  }
  return v;
}

/** Prix en euros : "12", "12.5", "12,50" -> "12,50". */
function price(value, field = 'Le prix') {
  const v = text(value, { field, max: 10, required: true }).replace(/\s|€/g, '');
  if (!/^\d{1,5}([.,]\d{1,2})?$/.test(v)) throw bad(`${field} n'est pas valide (ex. 12,50)`);
  return Number(v.replace(',', '.')).toFixed(2).replace('.', ',');
}

function url(value, field = "L'URL") {
  const v = text(value, { field, max: 500 });
  if (!v) return null;
  if (!/^https:\/\/[^\s"'<>]+$/.test(v)) throw bad(`${field} doit commencer par https://`);
  return v;
}

function stringList(value, { field, maxItems = 20, maxLen = 80 } = {}) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) throw bad(`${field} doit être une liste`);
  if (value.length > maxItems) throw bad(`${field} : ${maxItems} éléments maximum`);
  return value.map((x) => text(x, { field, max: maxLen })).filter(Boolean);
}

module.exports = { HttpError, text, email, phone, int, oneOf, date, dateTime, price, url, stringList };
