const express = require('express');
const path = require('node:path');
const { db } = require('./database.js');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Helper to log activities
function logActivity(venueId, action, details = '') {
  try {
    const stmt = db.prepare('INSERT INTO activity_logs (venue_id, action, details) VALUES (?, ?, ?)');
    stmt.run(venueId || null, action, details);
  } catch (err) {
    console.error('[Activity Log Error]:', err);
  }
}

// ==========================================
// 1. VENUES & SETTINGS ENDPOINTS
// ==========================================

app.get('/api/venues', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM venues').all();
    const venues = rows.map((v) => ({
      ...v,
      hours: v.hours_json ? JSON.parse(v.hours_json) : [],
      amenities: v.amenities_json ? JSON.parse(v.amenities_json) : []
    }));
    res.json(venues);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/venues/:id', (req, res) => {
  try {
    const v = db.prepare('SELECT * FROM venues WHERE id = ?').get(req.params.id);
    if (!v) return res.status(404).json({ error: 'Venue not found' });
    res.json({
      ...v,
      hours: v.hours_json ? JSON.parse(v.hours_json) : [],
      amenities: v.amenities_json ? JSON.parse(v.amenities_json) : []
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/venues/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { service_note, wifi_network, wifi_pass, manager_name, emergency_tel, tel, tel_show, whatsapp } = req.body;

    const current = db.prepare('SELECT * FROM venues WHERE id = ?').get(id);
    if (!current) return res.status(404).json({ error: 'Venue not found' });

    const updated = {
      service_note: service_note !== undefined ? service_note : current.service_note,
      wifi_network: wifi_network !== undefined ? wifi_network : current.wifi_network,
      wifi_pass: wifi_pass !== undefined ? wifi_pass : current.wifi_pass,
      manager_name: manager_name !== undefined ? manager_name : current.manager_name,
      emergency_tel: emergency_tel !== undefined ? emergency_tel : current.emergency_tel,
      tel: tel !== undefined ? tel : current.tel,
      tel_show: tel_show !== undefined ? tel_show : current.tel_show,
      whatsapp: whatsapp !== undefined ? whatsapp : current.whatsapp,
    };

    const stmt = db.prepare(`
      UPDATE venues 
      SET service_note = ?, wifi_network = ?, wifi_pass = ?, manager_name = ?, emergency_tel = ?, tel = ?, tel_show = ?, whatsapp = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `);
    stmt.run(
      updated.service_note,
      updated.wifi_network,
      updated.wifi_pass,
      updated.manager_name,
      updated.emergency_tel,
      updated.tel,
      updated.tel_show,
      updated.whatsapp,
      id
    );

    logActivity(id, 'Paramètres mis à jour', `Mise à jour des informations pour ${current.name}`);
    res.json({ success: true, venue: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. MENU & STOCK MANAGEMENT (INSTANT 86)
// ==========================================

app.get('/api/menu/:venue_id', (req, res) => {
  try {
    const items = db.prepare('SELECT * FROM menu_items WHERE venue_id = ? ORDER BY category, display_order, id').all(req.params.venue_id);
    const parsed = items.map((x) => ({
      ...x,
      is_veg: Boolean(x.is_veg),
      is_gluten_free: Boolean(x.is_gluten_free),
      is_homemade: Boolean(x.is_homemade),
      is_sold_out: Boolean(x.is_sold_out),
      allergens: x.allergens_json ? JSON.parse(x.allergens_json) : []
    }));

    // Also group by categories for convenience
    const categorized = {};
    for (const item of parsed) {
      if (!categorized[item.category]) categorized[item.category] = [];
      categorized[item.category].push(item);
    }

    res.json({ items: parsed, categorized });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle stock / sold-out status (Instant 86)
app.post('/api/menu/:venue_id/toggle-stock/:id', (req, res) => {
  try {
    const item = db.prepare('SELECT * FROM menu_items WHERE id = ? AND venue_id = ?').get(req.params.id, req.params.venue_id);
    if (!item) return res.status(404).json({ error: 'Item not found' });

    const newSoldOut = item.is_sold_out ? 0 : 1;
    db.prepare('UPDATE menu_items SET is_sold_out = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(newSoldOut, item.id);

    const actionText = newSoldOut ? `Rupture de stock : ${item.name}` : `Remise en stock : ${item.name}`;
    logActivity(req.params.venue_id, actionText, `Catégorie: ${item.category}`);

    res.json({
      success: true,
      id: item.id,
      name: item.name,
      is_sold_out: Boolean(newSoldOut)
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add new dish
app.post('/api/menu/:venue_id/item', (req, res) => {
  try {
    const { venue_id } = req.params;
    const { category, name, description, price, is_veg, is_gluten_free, is_homemade, img, allergens } = req.body;

    if (!category || !name || !price) {
      return res.status(400).json({ error: 'Le nom, la catégorie et le prix sont obligatoires' });
    }

    const stmt = db.prepare(`
      INSERT INTO menu_items (venue_id, category, name, description, price, is_veg, is_gluten_free, is_homemade, img, allergens_json, is_sold_out)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `);

    const result = stmt.run(
      venue_id,
      category,
      name,
      description || '',
      price,
      is_veg ? 1 : 0,
      is_gluten_free ? 1 : 0,
      is_homemade ? 1 : 0,
      img || null,
      JSON.stringify(allergens || [])
    );

    logActivity(venue_id, `Nouveau plat ajouté : ${name}`, `Catégorie: ${category} · ${price} €`);
    res.status(201).json({ success: true, id: result.lastInsertRowid });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update dish
app.put('/api/menu/:venue_id/item/:id', (req, res) => {
  try {
    const { id, venue_id } = req.params;
    const { category, name, description, price, is_veg, is_gluten_free, is_homemade, img, allergens } = req.body;

    const stmt = db.prepare(`
      UPDATE menu_items
      SET category = ?, name = ?, description = ?, price = ?, is_veg = ?, is_gluten_free = ?, is_homemade = ?, img = ?, allergens_json = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ? AND venue_id = ?
    `);

    stmt.run(
      category,
      name,
      description || '',
      price,
      is_veg ? 1 : 0,
      is_gluten_free ? 1 : 0,
      is_homemade ? 1 : 0,
      img || null,
      JSON.stringify(allergens || []),
      id,
      venue_id
    );

    logActivity(venue_id, `Plat modifié : ${name}`, `Mise à jour des informations et du tarif (${price} €)`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete dish
app.delete('/api/menu/:venue_id/item/:id', (req, res) => {
  try {
    const { id, venue_id } = req.params;
    const item = db.prepare('SELECT name FROM menu_items WHERE id = ? AND venue_id = ?').get(id, venue_id);
    if (!item) return res.status(404).json({ error: 'Item not found' });

    db.prepare('DELETE FROM menu_items WHERE id = ? AND venue_id = ?').run(id, venue_id);
    logActivity(venue_id, `Plat supprimé : ${item.name}`, 'Suppression définitive du menu');

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. RESERVATIONS ENDPOINTS
// ==========================================

app.get('/api/reservations', (req, res) => {
  try {
    const { venue_id, status, date } = req.query;
    let query = 'SELECT * FROM reservations WHERE 1=1';
    const params = [];

    if (venue_id) {
      query += ' AND venue_id = ?';
      params.push(venue_id);
    }
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    if (date) {
      query += ' AND date_time LIKE ?';
      params.push(`${date}%`);
    }

    query += ' ORDER BY date_time ASC, id DESC';
    const list = db.prepare(query).all(...params);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/reservations', (req, res) => {
  try {
    const { venue_id, client_name, client_email, client_phone, guest_count, date_time, notes, table_number } = req.body;

    if (!client_name || !client_email || !date_time) {
      return res.status(400).json({ error: 'Nom, e-mail et date/heure sont obligatoires' });
    }

    const code = `RES-${Math.floor(1000 + Math.random() * 9000)}`;
    const venue = venue_id || 'restaurant';

    const stmt = db.prepare(`
      INSERT INTO reservations (code, venue_id, client_name, client_email, client_phone, guest_count, date_time, table_number, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'en_attente', ?)
    `);

    stmt.run(
      code,
      venue,
      client_name,
      client_email,
      client_phone || '',
      parseInt(guest_count, 10) || 2,
      date_time,
      table_number || 'Non assignée',
      notes || ''
    );

    logActivity(venue, `Nouvelle réservation : ${client_name}`, `${guest_count || 2} couverts pour le ${date_time} (Code: ${code})`);
    res.status(201).json({ success: true, code, message: 'Réservation enregistrée avec succès' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update status
app.patch('/api/reservations/:id/status', (req, res) => {
  try {
    const { status } = req.body;
    const { id } = req.params;

    const resv = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id);
    if (!resv) return res.status(404).json({ error: 'Reservation not found' });

    db.prepare('UPDATE reservations SET status = ? WHERE id = ?').run(status, id);

    const statusLabels = {
      confirme: 'Confirmée',
      installe: 'Client installé en salle',
      termine: 'Service terminé',
      annule: 'Annulée'
    };
    logActivity(resv.venue_id, `Statut réservation : ${resv.client_name} -> ${statusLabels[status] || status}`, `Code: ${resv.code}`);

    res.json({ success: true, status });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Assign table
app.patch('/api/reservations/:id/table', (req, res) => {
  try {
    const { table_number } = req.body;
    const { id } = req.params;

    const resv = db.prepare('SELECT * FROM reservations WHERE id = ?').get(id);
    if (!resv) return res.status(404).json({ error: 'Reservation not found' });

    db.prepare('UPDATE reservations SET table_number = ? WHERE id = ?').run(table_number, id);
    logActivity(resv.venue_id, `Table assignée : ${resv.client_name} -> ${table_number}`, `Code: ${resv.code}`);

    res.json({ success: true, table_number });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete reservation
app.delete('/api/reservations/:id', (req, res) => {
  try {
    const { id } = req.params;
    db.prepare('DELETE FROM reservations WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. PRIVATIZATION INQUIRIES ENDPOINTS
// ==========================================

app.get('/api/privatizations', (req, res) => {
  try {
    const { venue_id } = req.query;
    let query = 'SELECT * FROM privatizations';
    const params = [];
    if (venue_id) {
      query += ' WHERE venue_id = ?';
      params.push(venue_id);
    }
    query += ' ORDER BY id DESC';
    const list = db.prepare(query).all(...params);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/privatizations', (req, res) => {
  try {
    const { venue_id, client_name, client_email, client_phone, guest_count, desired_date, event_type, notes } = req.body;

    if (!client_name || !client_email || !desired_date || !event_type) {
      return res.status(400).json({ error: 'Tous les champs requis doivent être remplis' });
    }

    const code = `PRIV-${Math.floor(100 + Math.random() * 900)}`;
    const venue = venue_id || 'restaurant';

    const stmt = db.prepare(`
      INSERT INTO privatizations (code, venue_id, client_name, client_email, client_phone, guest_count, desired_date, event_type, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'nouveau', ?)
    `);

    stmt.run(
      code,
      venue,
      client_name,
      client_email,
      client_phone || '',
      parseInt(guest_count, 10) || 15,
      desired_date,
      event_type,
      notes || ''
    );

    logActivity(venue, `Demande de privatisation : ${client_name}`, `${event_type} (${guest_count} pers.) pour le ${desired_date}`);
    res.status(201).json({ success: true, code, message: 'Demande de privatisation envoyée avec succès' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/privatizations/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { status, estimated_budget, notes } = req.body;

    const priv = db.prepare('SELECT * FROM privatizations WHERE id = ?').get(id);
    if (!priv) return res.status(404).json({ error: 'Inquiry not found' });

    db.prepare(`
      UPDATE privatizations 
      SET status = COALESCE(?, status), estimated_budget = COALESCE(?, estimated_budget), notes = COALESCE(?, notes)
      WHERE id = ?
    `).run(status, estimated_budget, notes, id);

    logActivity(priv.venue_id, `Privatisation mise à jour : ${priv.client_name}`, `Statut: ${status || priv.status}`);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 5. LIVE SERVICE CALLS (TABLES QR ALERT)
// ==========================================

app.get('/api/service-calls', (req, res) => {
  try {
    const { venue_id } = req.query;
    let query = "SELECT * FROM service_calls WHERE status != 'resolu' OR created_at > datetime('now', '-2 hours')";
    const params = [];
    if (venue_id) {
      query += ' AND venue_id = ?';
      params.push(venue_id);
    }
    query += ' ORDER BY id DESC';
    const list = db.prepare(query).all(...params);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/service-calls', (req, res) => {
  try {
    const { venue_id, table_number, call_type } = req.body;
    if (!table_number) return res.status(400).json({ error: 'Numéro de table manquant' });

    const venue = venue_id || 'restaurant';
    const type = call_type || 'serveur';

    const stmt = db.prepare('INSERT INTO service_calls (venue_id, table_number, call_type, status) VALUES (?, ?, ?, ?)');
    const result = stmt.run(venue, parseInt(table_number, 10), type, 'en_attente');

    const typeLabels = {
      serveur: 'Appel serveur',
      addition: 'Demande d\'addition',
      eau: 'Carafe d\'eau demandée',
      autre: 'Demande client'
    };

    logActivity(venue, `🛎️ Table ${table_number} : ${typeLabels[type] || type}`, 'Appel client via QR Code en salle');
    res.status(201).json({ success: true, id: result.lastInsertRowid, message: 'Appel transmis à l\'équipe en salle !' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/service-calls/:id/resolve', (req, res) => {
  try {
    const { id } = req.params;
    const call = db.prepare('SELECT * FROM service_calls WHERE id = ?').get(id);
    if (!call) return res.status(404).json({ error: 'Call not found' });

    db.prepare("UPDATE service_calls SET status = 'resolu', resolved_at = CURRENT_TIMESTAMP WHERE id = ?").run(id);
    logActivity(call.venue_id, `Appel Table ${call.table_number} résolu`, 'Prise en charge validée par l\'équipe');

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 6. DASHBOARD & STATS OVERVIEW
// ==========================================

app.get('/api/stats/:venue_id', (req, res) => {
  try {
    const { venue_id } = req.params;

    // Covers & reservations today
    const resToday = db.prepare(`
      SELECT COUNT(*) as count, COALESCE(SUM(guest_count), 0) as covers
      FROM reservations
      WHERE venue_id = ? AND date_time LIKE date('now') || '%' AND status != 'annule'
    `).get(venue_id);

    // Pending reservations
    const pendingCount = db.prepare(`
      SELECT COUNT(*) as count FROM reservations WHERE venue_id = ? AND status = 'en_attente'
    `).get(venue_id).count;

    // Active table calls
    const activeCalls = db.prepare(`
      SELECT COUNT(*) as count FROM service_calls WHERE venue_id = ? AND status != 'resolu'
    `).get(venue_id).count;

    // Sold out items count
    const soldOutCount = db.prepare(`
      SELECT COUNT(*) as count FROM menu_items WHERE venue_id = ? AND is_sold_out = 1
    `).get(venue_id).count;

    // Total menu items
    const totalItems = db.prepare(`
      SELECT COUNT(*) as count FROM menu_items WHERE venue_id = ?
    `).get(venue_id).count;

    // Recent activity logs (last 10)
    const recentActivity = db.prepare(`
      SELECT * FROM activity_logs WHERE venue_id = ? OR venue_id IS NULL ORDER BY id DESC LIMIT 10
    `).all(venue_id);

    res.json({
      todayCovers: resToday.covers,
      todayReservations: resToday.count,
      pendingReservations: pendingCount,
      activeCalls,
      soldOutCount,
      totalItems,
      recentActivity
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 7. STATIC FILES & CLIENT/ADMIN ROUTING
// ==========================================

// Serve static directory
app.use(express.static(path.join(__dirname, '..', 'public')));

// Client-facing public site
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

// Admin & Staff Control Dashboard
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'admin.html'));
});

// Start the unified server
app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🚀 RESTAURANT & BACKOFFICE ENGINE IS LIVE ON PORT ${PORT}`);
  console.log(`👉 Client Website (Public)  : http://localhost:${PORT}/`);
  console.log(`👉 Staff Control (Backoffice): http://localhost:${PORT}/admin`);
  console.log(`👉 REST API Root             : http://localhost:${PORT}/api/venues`);
  console.log(`=======================================================`);
});
