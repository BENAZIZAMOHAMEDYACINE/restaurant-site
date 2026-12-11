const { DatabaseSync } = require('node:sqlite');
const path = require('node:path');

const fs = require('node:fs');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, 'restaurant.db');
const db = new DatabaseSync(DB_PATH);

// Enable WAL mode and foreign keys for high performance and durability
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

function initDatabase() {
  // 1. Venues table
  db.exec(`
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
  `);

  // 2. Menu Items table
  db.exec(`
    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      venue_id TEXT NOT NULL,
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
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
    );
  `);

  // 3. Reservations table
  db.exec(`
    CREATE TABLE IF NOT EXISTS reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      venue_id TEXT NOT NULL,
      client_name TEXT NOT NULL,
      client_email TEXT NOT NULL,
      client_phone TEXT,
      guest_count INTEGER NOT NULL DEFAULT 2,
      date_time TEXT NOT NULL,
      table_number TEXT DEFAULT 'Non assignée',
      status TEXT NOT NULL DEFAULT 'en_attente', -- en_attente, confirme, installe, termine, annule
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
    );
  `);

  // 4. Privatization requests (Devis)
  db.exec(`
    CREATE TABLE IF NOT EXISTS privatizations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      venue_id TEXT NOT NULL,
      client_name TEXT NOT NULL,
      client_email TEXT NOT NULL,
      client_phone TEXT,
      guest_count INTEGER NOT NULL,
      desired_date TEXT NOT NULL,
      event_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'nouveau', -- nouveau, devis_envoye, confirme, refuse
      estimated_budget TEXT,
      notes TEXT DEFAULT '',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
    );
  `);

  // 5. Service Calls / Appels tables en direct (depuis QR code)
  db.exec(`
    CREATE TABLE IF NOT EXISTS service_calls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      venue_id TEXT NOT NULL,
      table_number INTEGER NOT NULL,
      call_type TEXT NOT NULL, -- serveur, addition, eau, autre
      status TEXT NOT NULL DEFAULT 'en_attente', -- en_attente, pris_en_charge, resolu
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      resolved_at TEXT,
      FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
    );
  `);

  // 6. FAQs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS faqs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      venue_id TEXT NOT NULL,
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      category TEXT NOT NULL,
      display_order INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE CASCADE
    );
  `);

  // 7. Activity Logs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      venue_id TEXT,
      action TEXT NOT NULL,
      details TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
  `);

  seedInitialData();
}

function seedInitialData() {
  const count = db.prepare('SELECT COUNT(*) as c FROM venues').get().c;
  if (count > 0) return; // Already seeded

  console.log('[DB] Seeding database with venues, menus, FAQs and realistic demo records...');

  const U = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=75`;

  // Insert Venues
  const insertVenue = db.prepare(`
    INSERT INTO venues (id, name, city, address, tel, tel_show, whatsapp, wifi_network, wifi_pass, manager_name, emergency_tel, service_note, hours_json, amenities_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertVenue.run(
    'cafe',
    'Kiln & Co.',
    'Paris 11e',
    '14 rue des Rosiers, 75011 Paris',
    '+33142000000',
    '01 42 00 00 00',
    '+33612345678',
    'Kiln-Guest-Fibre',
    'cardamome2026',
    'Alexandre (Gérant)',
    '06 12 34 56 78',
    "Torréfaction fraîche du lundi : Guji Éthiopie à l'honneur. Penser à proposer le lait d'avoine sans supplément.",
    JSON.stringify([["Lun – Ven", "7h30 – 17h"], ["Sam – Dim", "9h – 18h"]]),
    JSON.stringify([
      { title: "Wi-Fi Fibre 1 Gb/s", desc: "Prises disponibles en semaine", icon: "wifi" },
      { title: "Lait d'avoine offert", desc: "Minor Figures sans surcoût", icon: "leaf" },
      { title: "Sans réservation", desc: "Accueil continu selon places", icon: "cal" },
      { title: "Chiens bienvenus", desc: "Gamelle d'eau fraîche offerte", icon: "heart" },
      { title: "Titres-restaurant", desc: "Swile, Edenred, Apple Pay", icon: "card" }
    ])
  );

  insertVenue.run(
    'restaurant',
    'Maison Aubrac',
    'Lyon 2e',
    '6 rue Mercière, 69002 Lyon',
    '+33478000000',
    '04 78 00 00 00',
    '+33687654321',
    'Aubrac-Invites',
    'braises2026',
    'Clothilde (Maître d\'hôtel)',
    '06 87 65 43 21',
    "Service du soir complet à 20h30. Côte de bœuf maturée 45 jours limitée à 8 pièces ce soir.",
    JSON.stringify([["Mar – Sam", "19h – 23h"], ["Dimanche midi", "12h – 15h"]]),
    JSON.stringify([
      { title: "Cuisson braises & sarments", desc: "Saveur fumée authentique", icon: "fire" },
      { title: "Accessible PMR", desc: "Salle de plain-pied adaptée", icon: "check" },
      { title: "Vins vivants & nature", desc: "Plus de 900 références en cave", icon: "glass" },
      { title: "Privatisations possibles", desc: "Dès 15 jusqu'à 40 personnes", icon: "users" },
      { title: "Climatisation douce", desc: "Confort thermique été comme hiver", icon: "sun" }
    ])
  );

  // Insert Menu Items
  const insertItem = db.prepare(`
    INSERT INTO menu_items (venue_id, category, name, description, price, is_veg, is_gluten_free, is_homemade, img, allergens_json, is_sold_out, display_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  // Café Items
  const cafeMenu = [
    // Cafés
    ['cafe', 'Cafés', 'Espresso', 'Double shot, mélange maison aux notes de cacao et noisette', '2,80', 1, 1, 0, U('photo-1510591509098-f4fdc6d0ff04'), ['Sans allergène majeur'], 0, 1],
    ['cafe', 'Cafés', 'Flat white', 'Deux shots d\'espresso, lait soyeux micro-moussé', '3,80', 1, 1, 0, U('photo-1577968897966-3d4325b36b61'), ['Lactose (option avoine sans allergène)'], 0, 2],
    ['cafe', 'Cafés', 'Filtre V60', 'Extraction douce du jour : Éthiopie Guji lavé aux arômes floraux', '3,20', 1, 1, 0, U('photo-1514432324607-a09d9b4aefdd'), ['Sans allergène majeur'], 0, 3],
    ['cafe', 'Cafés', 'Cold brew', 'Infusé à froid pendant 18 heures, servi sur glace limpide', '4,20', 1, 1, 0, U('photo-1517701550927-30cf4ba1dba5'), ['Sans allergène majeur'], 0, 4],
    // Pâtisseries
    ['cafe', 'Pâtisseries', 'Chignon cardamome', 'Pâte briochée suédoise pétrie à 5h, dorée et sucrée à la cardamome', '3,50', 1, 0, 1, U('photo-1509440159596-0249088772ff'), ['Gluten (blé)', 'Lactose', 'Œufs'], 0, 5],
    ['cafe', 'Pâtisseries', 'Cookie beurre noisette', 'Chocolat noir 70%, fleur de sel de Guérande, cœur moelleux', '2,80', 1, 0, 1, U('photo-1499636136210-6f4ee915583e'), ['Gluten (blé)', 'Lactose', 'Œufs', 'Traces de fruits à coque'], 0, 6],
    ['cafe', 'Pâtisseries', 'Croissant amande', 'Pâte feuilletée pur beurre AOP, crème d\'amandes maison', '3,60', 1, 0, 1, U('photo-1555507036-ab1f4038808a'), ['Gluten', 'Lactose', 'Fruits à coque (amandes)', 'Œufs'], 0, 7],
    ['cafe', 'Pâtisseries', 'Granola maison', 'Flocons d\'avoine torréfiés au miel, yaourt fermier, fruits frais', '6,50', 1, 0, 1, U('photo-1511690656952-34342bb7c2f2'), ['Lactose', 'Avoine', 'Graines de sésame'], 0, 8],
    // Grains
    ['cafe', 'Grains', 'Guji, Éthiopie (250g)', 'Notes de pêche blanche, jasmin et thé noir bergamote', '14,00', 1, 1, 0, U('photo-1447933601403-0c6688de566e'), ['100% café Arabica'], 0, 9],
    ['cafe', 'Grains', 'Huila, Colombie (250g)', 'Notes gourmandes de cacao pur, pomme rouge et mélasse', '13,00', 1, 1, 0, U('photo-1518832553480-cd0e625ed3e6'), ['100% café Arabica'], 0, 10],
    ['cafe', 'Grains', 'Mélange maison (250g)', 'Noisette toastée, caramel au beurre salé et rondeur', '12,00', 1, 1, 0, U('photo-1587734195503-904fca47e0e9'), ['100% café Arabica'], 0, 11],
  ];

  for (const item of cafeMenu) {
    insertItem.run(item[0], item[1], item[2], item[3], item[4], item[5], item[6], item[7], item[8], JSON.stringify(item[9]), item[10], item[11]);
  }

  // Restaurant Items
  const restoMenu = [
    // Entrées
    ['restaurant', 'Entrées', 'Poireaux brûlés', 'Cuits au cœur des braises, noisettes torréfiées et beurre noisette', '12,00', 1, 1, 1, U('photo-1540420773420-3366772f4999'), ['Fruits à coque (noisettes)', 'Lactose'], 0, 1],
    ['restaurant', 'Entrées', 'Tartare de bœuf', 'Bœuf d\'Aubrac au couteau, jaune d\'œuf confit fumé, pain de seigle croustillant', '16,00', 0, 0, 1, U('photo-1544025162-d76694265947'), ['Œufs', 'Gluten (seigle)', 'Moutarde'], 0, 2],
    ['restaurant', 'Entrées', 'Burrata crémeuse', 'Prunes rôties au feu de bois, huile infusée au thym sauvage', '14,00', 1, 1, 0, U('photo-1529042410759-befb1204b468'), ['Lactose'], 0, 3],
    // Plats
    ['restaurant', 'Plats', 'Côte de bœuf d\'Aubrac', 'Maturation 45 jours, saisie aux sarments, jus réduit à la moelle (pour deux)', '78,00', 0, 1, 1, U('photo-1558030006-450675393462'), ['Céleri (jus)', 'Sans gluten'], 0, 4],
    ['restaurant', 'Plats', 'Poisson entier de ligne', 'Fenouil sauvage braisé, citron brûlé, jus court aux herbes', '34,00', 0, 1, 1, U('photo-1519708227418-c8fd9a32b7a2'), ['Poisson', 'Sans gluten'], 0, 5],
    ['restaurant', 'Plats', 'Riz sauvage aux champignons', 'Cèpes et morilles poêlés, parmesan affiné 24 mois', '26,00', 1, 1, 1, U('photo-1476124369491-e7addf5db371'), ['Lactose', 'Sans gluten'], 0, 6],
    // Desserts
    ['restaurant', 'Desserts', 'Cheesecake brûlé', 'Texture fondante, croûte caramélisée, caramel au beurre salé', '10,00', 1, 0, 1, U('photo-1533134242443-d4fd215305ad'), ['Lactose', 'Gluten', 'Œufs'], 0, 7],
    ['restaurant', 'Desserts', 'Ganache chocolat noir', 'Chocolat grand cru 75%, filet d\'huile d\'olive fruitée, fleur de sel', '10,00', 1, 1, 1, U('photo-1606313564200-e75d5e30476c'), ['Lactose', 'Sans gluten'], 0, 8],
    ['restaurant', 'Desserts', 'Poire pochée au foin', 'Sirop à la vanille bourbon, glace fermière infusée au foin d\'Aubrac', '9,00', 1, 1, 1, U('photo-1568571780765-9276ac8b75a2'), ['Lactose', 'Sans gluten'], 0, 9],
  ];

  for (const item of restoMenu) {
    insertItem.run(item[0], item[1], item[2], item[3], item[4], item[5], item[6], item[7], item[8], JSON.stringify(item[9]), item[10], item[11]);
  }

  // Insert FAQs
  const insertFaq = db.prepare(`
    INSERT INTO faqs (venue_id, question, answer, category, display_order)
    VALUES (?, ?, ?, ?, ?)
  `);

  const cafeFaqs = [
    ['cafe', 'Peut-on venir travailler avec son ordinateur portable ?', 'Oui, avec grand plaisir en semaine avant 12h et après 14h30. Pour préserver la convivialité du lieu pendant les rushs du midi (12h-14h30) et les week-ends entiers, les ordinateurs portables ne sont pas autorisés sur les tables principales.', 'Travail & Wifi', 1],
    ['cafe', 'Proposez-vous des alternatives végétales pour les cafés ?', 'Absolument ! Nous proposons le lait d\'avoine bio Minor Figures, conçu spécialement pour l\'émulsion barista. Il est disponible sur l\'ensemble de notre carte (latte, cappuccino, flat white) sans aucun supplément tarifaire.', 'Régimes & Boissons', 2],
    ['cafe', 'Pouvez-vous moudre les paquets de grains achetés sur place ?', 'Oui, gratuitement et immédiatement. Précisez simplement votre méthode d\'extraction (machine expresso manuelle, V60, cafetière à piston French Press, moka italienne ou filtre traditionnel) pour que nous réglions notre moulin de compétition à la granulométrie exacte.', 'Boutique & Café', 3],
    ['cafe', 'Faut-il réserver pour boire un café ou prendre le petit-déjeuner ?', 'Non, Kiln & Co. fonctionne sans réservation. Venez quand vous le souhaitez ! S\'il y a une courte attente le week-end, le turnover est rapide et notre équipe vous trouve une place en moins de 10 minutes.', 'Accueil & Horaires', 4],
    ['cafe', 'Les chiens et animaux de compagnie sont-ils acceptés ?', 'Oui, les chiens calmes et tenus en laisse sont les bienvenus en terrasse comme en salle intérieure. Une gamelle d\'eau fraîche est toujours à leur disposition à l\'entrée !', 'Accueil', 5],
    ['cafe', 'Quels sont les moyens de paiement acceptés ?', 'Nous acceptons les cartes bancaires (Visa, Mastercard, American Express), Apple Pay, Google Pay, les cartes titres-restaurant dématérialisées (Swile, Edenred, Bimpli, Pluxee) ainsi que les espèces.', 'Paiement', 6]
  ];

  for (const faq of cafeFaqs) {
    insertFaq.run(faq[0], faq[1], faq[2], faq[3], faq[4]);
  }

  const restoFaqs = [
    ['restaurant', 'Jusqu\'à quelle heure conservez-vous la table en cas de retard ?', 'Nous garantissons votre table pendant 15 minutes au-delà de l\'heure réservée. En cas d\'imprévu ou de retard, merci de nous adresser un SMS ou message WhatsApp direct afin que nous maintenions votre table sans stress.', 'Réservations', 1],
    ['restaurant', 'Puis-je venir si je ne mange pas de viande rouge ?', 'Tout à fait ! Bien que nous célébrions la viande d\'Aubrac au feu de bois, notre carte comprend toujours des entrées végétariennes (comme nos poireaux brûlés aux noisettes), un poisson entier cuit sur la braise, ainsi qu\'un plat végétarien mijoté.', 'Régimes & Carte', 2],
    ['restaurant', 'Peut-on apporter sa propre bouteille de vin (droit de bouchon) ?', 'Oui, nous appliquons un droit de bouchon de 18 € par flacon (75cl) pour les bouteilles de votre cave qui ne sont pas référencées sur notre carte. Pensez à nous en avertir lors de la confirmation de votre réservation.', 'Vins & Cave', 3],
    ['restaurant', 'Comment organiser une privatisation ou un repas de groupe ?', 'Nous privatisons l\'ensemble de notre salle (jusqu\'à 40 convives) pour vos dîners professionnels, anniversaires ou mariages intimes. Le chef compose un menu dégustation en 4 ou 5 temps avec accords mets & vins.', 'Privatisation', 4],
    ['restaurant', 'Où se garer facilement à proximité de la rue Mercière ?', 'Le restaurant est situé en rue piétonne. Nous vous recommandons le Parking Saint-Antoine (à 3 minutes à pied le long de la Saône) ou le Parking Célestins (à 5 minutes à pied).', 'Accès & Parking', 5],
    ['restaurant', 'Y a-t-il un code vestimentaire (dress code) particulier ?', 'Aucun ! Maison Aubrac est un bistrot vivant, élégant mais décontracté. Venez comme vous êtes pour partager un bon moment autour du feu.', 'Accueil', 6]
  ];

  for (const faq of restoFaqs) {
    insertFaq.run(faq[0], faq[1], faq[2], faq[3], faq[4]);
  }

  // Insert initial realistic demo reservations
  const insertRes = db.prepare(`
    INSERT INTO reservations (code, venue_id, client_name, client_email, client_phone, guest_count, date_time, table_number, status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertRes.run('RES-901', 'restaurant', 'Jean-Christophe Bernard', 'jc.bernard@example.com', '06 11 22 33 44', 4, '2026-11-20 20:00', 'Table 4', 'confirme', 'Fête d\'anniversaire - Prévoir table au calme vers la verrière');
  insertRes.run('RES-902', 'restaurant', 'Élodie Fontaine', 'elodie.f@example.com', '06 55 44 33 22', 2, '2026-11-20 20:30', 'Table 2', 'en_attente', 'Une personne végétarienne');
  insertRes.run('RES-903', 'restaurant', 'Marc Vaudois', 'marc.vaudois@tech.fr', '06 99 88 77 66', 6, '2026-11-20 21:00', 'Table 8', 'confirme', 'Dîner d\'équipe d\'entreprise');
  insertRes.run('RES-904', 'cafe', 'Sophie Moreau', 'sophie.m@gmail.com', '06 12 34 56 78', 2, '2026-11-20 10:30', 'Table 3', 'confirme', 'Atelier dégustation café filtre');
  insertRes.run('RES-905', 'restaurant', 'Antoine Mercier', 'antoine.mercier@orange.fr', '06 43 21 09 87', 2, '2026-11-21 19:30', 'Non assignée', 'en_attente', 'Demande de table près de la cheminée');

  // Insert initial privatization requests
  const insertPriv = db.prepare(`
    INSERT INTO privatizations (code, venue_id, client_name, client_email, client_phone, guest_count, desired_date, event_type, status, estimated_budget, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertPriv.run('PRIV-101', 'restaurant', 'Cabinet d\'Avocats Valmy', 'contact@valmy-avocats.fr', '04 78 12 34 56', 28, '2026-12-18', 'Repas d\'entreprise', 'devis_envoye', '3 200 €', 'Dîner de fin d\'année avec accord mets & vins du chef');
  insertPriv.run('PRIV-102', 'cafe', 'Camille Rochefort', 'camille.rochefort@studio.com', '06 77 88 99 00', 16, '2026-12-05', 'Cocktail dînatoire', 'nouveau', '1 400 €', 'Lancement de livre d\'art avec service de café de spécialité et mignardises');

  // Insert sample live service calls
  const insertCall = db.prepare(`
    INSERT INTO service_calls (venue_id, table_number, call_type, status, created_at)
    VALUES (?, ?, ?, ?, datetime('now', '-5 minutes'))
  `);
  insertCall.run('restaurant', 4, 'addition', 'en_attente');
  insertCall.run('restaurant', 2, 'serveur', 'pris_en_charge');

  // Initial Activity Log
  const log = db.prepare('INSERT INTO activity_logs (venue_id, action, details) VALUES (?, ?, ?)');
  log.run('restaurant', 'Initialisation système', 'Base de données SQLite démarrée et prête pour le service.');
  log.run('cafe', 'Initialisation système', 'Carte et configuration barista synchronisées.');

  console.log('[DB] Seeding completed successfully!');
}

initDatabase();

module.exports = { db };
