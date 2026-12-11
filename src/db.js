/**
 * Connexion SQLite (module natif node:sqlite, aucune dépendance) et schéma.
 *
 * La base est créée dans data/restaurant.db (ou dans DATA_DIR).
 * Avec DB_PATH=":memory:" la base vit en mémoire (utile pour les tests).
 */
const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');
const fs = require('node:fs');
const { seedDemoData } = require('./seed');

function resolveDbPath() {
  if (process.env.DB_PATH) return process.env.DB_PATH;
  const dir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'restaurant.db');
}

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS venues (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    city TEXT NOT NULL,
    address TEXT NOT NULL,
    tel TEXT NOT NULL,
    tel_show TEXT NOT NULL,
    whatsapp TEXT NOT NULL,
    wifi_network TEXT,
    wifi_pass TEXT,
    manager_name TEXT,
    emergency_tel TEXT,
    service_note TEXT,
    hours_json TEXT,
    amenities_json TEXT,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id TEXT NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    price TEXT NOT NULL,
    is_veg INTEGER DEFAULT 0,
    is_gluten_free INTEGER DEFAULT 0,
    is_homemade INTEGER DEFAULT 0,
    img TEXT,
    allergens_json TEXT DEFAULT '[]',
    is_sold_out INTEGER DEFAULT 0,
    display_order INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  -- status : en_attente, confirme, installe, termine, annule
  CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    venue_id TEXT NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    client_name TEXT NOT NULL,
    client_email TEXT NOT NULL,
    client_phone TEXT,
    guest_count INTEGER NOT NULL DEFAULT 2,
    date_time TEXT NOT NULL,
    table_number TEXT DEFAULT 'Non assignée',
    status TEXT NOT NULL DEFAULT 'en_attente',
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  -- status : nouveau, devis_envoye, confirme, refuse
  CREATE TABLE IF NOT EXISTS privatizations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    venue_id TEXT NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    client_name TEXT NOT NULL,
    client_email TEXT NOT NULL,
    client_phone TEXT,
    guest_count INTEGER NOT NULL,
    desired_date TEXT NOT NULL,
    event_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'nouveau',
    estimated_budget TEXT,
    notes TEXT DEFAULT '',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  -- Appels envoyés depuis le QR code d'une table.
  -- call_type : serveur, addition, eau, autre
  -- status    : en_attente, pris_en_charge, resolu
  CREATE TABLE IF NOT EXISTS service_calls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id TEXT NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    table_number INTEGER NOT NULL,
    call_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'en_attente',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    resolved_at TEXT
  );

  CREATE TABLE IF NOT EXISTS faqs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id TEXT NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    category TEXT NOT NULL,
    display_order INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS activity_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    venue_id TEXT,
    action TEXT NOT NULL,
    details TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS idx_menu_venue ON menu_items(venue_id, category, display_order);
  CREATE INDEX IF NOT EXISTS idx_res_venue_date ON reservations(venue_id, date_time);
  CREATE INDEX IF NOT EXISTS idx_priv_venue ON privatizations(venue_id);
  CREATE INDEX IF NOT EXISTS idx_calls_venue_status ON service_calls(venue_id, status);
  CREATE INDEX IF NOT EXISTS idx_logs_venue ON activity_logs(venue_id, id);
`;

function openDatabase(dbPath = resolveDbPath()) {
  const db = new DatabaseSync(dbPath);
  if (dbPath !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);

  if (process.env.SEED_DEMO !== 'false' && seedDemoData(db)) {
    console.log('[db] Base créée avec les données de démonstration.');
  }
  return db;
}

module.exports = { openDatabase };
