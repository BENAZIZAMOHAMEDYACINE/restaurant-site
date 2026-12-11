const { HttpError } = require('../lib/validate');

const parseJson = (s, fallback) => {
  try {
    return s ? JSON.parse(s) : fallback;
  } catch {
    return fallback;
  }
};

function serializeMenuItem(x) {
  return {
    id: x.id,
    venue_id: x.venue_id,
    category: x.category,
    name: x.name,
    description: x.description,
    price: x.price,
    img: x.img,
    display_order: x.display_order,
    is_veg: Boolean(x.is_veg),
    is_gluten_free: Boolean(x.is_gluten_free),
    is_homemade: Boolean(x.is_homemade),
    is_sold_out: Boolean(x.is_sold_out),
    allergens: parseJson(x.allergens_json, []),
  };
}

/** Vérifie que l'établissement existe et le renvoie. */
function requireVenue(db, id) {
  const venue = db.prepare('SELECT * FROM venues WHERE id = ?').get(String(id ?? ''));
  if (!venue) throw new HttpError(404, 'Établissement introuvable');
  return venue;
}

function requireRow(db, table, id, label) {
  const row = db.prepare(`SELECT * FROM ${table} WHERE id = ?`).get(Number(id));
  if (!row) throw new HttpError(404, `${label} introuvable`);
  return row;
}

module.exports = { parseJson, serializeMenuItem, requireVenue, requireRow };
