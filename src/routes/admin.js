/**
 * Routes du back-office : toutes exigent une session (voir lib/auth.js).
 */
const express = require('express');
const v = require('../lib/validate');
const { localDate } = require('../lib/dates');
const { parseJson, serializeMenuItem, requireVenue, requireRow } = require('./helpers');

const RES_STATUSES = ['en_attente', 'confirme', 'installe', 'termine', 'annule'];
const RES_LABELS = { en_attente: 'En attente', confirme: 'Confirmée', installe: 'Client installé', termine: 'Terminée', annule: 'Annulée' };
const PRIV_STATUSES = ['nouveau', 'devis_envoye', 'confirme', 'refuse'];
const CALL_STATUSES = ['en_attente', 'pris_en_charge', 'resolu'];

module.exports = function adminRoutes({ db, auth, logActivity }) {
  const router = express.Router();
  const A = auth.requireAdmin;

  // --- Établissements -------------------------------------------------------
  router.get('/venues', A, (_req, res) => {
    const venues = db.prepare('SELECT * FROM venues ORDER BY name').all().map((x) => ({
      ...x,
      hours: parseJson(x.hours_json, []),
      amenities: parseJson(x.amenities_json, []),
    }));
    res.json(venues);
  });

  router.patch('/venues/:id', A, (req, res) => {
    const current = requireVenue(db, req.params.id);
    const b = req.body || {};
    const pick = (key, check) => (b[key] !== undefined ? check(b[key]) : current[key]);
    const updated = {
      service_note: pick('service_note', (x) => v.text(x, { field: 'La note de service', max: 500 })),
      wifi_network: pick('wifi_network', (x) => v.text(x, { field: 'Le réseau Wi-Fi', max: 60 })),
      wifi_pass: pick('wifi_pass', (x) => v.text(x, { field: 'Le mot de passe Wi-Fi', max: 60 })),
      manager_name: pick('manager_name', (x) => v.text(x, { field: 'Le responsable', max: 80 })),
      emergency_tel: pick('emergency_tel', (x) => v.phone(x, "Le numéro d'urgence")),
      tel: pick('tel', (x) => v.phone(x)),
      tel_show: pick('tel_show', (x) => v.text(x, { field: 'Le téléphone affiché', max: 30 })),
      whatsapp: pick('whatsapp', (x) => v.phone(x, 'Le numéro WhatsApp')),
    };
    db.prepare(
      `UPDATE venues SET service_note = ?, wifi_network = ?, wifi_pass = ?, manager_name = ?, emergency_tel = ?,
         tel = ?, tel_show = ?, whatsapp = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
    ).run(updated.service_note, updated.wifi_network, updated.wifi_pass, updated.manager_name, updated.emergency_tel, updated.tel, updated.tel_show, updated.whatsapp, current.id);
    logActivity(current.id, 'Paramètres mis à jour', current.name);
    res.json({ success: true, venue: updated });
  });

  // --- Carte ----------------------------------------------------------------
  const dishFields = (b) => ({
    category: v.text(b.category, { field: 'La catégorie', max: 40, required: true }),
    name: v.text(b.name, { field: 'Le nom du plat', max: 80, required: true }),
    description: v.text(b.description, { field: 'La description', max: 300 }),
    price: v.price(b.price),
    is_veg: b.is_veg ? 1 : 0,
    is_gluten_free: b.is_gluten_free ? 1 : 0,
    is_homemade: b.is_homemade ? 1 : 0,
    img: v.url(b.img, "L'URL de la photo"),
    allergens_json: JSON.stringify(v.stringList(b.allergens, { field: 'Les allergènes' })),
  });

  router.post('/menu/:venue_id/toggle-stock/:id', A, (req, res) => {
    const item = db.prepare('SELECT * FROM menu_items WHERE id = ? AND venue_id = ?').get(Number(req.params.id), req.params.venue_id);
    if (!item) throw new v.HttpError(404, 'Plat introuvable');
    const soldOut = item.is_sold_out ? 0 : 1;
    db.prepare('UPDATE menu_items SET is_sold_out = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(soldOut, item.id);
    logActivity(req.params.venue_id, `${soldOut ? 'Épuisé' : 'De nouveau disponible'} : ${item.name}`, item.category);
    res.json({ success: true, id: item.id, name: item.name, is_sold_out: Boolean(soldOut) });
  });

  router.post('/menu/:venue_id/item', A, (req, res) => {
    const venue = requireVenue(db, req.params.venue_id);
    const d = dishFields(req.body || {});
    const order = db.prepare('SELECT COALESCE(MAX(display_order), 0) + 1 AS n FROM menu_items WHERE venue_id = ?').get(venue.id).n;
    const result = db
      .prepare(
        `INSERT INTO menu_items (venue_id, category, name, description, price, is_veg, is_gluten_free, is_homemade, img, allergens_json, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(venue.id, d.category, d.name, d.description, d.price, d.is_veg, d.is_gluten_free, d.is_homemade, d.img, d.allergens_json, order);
    logActivity(venue.id, `Plat ajouté : ${d.name}`, `${d.category} · ${d.price} €`);
    res.status(201).json({ success: true, id: Number(result.lastInsertRowid) });
  });

  router.put('/menu/:venue_id/item/:id', A, (req, res) => {
    const d = dishFields(req.body || {});
    const result = db
      .prepare(
        `UPDATE menu_items SET category = ?, name = ?, description = ?, price = ?, is_veg = ?, is_gluten_free = ?,
           is_homemade = ?, img = ?, allergens_json = ?, updated_at = CURRENT_TIMESTAMP
         WHERE id = ? AND venue_id = ?`,
      )
      .run(d.category, d.name, d.description, d.price, d.is_veg, d.is_gluten_free, d.is_homemade, d.img, d.allergens_json, Number(req.params.id), req.params.venue_id);
    if (!result.changes) throw new v.HttpError(404, 'Plat introuvable');
    logActivity(req.params.venue_id, `Plat modifié : ${d.name}`, `${d.price} €`);
    res.json({ success: true });
  });

  router.delete('/menu/:venue_id/item/:id', A, (req, res) => {
    const item = db.prepare('SELECT name FROM menu_items WHERE id = ? AND venue_id = ?').get(Number(req.params.id), req.params.venue_id);
    if (!item) throw new v.HttpError(404, 'Plat introuvable');
    db.prepare('DELETE FROM menu_items WHERE id = ?').run(Number(req.params.id));
    logActivity(req.params.venue_id, `Plat supprimé : ${item.name}`);
    res.json({ success: true });
  });

  // --- Réservations ---------------------------------------------------------
  router.get('/reservations', A, (req, res) => {
    const { venue_id, status, date } = req.query;
    let sql = 'SELECT * FROM reservations WHERE 1=1';
    const params = [];
    if (venue_id) (sql += ' AND venue_id = ?'), params.push(String(venue_id));
    if (status) (sql += ' AND status = ?'), params.push(String(status));
    if (date) (sql += ' AND date_time LIKE ?'), params.push(`${v.date(date)}%`);
    sql += ' ORDER BY date_time ASC, id DESC';
    res.json(db.prepare(sql).all(...params));
  });

  router.patch('/reservations/:id/status', A, (req, res) => {
    const r = requireRow(db, 'reservations', req.params.id, 'Réservation');
    const status = v.oneOf(req.body?.status, RES_STATUSES, 'Le statut');
    db.prepare('UPDATE reservations SET status = ? WHERE id = ?').run(status, r.id);
    logActivity(r.venue_id, `Réservation ${RES_LABELS[status].toLowerCase()} : ${r.client_name}`, r.code);
    res.json({ success: true, status });
  });

  router.patch('/reservations/:id/table', A, (req, res) => {
    const r = requireRow(db, 'reservations', req.params.id, 'Réservation');
    const table = v.text(req.body?.table_number, { field: 'La table', max: 30, required: true });
    db.prepare('UPDATE reservations SET table_number = ? WHERE id = ?').run(table, r.id);
    logActivity(r.venue_id, `${table} assignée à ${r.client_name}`, r.code);
    res.json({ success: true, table_number: table });
  });

  router.delete('/reservations/:id', A, (req, res) => {
    const r = requireRow(db, 'reservations', req.params.id, 'Réservation');
    db.prepare('DELETE FROM reservations WHERE id = ?').run(r.id);
    logActivity(r.venue_id, `Réservation supprimée : ${r.client_name}`, r.code);
    res.json({ success: true });
  });

  // --- Privatisations -------------------------------------------------------
  router.get('/privatizations', A, (req, res) => {
    const { venue_id } = req.query;
    const rows = venue_id
      ? db.prepare('SELECT * FROM privatizations WHERE venue_id = ? ORDER BY id DESC').all(String(venue_id))
      : db.prepare('SELECT * FROM privatizations ORDER BY id DESC').all();
    res.json(rows);
  });

  router.patch('/privatizations/:id', A, (req, res) => {
    const p = requireRow(db, 'privatizations', req.params.id, 'Demande');
    const b = req.body || {};
    const status = b.status !== undefined ? v.oneOf(b.status, PRIV_STATUSES, 'Le statut') : p.status;
    const budget = b.estimated_budget !== undefined ? v.text(b.estimated_budget, { field: 'Le budget', max: 40 }) : p.estimated_budget;
    const notes = b.notes !== undefined ? v.text(b.notes, { field: 'La note', max: 1000 }) : p.notes;
    db.prepare('UPDATE privatizations SET status = ?, estimated_budget = ?, notes = ? WHERE id = ?').run(status, budget, notes, p.id);
    logActivity(p.venue_id, `Privatisation mise à jour : ${p.client_name}`, `Statut : ${status}`);
    res.json({ success: true });
  });

  // --- Appels de table ------------------------------------------------------
  router.get('/service-calls', A, (req, res) => {
    // Appels en cours + appels résolus des 2 dernières heures.
    let sql = "SELECT * FROM service_calls WHERE (status != 'resolu' OR created_at > datetime('now', '-2 hours'))";
    const params = [];
    if (req.query.venue_id) (sql += ' AND venue_id = ?'), params.push(String(req.query.venue_id));
    res.json(db.prepare(sql + ' ORDER BY id DESC').all(...params));
  });

  const setCallStatus = (id, status) => {
    const call = requireRow(db, 'service_calls', id, 'Appel');
    db.prepare(`UPDATE service_calls SET status = ?, resolved_at = ${status === 'resolu' ? 'CURRENT_TIMESTAMP' : 'NULL'} WHERE id = ?`).run(status, call.id);
    logActivity(call.venue_id, `Table ${call.table_number} : appel ${status === 'resolu' ? 'résolu' : 'pris en charge'}`);
  };

  router.patch('/service-calls/:id/status', A, (req, res) => {
    setCallStatus(req.params.id, v.oneOf(req.body?.status, CALL_STATUSES, 'Le statut'));
    res.json({ success: true });
  });

  router.patch('/service-calls/:id/resolve', A, (req, res) => {
    setCallStatus(req.params.id, 'resolu');
    res.json({ success: true });
  });

  // --- Tableau de bord ------------------------------------------------------
  router.get('/stats/:venue_id', A, (req, res) => {
    const id = requireVenue(db, req.params.venue_id).id;
    const count = (sql, ...p) => db.prepare(sql).get(id, ...p);
    const today = count(
      "SELECT COUNT(*) AS count, COALESCE(SUM(guest_count), 0) AS covers FROM reservations WHERE venue_id = ? AND date_time LIKE ? AND status != 'annule'",
      `${localDate(0)}%`,
    );
    res.json({
      todayCovers: today.covers,
      todayReservations: today.count,
      pendingReservations: count("SELECT COUNT(*) AS c FROM reservations WHERE venue_id = ? AND status = 'en_attente'").c,
      activeCalls: count("SELECT COUNT(*) AS c FROM service_calls WHERE venue_id = ? AND status != 'resolu'").c,
      soldOutCount: count('SELECT COUNT(*) AS c FROM menu_items WHERE venue_id = ? AND is_sold_out = 1').c,
      totalItems: count('SELECT COUNT(*) AS c FROM menu_items WHERE venue_id = ?').c,
      recentActivity: db.prepare('SELECT * FROM activity_logs WHERE venue_id = ? OR venue_id IS NULL ORDER BY id DESC LIMIT 10').all(id),
    });
  });

  return router;
};
