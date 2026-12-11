/**
 * Routes ouvertes au public : lecture de la carte et envoi des formulaires
 * (réservation, privatisation, appel depuis une table).
 */
const express = require('express');
const v = require('../lib/validate');
const { rateLimit } = require('../lib/rate-limit');
const { localDate } = require('../lib/dates');
const { insertWithCode } = require('../lib/codes');
const { parseJson, serializeMenuItem, requireVenue } = require('./helpers');

const CALL_TYPES = ['serveur', 'addition', 'eau', 'autre'];
const CALL_LABELS = { serveur: 'Appel serveur', addition: "Demande d'addition", eau: "Carafe d'eau", autre: 'Demande client' };
const EVENT_TYPES = ['Anniversaire', "Repas d'entreprise", 'Mariage ou fiançailles', 'Cocktail dînatoire', 'Autre'];

module.exports = function publicRoutes({ db, auth, logActivity }) {
  const router = express.Router();
  const formLimiter = rateLimit({ windowMs: 15 * 60_000, max: 10 });
  const callLimiter = rateLimit({ windowMs: 10 * 60_000, max: 20 });

  // Infos publiques d'un établissement (sans Wi-Fi, gérant ni numéro d'urgence).
  router.get('/venues/:id', (req, res) => {
    const x = requireVenue(db, req.params.id);
    res.json({
      id: x.id,
      name: x.name,
      city: x.city,
      address: x.address,
      tel: x.tel,
      tel_show: x.tel_show,
      whatsapp: x.whatsapp,
      hours: parseJson(x.hours_json, []),
      amenities: parseJson(x.amenities_json, []),
    });
  });

  router.get('/menu/:venue_id', (req, res) => {
    requireVenue(db, req.params.venue_id);
    const items = db
      .prepare('SELECT * FROM menu_items WHERE venue_id = ? ORDER BY display_order, id')
      .all(req.params.venue_id)
      .map(serializeMenuItem);

    // Catégories dans l'ordre de leur premier plat.
    const categorized = {};
    for (const item of items) (categorized[item.category] ||= []).push(item);
    res.json({ items, categorized });
  });

  router.post('/reservations', formLimiter, (req, res) => {
    const b = req.body || {};
    const isStaff = auth.isAuthenticated(req);
    const venue = requireVenue(db, b.venue_id);

    const data = {
      client_name: v.text(b.client_name, { field: 'Le nom', max: 80, required: true }),
      client_email: v.email(b.client_email),
      client_phone: v.phone(b.client_phone),
      guest_count: v.int(b.guest_count, { field: 'Le nombre de couverts', min: 1, max: 20, fallback: 2 }),
      date_time: v.dateTime(b.date_time),
      notes: v.text(b.notes, { field: 'La remarque', max: 500 }),
      // Seule l'équipe peut assigner une table à la création.
      table_number: isStaff ? v.text(b.table_number, { field: 'La table', max: 30 }) || 'Non assignée' : 'Non assignée',
    };

    if (!isStaff) {
      const day = data.date_time.slice(0, 10);
      if (day < localDate(0)) throw new v.HttpError(400, 'La date choisie est déjà passée');
      if (day > localDate(365)) throw new v.HttpError(400, "Les réservations ouvrent un an à l'avance au maximum");
    }

    const code = insertWithCode('RES', (c) =>
      db
        .prepare(
          `INSERT INTO reservations (code, venue_id, client_name, client_email, client_phone, guest_count, date_time, table_number, status, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'en_attente', ?)`,
        )
        .run(c, venue.id, data.client_name, data.client_email, data.client_phone, data.guest_count, data.date_time, data.table_number, data.notes),
    );

    logActivity(venue.id, `Nouvelle réservation : ${data.client_name}`, `${data.guest_count} couverts le ${data.date_time} (${code})`);
    res.status(201).json({ success: true, code, message: 'Réservation enregistrée' });
  });

  router.post('/privatizations', formLimiter, (req, res) => {
    const b = req.body || {};
    const venue = requireVenue(db, b.venue_id);
    const data = {
      client_name: v.text(b.client_name, { field: 'Le nom', max: 80, required: true }),
      client_email: v.email(b.client_email),
      client_phone: v.phone(b.client_phone),
      guest_count: v.int(b.guest_count, { field: 'Le nombre de convives', min: 2, max: 500 }),
      desired_date: v.date(b.desired_date, 'La date souhaitée'),
      event_type: v.oneOf(b.event_type, EVENT_TYPES, "Le type d'événement"),
      notes: v.text(b.notes, { field: 'La remarque', max: 1000 }),
    };
    if (data.desired_date < localDate(0)) throw new v.HttpError(400, 'La date choisie est déjà passée');

    const code = insertWithCode('PRIV', (c) =>
      db
        .prepare(
          `INSERT INTO privatizations (code, venue_id, client_name, client_email, client_phone, guest_count, desired_date, event_type, status, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'nouveau', ?)`,
        )
        .run(c, venue.id, data.client_name, data.client_email, data.client_phone, data.guest_count, data.desired_date, data.event_type, data.notes),
    );

    logActivity(venue.id, `Demande de privatisation : ${data.client_name}`, `${data.event_type}, ${data.guest_count} pers., le ${data.desired_date}`);
    res.status(201).json({ success: true, code, message: 'Demande envoyée' });
  });

  router.post('/service-calls', callLimiter, (req, res) => {
    const b = req.body || {};
    const venue = requireVenue(db, b.venue_id);
    const table = v.int(b.table_number, { field: 'Le numéro de table', min: 1, max: 99 });
    const type = v.oneOf(b.call_type || 'serveur', CALL_TYPES, "Le type d'appel");

    // Un client qui appuie deux fois ne crée pas deux alertes.
    const existing = db
      .prepare(
        `SELECT id FROM service_calls
         WHERE venue_id = ? AND table_number = ? AND call_type = ? AND status != 'resolu'
           AND created_at > datetime('now', '-10 minutes')`,
      )
      .get(venue.id, table, type);
    if (existing) return res.json({ success: true, id: existing.id, message: "Demande déjà transmise à l'équipe" });

    const result = db
      .prepare("INSERT INTO service_calls (venue_id, table_number, call_type, status) VALUES (?, ?, ?, 'en_attente')")
      .run(venue.id, table, type);
    logActivity(venue.id, `Table ${table} : ${CALL_LABELS[type]}`, 'Appel depuis le QR code de la table');
    res.status(201).json({ success: true, id: Number(result.lastInsertRowid), message: "Demande transmise à l'équipe" });
  });

  return router;
};

module.exports.EVENT_TYPES = EVENT_TYPES;
