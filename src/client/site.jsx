/**
 * Site public de l'établissement (React).
 * Compilé par `npm run build` vers public/assets/site.js.
 *
 * Pour adapter le site à un client : modifiez PRESETS ci-dessous
 * (textes, couleurs, photos, horaires) et passez DEMO_MODE à false.
 */
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import QRCode from "qrcode";

// En mode démo : sélecteur Café / Restaurant, aperçu des moteurs de réservation
// et générateur de QR code visibles. À passer à false pour un vrai client.
const DEMO_MODE = true;

const it = (n, d, p, v = false, g = false, h = false, img = null, allergens = []) => ({ n, d, p, v, g, h, img, allergens });
const U = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=75`;
const slot = (a, b) => [[a * 60, b * 60]];
const MAP = (a) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(a)}`;

const PRESETS = {
  "Café": {
    name: "Kiln & Co.", city: "Paris 11e", address: "14 rue des Rosiers, 75011 Paris", tel: "+33142000000", telShow: "01 42 00 00 00",
    whatsapp: "+33612345678",
    staffInfo: {
      wifiNetwork: "Kiln-Guest-Fibre",
      wifiPass: "cardamome2026",
      manager: "Alexandre (Gérant)",
      emergencyTel: "06 12 34 56 78",
      serviceNote: "Torréfaction fraîche du lundi : Guji Éthiopie à l'honneur. Penser à proposer le lait d'avoine sans supplément.",
    },
    palettes: {
      dark: { bg: "#17100c", ink: "#f6efe6", acc: "#d4f26a", onacc: "#17100c", soft: "#2a1d15", glow: "212,242,106" },
      light: { bg: "#faf6ef", ink: "#1f1610", acc: "#4d7c0f", onacc: "#ffffff", soft: "#efe6d8", glow: "132,204,22" },
    },
    hero: ["Vingt", "places", "et un", "torréfacteur."],
    sub: "Du café torréfié chaque lundi dans l'arrière-boutique. Venez pour un flat white, restez pour le chignon à la cardamome.",
    rating: ["4,9", "340+"],
    sched: { 0: slot(9, 18), 1: slot(7.5, 17), 2: slot(7.5, 17), 3: slot(7.5, 17), 4: slot(7.5, 17), 5: slot(7.5, 17), 6: slot(9, 18) },
    marquee: ["Flat white", "Chignon cardamome", "Éthiopie Guji", "Filtre à la demande", "Cortado avoine", "Cold brew", "Cookie beurre noisette"],
    stats: [[1200, "kg torréfiés chaque mois"], [20, "places, pas une de plus"], [7, "fermes visitées chaque année"]],
    featured: {
      title: "Spécialité maison",
      name: "Chignon à la cardamome & Flat White",
      img: U("photo-1509440159596-0249088772ff"),
    },
    amenities: [
      { title: "Wi-Fi Fibre 1 Gb/s", desc: "Prises disponibles en semaine", icon: "wifi" },
      { title: "Lait d'avoine offert", desc: "Minor Figures sans surcoût", icon: "leaf" },
      { title: "Sans réservation", desc: "Accueil continu selon places", icon: "cal" },
      { title: "Chiens bienvenus", desc: "Gamelle d'eau fraîche offerte", icon: "heart" },
      { title: "Titres-restaurant", desc: "Swile, Edenred, Apple Pay", icon: "card" },
    ],
    menuTitle: "Au comptoir",
    menu: {
      Cafés: [
        it("Espresso", "Double shot, mélange maison aux notes de cacao et noisette", "2,80", true, true, false, U("photo-1510591509098-f4fdc6d0ff04"), ["Sans allergène majeur"]),
        it("Flat white", "Deux shots d'espresso, lait soyeux micro-moussé", "3,80", true, true, false, U("photo-1577968897966-3d4325b36b61"), ["Lactose (option avoine sans allergène)"]),
        it("Filtre V60", "Extraction douce du jour : Éthiopie Guji lavé aux arômes floraux", "3,20", true, true, false, U("photo-1514432324607-a09d9b4aefdd"), ["Sans allergène majeur"]),
        it("Cold brew", "Infusé à froid pendant 18 heures, servi sur glace limpide", "4,20", true, true, false, U("photo-1517701550927-30cf4ba1dba5"), ["Sans allergène majeur"]),
      ],
      Pâtisseries: [
        it("Chignon cardamome", "Pâte briochée suédoise pétrie à 5h, dorée et sucrée à la cardamome", "3,50", true, false, true, U("photo-1509440159596-0249088772ff"), ["Gluten (blé)", "Lactose", "Œufs"]),
        it("Cookie beurre noisette", "Chocolat noir 70%, fleur de sel de Guérande, cœur moelleux", "2,80", true, false, true, U("photo-1499636136210-6f4ee915583e"), ["Gluten (blé)", "Lactose", "Œufs", "Traces de fruits à coque"]),
        it("Croissant amande", "Pâte feuilletée pur beurre AOP, crème d'amandes maison", "3,60", true, false, true, U("photo-1555507036-ab1f4038808a"), ["Gluten", "Lactose", "Fruits à coque (amandes)", "Œufs"]),
        it("Granola maison", "Flocons d'avoine torréfiés au miel, yaourt fermier, fruits frais", "6,50", true, false, true, U("photo-1511690656952-34342bb7c2f2"), ["Lactose", "Avoine", "Graines de sésame"]),
      ],
      Grains: [
        it("Guji, Éthiopie (250g)", "Notes de pêche blanche, jasmin et thé noir bergamote", "14,00", true, true, false, U("photo-1447933601403-0c6688de566e"), ["100% café Arabica"]),
        it("Huila, Colombie (250g)", "Notes gourmandes de cacao pur, pomme rouge et mélasse", "13,00", true, true, false, U("photo-1518832553480-cd0e625ed3e6"), ["100% café Arabica"]),
        it("Mélange maison (250g)", "Noisette toastée, caramel au beurre salé et rondeur", "12,00", true, true, false, U("photo-1587734195503-904fca47e0e9"), ["100% café Arabica"]),
      ],
    },
    faqs: [
      { q: "Peut-on venir travailler avec son ordinateur portable ?", a: "Oui, avec grand plaisir en semaine avant 12h et après 14h30. Pour préserver la convivialité du lieu pendant les rushs du midi (12h-14h30) et les week-ends entiers, les ordinateurs portables ne sont pas autorisés sur les tables principales.", cat: "Travail & Wifi" },
      { q: "Proposez-vous des alternatives végétales pour les cafés ?", a: "Absolument ! Nous proposons le lait d'avoine bio Minor Figures, conçu spécialement pour l'émulsion barista. Il est disponible sur l'ensemble de notre carte (latte, cappuccino, flat white) sans aucun supplément tarifaire.", cat: "Régimes & Boissons" },
      { q: "Pouvez-vous moudre les paquets de grains achetés sur place ?", a: "Oui, gratuitement et immédiatement. Précisez simplement votre méthode d'extraction (machine expresso manuelle, V60, cafetière à piston French Press, moka italienne ou filtre traditionnel) pour que nous réglions notre moulin de compétition à la granulométrie exacte.", cat: "Boutique & Café" },
      { q: "Faut-il réserver pour boire un café ou prendre le petit-déjeuner ?", a: "Non, Kiln & Co. fonctionne sans réservation. Venez quand vous le souhaitez ! S'il y a une courte attente le week-end, le turnover est rapide et notre équipe vous trouve une place en moins de 10 minutes.", cat: "Accueil & Horaires" },
      { q: "Les chiens et animaux de compagnie sont-ils acceptés ?", a: "Oui, les chiens calmes et tenus en laisse sont les bienvenus en terrasse comme en salle intérieure. Une gamelle d'eau fraîche est toujours à leur disposition à l'entrée !", cat: "Accueil" },
      { q: "Quels sont les moyens de paiement acceptés ?", a: "Nous acceptons les cartes bancaires (Visa, Mastercard, American Express), Apple Pay, Google Pay, les cartes titres-restaurant dématérialisées (Swile, Edenred, Bimpli, Pluxee) ainsi que les espèces.", cat: "Paiement" },
    ],
    process: {
      title: "Le lundi, on torréfie",
      text: "Faites défiler pour suivre la courbe de cuisson. Les grains verts entrent à 9h, montent en température et sortent au premier crack.",
      from: 180,
      to: 224,
      stages: ["Grains verts", "Jaunissement", "Premier crack", "Défournement"],
      img: U("photo-1501339847302-ac426a4a7cbb"),
      imgAlt: "Torréfaction artisanale dans notre tambour",
    },
    hours: [["Lun – Ven", "7h30 – 17h"], ["Sam – Dim", "9h – 18h"]],
    // Avis fictifs de démonstration : à remplacer par de vrais avis du client.
    reviews: [
      ["Léa M.", "Le meilleur flat white du onzième, et le chignon à la cardamome vaut le détour à lui seul. Équipe adorable.", "il y a 2 semaines"],
      ["Thomas R.", "Café de spécialité sans prétention. On sent que le torréfacteur connaît ses producteurs. Je repars toujours avec un paquet de grains.", "il y a un mois"],
      ["Camille D.", "Petit lieu lumineux, parfait pour travailler le matin. Le wifi marche et personne ne vous presse.", "il y a 3 semaines"],
      ["Julien P.", "Rapport qualité-prix imbattable. Le cold brew est une merveille en été.", "il y a 2 mois"],
    ],
    photos: [
      [U("photo-1495474472287-4d71bcdd2085"), "Un café latte fumant sur le comptoir en chêne"],
      [U("photo-1509042239860-f550ce710b93"), "Latte art délicat dans une tasse en céramique"],
      [U("photo-1555507036-ab1f4038808a"), "Viennoiseries croustillantes dorées du matin"],
      [U("photo-1447933601403-0c6688de566e"), "Grains de café de spécialité fraîchement torréfiés"],
      [U("photo-1559925393-8be0ec4767c8"), "Salle lumineuse du café et comptoir d'accueil"],
      [U("photo-1442512595331-e89e73853f31"), "Barista préparant une extraction filtre artisanale"],
      [U("photo-1501339847302-ac426a4a7cbb"), "Atelier de torréfaction en plein cœur de la boutique"],
      [U("photo-1554118811-1e0d58224f24"), "Coin banquette chaleureux baigné de lumière douce"],
      [U("photo-1517701550927-30cf4ba1dba5"), "Cold brew infusé 18 heures servi avec glaçons"],
    ],
    heroImg: U("photo-1559925393-8be0ec4767c8").replace("w=900", "w=1600"),
    privateImg: U("photo-1554118811-1e0d58224f24"),
    privateInfo: [["Capacité", "jusqu'à 20 personnes"], ["Formule", "ateliers et cocktails sur mesure"], ["Réponse", "sous 24 heures"]],
    privateAlt: "Espace convivial privatisable pour ateliers café & événements",
    booking: { provider: "interne", url: "" },
  },
  "Restaurant": {
    name: "Maison Aubrac", city: "Lyon 2e", address: "6 rue Mercière, 69002 Lyon", tel: "+33478000000", telShow: "04 78 00 00 00",
    whatsapp: "+33687654321",
    staffInfo: {
      wifiNetwork: "Aubrac-Invites",
      wifiPass: "braises2026",
      manager: "Clothilde (Maître d'hôtel)",
      emergencyTel: "06 87 65 43 21",
      serviceNote: "Service du soir complet à 20h30. Côte de bœuf maturée 45 jours limitée à 8 pièces ce soir.",
    },
    palettes: {
      dark: { bg: "#1d0f0c", ink: "#faeee0", acc: "#f08a4b", onacc: "#1d0f0c", soft: "#321a14", glow: "240,138,75" },
      light: { bg: "#fbf5ee", ink: "#26150f", acc: "#c2410c", onacc: "#ffffff", soft: "#f3e4d6", glow: "234,88,12" },
    },
    hero: ["Une", "longue", "table,", "feu de bois."],
    sub: "Une cuisine de saison sur les braises, une carte des vins courte et une salle de trente-deux couverts. Le menu du soir est à l'ardoise.",
    rating: ["4,9", "340+"],
    sched: { 0: slot(12, 15), 1: null, 2: slot(19, 23), 3: slot(19, 23), 4: slot(19, 23), 5: slot(19, 23), 6: slot(19, 23) },
    marquee: ["Bœuf d'Aubrac", "Poireaux brûlés", "Cheesecake brûlé", "Vins nature", "Beurre fumé", "Déjeuner du dimanche", "Privatisation"],
    stats: [[32, "couverts à une seule table"], [14, "producteurs à moins de 80 km"], [900, "bouteilles en cave"]],
    featured: {
      title: "À l'ardoise ce soir",
      name: "Côte de bœuf d'Aubrac au feu de bois",
      img: U("photo-1600891964092-4316c288032e"),
    },
    amenities: [
      { title: "Cuisson braises & sarments", desc: "Saveur fumée authentique", icon: "fire" },
      { title: "Accessible PMR", desc: "Salle de plain-pied adaptée", icon: "check" },
      { title: "Vins vivants & nature", desc: "Plus de 900 références en cave", icon: "glass" },
      { title: "Privatisations possibles", desc: "Dès 15 jusqu'à 40 personnes", icon: "users" },
      { title: "Climatisation douce", desc: "Confort thermique été comme hiver", icon: "sun" },
    ],
    menuTitle: "Ce soir",
    menu: {
      Entrées: [
        it("Poireaux brûlés", "Cuits au cœur des braises, noisettes torréfiées et beurre noisette", "12,00", true, true, true, U("photo-1540420773420-3366772f4999"), ["Fruits à coque (noisettes)", "Lactose"]),
        it("Tartare de bœuf", "Bœuf d'Aubrac au couteau, jaune d'œuf confit fumé, pain de seigle croustillant", "16,00", false, false, true, U("photo-1544025162-d76694265947"), ["Œufs", "Gluten (seigle)", "Moutarde"]),
        it("Burrata crémeuse", "Prunes rôties au feu de bois, huile infusée au thym sauvage", "14,00", true, true, false, U("photo-1529042410759-befb1204b468"), ["Lactose"]),
      ],
      Plats: [
        it("Côte de bœuf d'Aubrac", "Maturation 45 jours, saisie aux sarments, jus réduit à la moelle (pour deux)", "78,00", false, true, true, U("photo-1558030006-450675393462"), ["Céleri (jus)", "Sans gluten"]),
        it("Poisson entier de ligne", "Fenouil sauvage braisé, citron brûlé, jus court aux herbes", "34,00", false, true, true, U("photo-1519708227418-c8fd9a32b7a2"), ["Poisson", "Sans gluten"]),
        it("Riz sauvage aux champignons", "Cèpes et morilles poêlés, parmesan affiné 24 mois", "26,00", true, true, true, U("photo-1476124369491-e7addf5db371"), ["Lactose", "Sans gluten"]),
      ],
      Desserts: [
        it("Cheesecake brûlé", "Texture fondante, croûte caramélisée, caramel au beurre salé", "10,00", true, false, true, U("photo-1533134242443-d4fd215305ad"), ["Lactose", "Gluten", "Œufs"]),
        it("Ganache chocolat noir", "Chocolat grand cru 75%, filet d'huile d'olive fruitée, fleur de sel", "10,00", true, true, true, U("photo-1606313564200-e75d5e30476c"), ["Lactose", "Sans gluten"]),
        it("Poire pochée au foin", "Sirop à la vanille bourbon, glace fermière infusée au foin d'Aubrac", "9,00", true, true, true, U("photo-1568571780765-9276ac8b75a2"), ["Lactose", "Sans gluten"]),
      ],
    },
    faqs: [
      { q: "Jusqu'à quelle heure conservez-vous la table en cas de retard ?", a: "Nous garantissons votre table pendant 15 minutes au-delà de l'heure réservée. En cas d'imprévu ou de retard, merci de nous adresser un SMS ou message WhatsApp direct afin que nous maintenions votre table sans stress.", cat: "Réservations" },
      { q: "Puis-je venir si je ne mange pas de viande rouge ?", a: "Tout à fait ! Bien que nous célébrions la viande d'Aubrac au feu de bois, notre carte comprend toujours des entrées végétariennes (comme nos poireaux brûlés aux noisettes), un poisson entier cuit sur la braise, ainsi qu'un plat végétarien mijoté.", cat: "Régimes & Carte" },
      { q: "Peut-on apporter sa propre bouteille de vin (droit de bouchon) ?", a: "Oui, nous appliquons un droit de bouchon de 18 € par flacon (75cl) pour les bouteilles de votre cave qui ne sont pas référencées sur notre carte. Pensez à nous en avertir lors de la confirmation de votre réservation.", cat: "Vins & Cave" },
      { q: "Comment organiser une privatisation ou un repas de groupe ?", a: "Nous privatisons l'ensemble de notre salle (jusqu'à 40 convives) pour vos dîners professionnels, anniversaires ou mariages intimes. Le chef compose un menu dégustation en 4 ou 5 temps avec accords mets & vins.", cat: "Privatisation" },
      { q: "Où se garer facilement à proximité de la rue Mercière ?", a: "Le restaurant est situé en rue piétonne. Nous vous recommandons le Parking Saint-Antoine (à 3 minutes à pied le long de la Saône) ou le Parking Célestins (à 5 minutes à pied).", cat: "Accès & Parking" },
      { q: "Y a-t-il un code vestimentaire (dress code) particulier ?", a: "Aucun ! Maison Aubrac est un bistrot vivant, élégant mais décontracté. Venez comme vous êtes pour partager un bon moment autour du feu.", cat: "Accueil" },
    ],
    process: {
      title: "Le feu ne s'éteint jamais",
      text: "Faites défiler pour suivre les braises, de l'allumage au bois de hêtre à 15h jusqu'au premier service à 19h.",
      from: 120,
      to: 480,
      stages: ["Allumage", "Flammes vives", "Braises rouges", "Service du soir"],
      img: U("photo-1544025162-d76694265947"),
      imgAlt: "Braises ardentes et flammes vives sur le gril",
    },
    hours: [["Mar – Sam", "19h – 23h"], ["Dimanche midi", "12h – 15h"]],
    // Avis fictifs de démonstration : à remplacer par de vrais avis du client.
    reviews: [
      ["Sophie L.", "Une table où l'on a envie de rester. La côte de bœuf était cuite à la perfection et le service très attentionné.", "il y a 1 semaine"],
      ["Marc B.", "Cuisine sincère, produits superbes, carte des vins nature bien choisie. On reviendra pour un anniversaire.", "il y a 3 semaines"],
      ["Inès K.", "Nous avons privatisé la salle pour nos trente ans de mariage. Organisation parfaite du début à la fin.", "il y a 2 mois"],
      ["Paul V.", "Ambiance chaleureuse, odeur de feu de bois dès la porte. Le cheesecake brûlé est exceptionnel.", "il y a un mois"],
    ],
    photos: [
      [U("photo-1414235077428-338989a2e8c0"), "Plat dressé à l'assiette avec précision gastronomique"],
      [U("photo-1600891964092-4316c288032e"), "Pièce de bœuf grillée au feu de bois et croûte dorée"],
      [U("photo-1555396273-367ea4eb4db5"), "Salle chaleureuse du restaurant éclairée aux bougies"],
      [U("photo-1517248135467-4c7edcad34c4"), "Tables en bois massif dressées pour le service du soir"],
      [U("photo-1559339352-11d035aa65de"), "Cuisine ouverte et brigade en plein coup de feu"],
      [U("photo-1544025162-d76694265947"), "Viande saisie sur la grille ardente au feu de braise"],
      [U("photo-1510812431401-41d2bd2722f3"), "Flacons d'exception et carte des vins vivants en cave"],
      [U("photo-1533134242443-d4fd215305ad"), "Cheesecake brûlé au cœur crémeux et caramel chaud"],
      [U("photo-1529042410759-befb1204b468"), "Burrata fraîche fondante aux prunes rôties et thym"],
    ],
    heroImg: U("photo-1555396273-367ea4eb4db5").replace("w=900", "w=1600"),
    privateImg: U("photo-1517248135467-4c7edcad34c4"),
    privateInfo: [["Capacité", "jusqu'à 40 convives"], ["Menu", "sur mesure, dès 55 € / personne"], ["Réponse", "sous 24 heures"]],
    privateAlt: "Grande tablée en chêne pour repas privés et célébrations",
    booking: { provider: "interne", url: "" },
  },
};

const venueIdOf = (key) => (key === "Restaurant" ? "restaurant" : "cafe");

const PROVIDERS = { TheFork: "https://www.thefork.fr", ZenChef: "https://www.zenchef.com", SevenRooms: "https://sevenrooms.com" };
const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const hm = (m) => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, "0") : ""}`;

function parisNow() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { day: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday), min: (+p.hour % 24) * 60 + +p.minute };
}
function openStatus(sched) {
  const { day, min } = parisNow();
  for (const [a, b] of sched[day] || []) if (min >= a && min < b) return { open: true, label: `Ouvert actuellement · ferme à ${hm(b)}` };
  for (let o = 0; o < 8; o++) {
    const d = (day + o) % 7; const s = (sched[d] || []).find(([a]) => o > 0 || a > min);
    if (s) return { open: false, label: `Fermé · ouvre ${o === 0 ? "à" : o === 1 ? "demain à" : DAYS[d] + " à"} ${hm(s[0])}` };
  }
  return { open: false, label: "Fermé" };
}

const ICONS = {
  phone: "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
  pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z|M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  cal: "M8 2v4|M16 2v4|M3 10h18|M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
  leaf: "M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z|M2 21c0-3 1.9-5.4 5.6-7",
  wheat: "M12 22V9|M12 9c-2.2-.6-3.4-2.4-3.4-4.6 2.2.2 3.4 1.8 3.4 4.6z|M12 9c2.2-.6 3.4-2.4 3.4-4.6-2.2.2-3.4 1.8-3.4 4.6z|M12 15c-2.2-.6-3.4-2.4-3.4-4.6 2.2.2 3.4 1.8 3.4 4.6z|M12 15c2.2-.6 3.4-2.4 3.4-4.6-2.2.2-3.4 1.8-3.4 4.6z|M3 3l18 18",
  hat: "M6 13.9A4 4 0 0 1 7 6a5 5 0 0 1 10 0 4 4 0 0 1 1 7.9V20H6z|M6 17h12",
  star: "M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z",
  down: "M12 3v12|M7 11l5 5 5-5|M5 21h14",
  qr: "M3 3h7v7H3z|M14 3h7v7h-7z|M3 14h7v7H3z|M14 14h3v3h-3z|M20 14v7|M14 20h3",
  sun: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z|M12 2v2|M12 20v2|M4.9 4.9l1.4 1.4|M17.7 17.7l1.4 1.4|M2 12h2|M20 12h2|M4.9 19.1l1.4-1.4|M17.7 6.3l1.4-1.4",
  moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
  x: "M18 6 6 18|M6 6l12 12",
  l: "M15 18l-6-6 6-6",
  r: "M9 18l6-6-6-6",
  ext: "M7 17 17 7|M8 7h9v9",
  print: "M6 9V2h12v7|M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2|M6 14h12v8H6z",
  camera: "M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z|M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  wifi: "M5 12.55a11 11 0 0 1 14.08 0|M1.42 9a16 16 0 0 1 21.16 0|M8.53 16.11a6 6 0 0 1 6.95 0|M12 20h.01",
  heart: "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z",
  card: "M2 7h20|M2 11h20|M4 3h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z",
  fire: "M12 2c.5 3 2.5 5 2.5 7.5 0 3-2.5 5.5-2.5 5.5S9.5 12.5 9.5 9.5C9.5 7 11.5 5 12 2z|M12 15c-1.5 0-3 1.5-3 3.5 0 2 1.5 3.5 3 3.5s3-1.5 3-3.5c0-2-1.5-3.5-3-3.5z",
  glass: "M8 22h8|M12 15v7|M5 2h14l-2 10a5 5 0 0 1-10 0z",
  users: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2|M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z|M23 21v-2a4 4 0 0 0-3-3.87|M16 3.13a4 4 0 0 1 0 7.75",
  check: "M20 6L9 17l-5-5",
  search: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z",
  chevronDown: "M6 9l6 6 6-6",
  chevronUp: "M18 15l-6-6-6 6",
  whatsapp: "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  bolt: "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  copy: "M8 4v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7.24a2 2 0 0 0-.59-1.42l-4.24-4.24A2 2 0 0 0 13.76 1H10a2 2 0 0 0-2 2zm-4 4v12a2 2 0 0 0 2 2h8",
};

const Ic = ({ n, s = 18, fill, className = "" }) => (
  <svg aria-hidden width={s} height={s} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}>
    {ICONS[n]?.split("|").map((d, i) => <path key={i} d={d} />)}
  </svg>
);

const TAGS = [["v", "Végétarien", "leaf"], ["g", "Sans gluten", "wheat"], ["h", "Fait maison", "hat"]];

const useReveal = () => {
  const ref = useRef(null); const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (!('IntersectionObserver' in window)) { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.05 });
    io.observe(el);
    const t = setTimeout(() => setOn(true), 300);
    return () => { io.disconnect(); clearTimeout(t); };
  }, []);
  return [ref, on];
};
const Reveal = ({ children, delay = 0, className = "" }) => { const [ref, on] = useReveal(); return <div ref={ref} className={`rv ${on ? "in" : ""} ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>; };
const Count = ({ to }) => {
  const [ref, on] = useReveal(); const [v, setV] = useState(0);
  useEffect(() => { if (!on) return; let r, t0; const f = (t) => { t0 ??= t; const p = Math.min((t - t0) / 1600, 1); setV(Math.round(to * (1 - (1 - p) ** 4))); if (p < 1) r = requestAnimationFrame(f); }; r = requestAnimationFrame(f); return () => cancelAnimationFrame(r); }, [on, to]);
  return <span ref={ref} className="tabular-nums">{v.toLocaleString("fr-FR")}</span>;
};
const Magnetic = ({ children, href, onClick, outline, target }) => {
  const ref = useRef(null);
  const move = (e) => { const b = ref.current.getBoundingClientRect(); ref.current.style.transform = `translate(${(e.clientX - b.left - b.width / 2) * 0.22}px,${(e.clientY - b.top - b.height / 2) * 0.3}px)`; };
  const P = { ref, onMouseMove: move, onMouseLeave: () => (ref.current.style.transform = ""), className: `mag inline-flex min-h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold ${outline ? "ghost" : "ac"}` };
  return href ? <a {...P} href={href} target={target} rel={target ? "noopener noreferrer" : undefined}>{children}</a> : <button type="button" {...P} onClick={onClick}>{children}</button>;
};
const go = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

const css = `
html{scroll-behavior:smooth}
.vd{font-family:'Bricolage Grotesque',system-ui,sans-serif;background:var(--bg);color:var(--ink);transition:background .6s,color .6s;-webkit-font-smoothing:antialiased}
.vd .disp{font-weight:800;letter-spacing:-.04em;text-wrap:balance}
.vd :focus-visible{outline:2px solid var(--acc);outline-offset:3px;border-radius:8px}
.vd .ac{background:var(--acc);color:var(--onacc)} .vd .ac:hover{filter:brightness(1.1)}
.vd .ghost{border:1px solid color-mix(in srgb,var(--ink) 30%,transparent)} .vd .ghost:hover{background:color-mix(in srgb,var(--ink) 10%,transparent)}
.vd .sf{background:var(--soft)} .vd .k1{background:color-mix(in srgb,var(--ink) 9%,transparent)} .vd .k1:hover{background:color-mix(in srgb,var(--ink) 16%,transparent)}
.vd .bd{border-color:color-mix(in srgb,var(--ink) 14%,transparent)} .vd .dv>*+*{border-top:1px solid color-mix(in srgb,var(--ink) 14%,transparent)}
.vd .glass{background:color-mix(in srgb,var(--bg) 78%,transparent);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.vd .tx{color:var(--acc)}
.vd .inp{min-height:48px;width:100%;margin-top:8px;border-radius:12px;padding:0 14px;font-weight:400;background:color-mix(in srgb,var(--ink) 10%,transparent);color:var(--ink);transition:background .2s}
.vd .inp:focus{background:color-mix(in srgb,var(--ink) 18%,transparent)}
.vd .inp option{color:#111}
.vd .rv{opacity:0;transform:translateY(30px);filter:blur(4px);transition:opacity .7s cubic-bezier(.2,.7,.2,1),transform .7s cubic-bezier(.2,.7,.2,1),filter .7s}
.vd .rv.in{opacity:1;transform:none;filter:none}
.vd .wm{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.08em}
.vd .wm>span{display:inline-block;transform:translateY(110%) rotate(4deg);animation:up 1s cubic-bezier(.2,.8,.2,1) forwards}
@keyframes up{to{transform:none}} @keyframes mq{to{transform:translateX(-50%)}}
@keyframes drift{0%,100%{transform:translate(-4%,0) scale(1)}50%{transform:translate(6%,-6%) scale(1.25)}}
@keyframes ping{0%{box-shadow:0 0 0 0 var(--ping)}100%{box-shadow:0 0 0 12px transparent}}
@keyframes steam{0%{opacity:0;transform:translateY(10px) scaleX(1)}40%{opacity:.7}100%{opacity:0;transform:translateY(-46px) scaleX(1.6)}}
@keyframes pop{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes modal{from{opacity:0;transform:translateY(24px) scale(.97)}to{opacity:1;transform:none}}
.vd .mq{animation:mq 30s linear infinite;width:max-content} .vd .mqw:hover .mq{animation-play-state:paused}
.vd .mag{transition:transform .25s cubic-bezier(.2,.8,.2,1),background .3s,filter .3s}
.vd .item{animation:pop .4s cubic-bezier(.2,.8,.2,1) forwards}
.vd .tile{transition:transform .6s cubic-bezier(.2,.8,.2,1)} .vd .tile:hover{transform:scale(1.03)!important} .vd .tile img{transition:transform .9s cubic-bezier(.2,.8,.2,1)} .vd .tile:hover img{transform:scale(1.08)}
.vd .row{background:linear-gradient(var(--acc),var(--acc)) 0 100%/0 1px no-repeat;transition:background-size .5s} .vd .row:hover{background-size:100% 1px}
.vd .dot{width:8px;height:8px;border-radius:99px;background:color-mix(in srgb,var(--ink) 25%,transparent);transition:all .3s} .vd .dot[aria-current=true]{width:26px;background:var(--acc)}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}.vd *{animation:none!important;transition:none!important}.vd .rv{opacity:1;transform:none;filter:none}.vd .wm>span{transform:none}}
`;

function Status({ sched, className = "" }) {
  const [s, setS] = useState(() => openStatus(sched));
  useEffect(() => { setS(openStatus(sched)); const t = setInterval(() => setS(openStatus(sched)), 30000); return () => clearInterval(t); }, [sched]);
  const c = s.open ? "#22c55e" : "#f97316";
  return <span role="status" className={`sf inline-flex w-fit items-center gap-2.5 rounded-full px-4 py-2 text-sm font-semibold ${className}`}><i className="h-2.5 w-2.5 rounded-full" style={{ background: c, "--ping": c + "99", animation: "ping 1.6s infinite" }} />{s.label}</span>;
}

function Stars({ s = 15 }) { return <span className="inline-flex gap-0.5 text-[#fbbc04]" aria-hidden>{[0, 1, 2, 3, 4].map((i) => <Ic key={i} n="star" s={s} fill />)}</span>; }

function Hero({ d }) {
  const onMove = (e) => { const b = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", `${e.clientX - b.left}px`); e.currentTarget.style.setProperty("--my", `${e.clientY - b.top}px`); };
  return (
    <section onMouseMove={onMove} className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden px-5 pb-16 pt-32 sm:px-10">
      <img src={d.heroImg} alt="" aria-hidden onError={(e) => (e.currentTarget.style.display = "none")} className="absolute inset-0 h-full w-full object-cover opacity-40 transition-opacity duration-700" style={{ transform: "translateY(calc(var(--sy,0)*.12px)) scale(1.08)" }} />
      <div aria-hidden className="absolute inset-0" style={{ background: "linear-gradient(to bottom,transparent 25%,var(--bg) 100%)" }} />
      <div aria-hidden className="absolute -left-1/4 top-0 h-[70vh] w-[90vw] rounded-full opacity-40 blur-[110px]" style={{ background: "rgb(var(--glow))", animation: "drift 14s ease-in-out infinite" }} />
      <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(420px circle at var(--mx,70%) var(--my,30%),rgba(var(--glow),.22),transparent 70%)" }} />
      
      {d.featured && (
        <div className="glass absolute right-5 top-24 sm:right-10 sm:top-28 z-10 flex max-w-xs items-center gap-3.5 rounded-2xl border bd p-3 shadow-xl backdrop-blur-md transition-transform hover:scale-105">
          <img src={d.featured.img} alt="" onError={(e) => (e.currentTarget.style.visibility = "hidden")} className="h-14 w-14 shrink-0 rounded-xl bg-black/20 object-cover shadow-sm" />
          <div className="overflow-hidden">
            <span className="block text-[11px] font-bold tracking-wider uppercase opacity-60 tx">{d.featured.title}</span>
            <span className="disp block truncate text-sm font-semibold">{d.featured.name}</span>
          </div>
        </div>
      )}

      <div aria-hidden className="absolute right-[8%] top-[22%] hidden md:block" style={{ transform: "translateY(calc(var(--sy,0)*-.25px)) rotate(calc(var(--sy,0)*.02deg))" }}>
        <div className="relative h-44 w-44 rounded-full border-[10px]" style={{ borderColor: "var(--acc)", boxShadow: "inset 0 0 0 14px var(--soft)" }}>
          {[0, 1, 2].map((i) => <span key={i} className="absolute -top-8 h-10 w-1.5 rounded-full" style={{ left: 54 + i * 24, background: "var(--ink)", opacity: 0, animation: `steam 3s ${i * 0.8}s infinite` }} />)}
        </div>
      </div>
      
      <a href="#avis" onClick={(e) => { e.preventDefault(); go("avis"); }} className="glass relative mb-8 inline-flex w-fit items-center gap-3 rounded-full border bd px-4 py-2 text-sm font-semibold transition-transform hover:scale-[1.03]">
        <Stars /><span><span className="tabular-nums">{d.rating[0]} / 5</span> sur {d.rating[1]} avis Google</span>
      </a>
      <h1 className="disp relative max-w-5xl text-[clamp(3.2rem,11vw,10rem)] leading-[.88]" style={{ transform: "translateY(calc(var(--sy,0)*-.08px))" }}>
        {d.hero.map((w, i) => <React.Fragment key={d.name + i}><span className="wm"><span style={{ animationDelay: `${0.15 + i * 0.12}s` }}>{w}</span></span>{" "}</React.Fragment>)}
      </h1>
      <div className="relative mt-8 flex flex-col justify-between gap-8 md:flex-row md:items-end">
        <p className="max-w-md text-lg opacity-80">{d.sub}</p>
        <div className="flex flex-col gap-4 md:items-end">
          <Status sched={d.sched} />
          <div className="flex flex-wrap gap-3">
            <Magnetic onClick={() => go("carte")}>Voir la carte</Magnetic>
            <Magnetic href={`https://wa.me/${d.whatsapp?.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Bonjour ${d.name}, je souhaite avoir un renseignement.`)}`} target="_blank" outline>
              <Ic n="whatsapp" />WhatsApp direct
            </Magnetic>
            <Magnetic href={MAP(d.address)} target="_blank" outline><Ic n="pin" />Y aller</Magnetic>
          </div>
        </div>
      </div>
    </section>
  );
}

function Marquee({ items }) {
  const row = [...items, ...items, ...items, ...items];
  return <div className="mqw overflow-hidden border-y bd py-5" aria-hidden><div className="mq flex gap-10 text-3xl font-extrabold tracking-tight sm:text-5xl">{row.map((t, i) => <span key={i} className="flex items-center gap-10 whitespace-nowrap">{t}<i className="h-3 w-3 rounded-full" style={{ background: "var(--acc)" }} /></span>)}</div></div>;
}

function Amenities({ d }) {
  return (
    <section className="border-b bd px-5 py-12 sm:px-10">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {d.amenities.map((a, i) => (
            <div key={i} className="sf flex flex-col items-start rounded-2xl p-4 transition-transform hover:-translate-y-1">
              <span className="ac mb-3 grid h-9 w-9 place-items-center rounded-xl">
                <Ic n={a.icon} s={17} />
              </span>
              <p className="font-bold text-sm">{a.title}</p>
              <p className="mt-1 text-xs opacity-65">{a.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function printMenu(d) {
  const w = window.open("", "_blank"); if (!w) return;
  const body = Object.entries(d.menu).map(([c, l]) => `<h2>${c}</h2>${l.map((x) => `<div class="r"><div><b>${x.n}</b><br><small>${x.d}${x.v ? " · végétarien" : ""}${x.g ? " · sans gluten" : ""}${x.h ? " · fait maison" : ""}</small></div><b>${x.p} €</b></div>`).join("")}`).join("");
  w.document.write(`<html><head><title>Carte — ${d.name}</title><style>body{font-family:Georgia,serif;max-width:640px;margin:40px auto;padding:0 24px;color:#1c120d}h1{font-size:40px;margin:0}h2{margin:32px 0 8px;border-bottom:1px solid #1c120d;padding-bottom:6px}.r{display:flex;justify-content:space-between;gap:20px;padding:8px 0}small{color:#6b5a4d}p{color:#6b5a4d}</style></head><body><h1>${d.name}</h1><p>${d.address}</p>${body}</body></html>`);
  w.document.close(); w.focus(); setTimeout(() => w.print(), 400);
}

function QRModal({ venueKey, onClose }) {
  const [t, setT] = useState("1");
  const ref = useRef(null);
  useEffect(() => { ref.current?.focus(); const k = (e) => e.key === "Escape" && onClose(); addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, [onClose]);
  const tableNum = Math.max(1, parseInt(t, 10) || 1);
  const url = `${location.origin}/?key=${encodeURIComponent(venueKey)}&table=${tableNum}#carte`;
  const [img, setImg] = useState("");
  useEffect(() => {
    QRCode.toDataURL(url, { width: 480, margin: 2 }).then(setImg).catch(() => setImg(""));
  }, [url]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="qr-t" className="sf w-full max-w-sm rounded-3xl p-7" style={{ animation: "modal .4s cubic-bezier(.2,.8,.2,1)" }}>
        <div className="flex items-start justify-between"><h3 id="qr-t" className="disp text-2xl">QR code de table</h3><button ref={ref} onClick={onClose} aria-label="Fermer" className="k1 grid h-10 w-10 place-items-center rounded-full"><Ic n="x" /></button></div>
        <p className="mt-2 text-sm opacity-70">Un QR code par table : vos clients ouvrent la carte sans rien installer.</p>
        <label className="mt-5 block text-sm font-semibold">
          Numéro de table
          <input
            type="number"
            min="1"
            max="99"
            value={t}
            onChange={(e) => setT(e.target.value)}
            onBlur={() => {
              const val = parseInt(t, 10);
              if (!t || isNaN(val) || val < 1) setT("1");
              else if (val > 99) setT("99");
              else setT(String(val));
            }}
            className="inp"
          />
        </label>
        <div className="mx-auto mt-5 grid h-56 w-56 place-items-center rounded-2xl bg-white p-2">
          {img && <img key={tableNum} src={img} alt={`QR code menant à la carte, table ${tableNum}`} width="224" height="224" className="item h-full w-full" />}
        </div>
        <p className="mt-3 text-center text-sm font-semibold">Table {tableNum}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <a href={img || undefined} download={`qr-table-${tableNum}.png`} className="ac mag inline-flex min-h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold">
            <Ic n="down" s={16} />Image
          </a>
          <button onClick={() => window.print()} className="ghost mag inline-flex min-h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold">
            <Ic n="print" s={16} />Imprimer
          </button>
        </div>
      </div>
    </div>
  );
}

function DishModal({ item, onClose }) {
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onClose();
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [onClose]);

  if (!item) return null;
  const hiRes = item.img ? item.img.replace("w=900", "w=1400") : null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-md" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" className="sf w-full max-w-lg overflow-hidden rounded-3xl shadow-2xl" style={{ animation: "modal .35s cubic-bezier(.2,.8,.2,1)" }}>
        {hiRes && (
          <div className="relative h-64 sm:h-72 w-full overflow-hidden bg-black/20">
            <img src={hiRes} alt={item.n} className="h-full w-full object-cover" />
            <button onClick={onClose} aria-label="Fermer" className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80">
              <Ic n="x" />
            </button>
          </div>
        )}
        <div className="p-6 sm:p-8">
          {!hiRes && (
            <div className="flex justify-end">
              <button onClick={onClose} aria-label="Fermer" className="k1 grid h-9 w-9 place-items-center rounded-full">
                <Ic n="x" />
              </button>
            </div>
          )}
          <div className="flex items-start justify-between gap-4">
            <h3 className="disp text-2xl sm:text-3xl">{item.n}</h3>
            <span className="disp text-2xl font-bold tabular-nums tx">{item.p} €</span>
          </div>
          <p className="mt-3 text-base opacity-75">{item.d}</p>
          
          {/* Fiche Allergènes INCO */}
          <div className="mt-5 rounded-2xl bg-black/5 p-4 dark:bg-white/5">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-60">
              <Ic n="shield" s={14} /> Fiche Allergènes (Règlement INCO UE)
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {item.allergens && item.allergens.length ? (
                item.allergens.map((al, idx) => (
                  <span key={idx} className="rounded-lg bg-black/10 px-2.5 py-1 text-xs font-semibold dark:bg-white/10">
                    {al}
                  </span>
                ))
              ) : (
                <span className="text-xs opacity-70">Aucun allergène majeur déclaré</span>
              )}
            </div>
            <p className="mt-2 text-[11px] opacity-50">Notre personnel reste à votre entière écoute pour toute intolérance spécifique.</p>
          </div>

          <div className="mt-6 flex flex-wrap gap-2 border-t bd pt-4">
            {TAGS.filter(([t]) => item[t]).map(([t, l, ic]) => (
              <span key={t} className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold k1 tx">
                <Ic n={ic} s={15} />
                {l}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Menu({ d, onSelectDish, venueKey = 'Restaurant' }) {
  const [liveMenu, setLiveMenu] = useState(null);
  const [soldOutSet, setSoldOutSet] = useState(new Set());

  useEffect(() => {
    const vId = venueIdOf(venueKey);
    fetch(`/api/menu/${vId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.categorized && Object.keys(data.categorized).length > 0) {
          setLiveMenu(data.categorized);
          const out = new Set(data.items.filter((x) => x.is_sold_out).map((x) => x.name));
          setSoldOutSet(out);
        }
      })
      .catch(() => {});
  }, [d, venueKey]);

  const activeMenu = liveMenu || d.menu;
  const keys = Object.keys(activeMenu);
  const [k, setK] = useState(keys[0]);
  const [f, setF] = useState([]);
  const [qr, setQr] = useState(() => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("qr") === "true");
  const [showPhotos, setShowPhotos] = useState(true);

  useEffect(() => { setK(Object.keys(activeMenu)[0]); setF([]); }, [d, liveMenu]);
  const rawList = activeMenu[k] || [];
  const list = rawList.map((x) => ({
    n: x.name || x.n,
    d: x.description || x.d,
    p: x.price || x.p,
    v: x.is_veg !== undefined ? Boolean(x.is_veg) : Boolean(x.v),
    g: x.is_gluten_free !== undefined ? Boolean(x.is_gluten_free) : Boolean(x.g),
    h: x.is_homemade !== undefined ? Boolean(x.is_homemade) : Boolean(x.h),
    img: x.img,
    allergens: x.allergens || []
  })).filter((x) => f.every((t) => x[t]));

  const tog = (t) => setF((a) => (a.includes(t) ? a.filter((x) => x !== t) : [...a, t]));
  const chip = (on) => `mag inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${on ? "ac" : "k1"}`;

  return (
    <section id="carte" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-28 sm:px-10">
      <Reveal>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold tracking-widest uppercase opacity-55">La carte de saison</span>
            <h2 className="disp mt-1 text-5xl sm:text-7xl">{d.menuTitle}</h2>
          </div>
          <button
            onClick={() => setShowPhotos(!showPhotos)}
            className="ghost mag inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-xs font-semibold"
          >
            <Ic n="camera" s={16} />
            {showPhotos ? "Masquer les photos" : "Afficher les photos"}
          </button>
        </div>
      </Reveal>

      <div role="tablist" aria-label="Catégories" className="mt-10 flex flex-wrap gap-2">{keys.map((x) => <button key={x} role="tab" aria-selected={k === x} onClick={() => setK(x)} className={chip(k === x)}>{x}</button>)}</div>
      
      <div role="group" aria-label="Filtres alimentaires" className="mt-3 flex flex-wrap gap-2">
        <button aria-pressed={!f.length} onClick={() => setF([])} className={chip(!f.length)}>Tous</button>
        {TAGS.map(([t, l, i]) => <button key={t} aria-pressed={f.includes(t)} onClick={() => tog(t)} className={chip(f.includes(t))}><Ic n={i} s={16} />{l}</button>)}
      </div>

      <ul className="mt-8 min-h-[16rem]" key={k + f.join() + d.name} aria-live="polite">
        {list.length ? list.map((x, i) => {
          const isSoldOut = soldOutSet.has(x.n);
          return (
            <li
              key={x.n}
              onClick={() => !isSoldOut && onSelectDish(x)}
              className={`item row group flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b bd py-5 ${isSoldOut ? "opacity-45 cursor-not-allowed" : "cursor-pointer"}`}
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex items-center gap-4 sm:gap-6">
                {showPhotos && x.img && (
                  <div className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-2xl bg-black/10 shadow-sm transition-transform duration-500 group-hover:scale-105">
                    <img
                      src={x.img}
                      alt={x.n}
                      loading="lazy"
                      onError={(e) => (e.currentTarget.style.display = "none")}
                      className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-110 ${isSoldOut ? "grayscale" : ""}`}
                    />
                    {!isSoldOut && (
                      <div className="absolute inset-0 bg-black/10 opacity-0 transition-opacity group-hover:opacity-100 flex items-center justify-center text-white text-xs font-semibold">
                        <span>Voir</span>
                      </div>
                    )}
                  </div>
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <p className={`text-2xl font-semibold sm:text-3xl transition-colors ${isSoldOut ? "line-through opacity-75" : "group-hover:tx"}`}>
                      {x.n}
                    </p>
                    {isSoldOut && (
                      <span className="rounded-full bg-red-500/20 px-2.5 py-0.5 text-xs font-bold text-red-500">
                        Épuisé pour ce service
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm opacity-65 max-w-xl">{x.d}</p>
                  <div className="mt-2 flex gap-3 tx">
                    {TAGS.filter(([t]) => x[t]).map(([t, l, ic]) => (
                      <span key={t} title={l} className="inline-flex items-center gap-1 text-xs font-medium">
                        <Ic n={ic} s={14} />
                        <span>{l}</span>
                      </span>
                    ))}
                    {x.allergens && x.allergens.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs opacity-60">
                        <Ic n="shield" s={13} />
                        <span>{x.allergens[0]}</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-baseline justify-between sm:justify-end gap-3 shrink-0">
                <p className="text-2xl font-semibold tabular-nums">{x.p} €</p>
              </div>
            </li>
          );
        }) : <li className="item py-10 opacity-70">Aucun plat de cette catégorie ne correspond à ces filtres. Essayez-en un autre.</li>}
      </ul>

      <div className="mt-8 flex flex-wrap gap-3">
        <Magnetic onClick={() => printMenu(d)}><Ic n="down" />Télécharger la carte (PDF)</Magnetic>
        {DEMO_MODE && <Magnetic onClick={() => setQr(true)} outline><Ic n="qr" />Générer un QR code de table</Magnetic>}
      </div>
      {qr && <QRModal venueKey={venueKey} onClose={() => setQr(false)} />}
    </section>
  );
}

function FAQ({ d }) {
  const [openIndex, setOpenIndex] = useState(0);
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState("Tous");

  const categories = ["Tous", ...new Set(d.faqs.map((f) => f.cat))];

  const filtered = d.faqs.filter((f) => {
    const matchCat = cat === "Tous" || f.cat === cat;
    const matchSearch = !search || f.q.toLowerCase().includes(search.toLowerCase()) || f.a.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <section id="faq" className="scroll-mt-20 border-t bd px-5 py-28 sm:px-10" aria-label="Foire aux questions">
      <div className="mx-auto max-w-4xl">
        <Reveal>
          <div className="text-center">
            <span className="text-xs font-bold tracking-widest uppercase opacity-55">Questions fréquentes</span>
            <h2 className="disp mt-2 text-4xl sm:text-6xl">Tout ce qu'il faut savoir.</h2>
            <p className="mt-4 text-base opacity-75">
              Les réponses directes aux interrogations les plus courantes sur notre fonctionnement et vos visites.
            </p>
          </div>

          {/* Barre de recherche rapide FAQ */}
          <div className="relative mx-auto mt-8 max-w-md">
            <input
              type="text"
              placeholder="Rechercher une question (ex: wifi, chien, retard, vin...)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="inp !mt-0 pr-4"
              style={{ paddingLeft: "48px" }}
            />
            <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 opacity-50 flex items-center justify-center">
              <Ic n="search" s={18} />
            </span>
          </div>

          {/* Filtres par catégories */}
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`mag min-h-9 rounded-full px-3.5 text-xs font-semibold transition-colors ${cat === c ? "ac" : "k1"}`}
              >
                {c}
              </button>
            ))}
          </div>
        </Reveal>

        {/* Accordéon FAQ */}
        <div className="mt-10 space-y-3">
          {filtered.length ? (
            filtered.map((item, i) => {
              const isOpen = openIndex === i;
              return (
                <div key={item.q} className="sf overflow-hidden rounded-2xl border bd transition-all">
                  <button
                    onClick={() => setOpenIndex(isOpen ? null : i)}
                    className="flex w-full items-center justify-between gap-4 p-5 text-left font-semibold sm:text-lg"
                    aria-expanded={isOpen}
                  >
                    <span>{item.q}</span>
                    <span className="k1 grid h-8 w-8 shrink-0 place-items-center rounded-full transition-transform">
                      <Ic n={isOpen ? "chevronUp" : "chevronDown"} s={16} />
                    </span>
                  </button>
                  {isOpen && (
                    <div className="border-t bd px-5 pb-5 pt-3 text-sm leading-relaxed opacity-80 sm:text-base">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <p className="py-12 text-center text-sm opacity-60">Aucune question ne correspond à votre recherche.</p>
          )}
        </div>

        {/* Carte d'assistance directe staff */}
        <div className="glass mt-12 flex flex-col items-center justify-between gap-4 rounded-3xl border bd p-6 sm:flex-row sm:p-8">
          <div>
            <p className="disp text-xl sm:text-2xl">Une question spécifique ?</p>
            <p className="mt-1 text-sm opacity-70">Notre équipe en salle vous répond en direct sans intermédiaire.</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Magnetic href={`tel:${d.tel}`} outline>
              <Ic n="phone" s={16} /> Appeler
            </Magnetic>
            <Magnetic href={`https://wa.me/${d.whatsapp?.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Bonjour ${d.name}, j'ai une question.`)}`} target="_blank">
              <Ic n="whatsapp" s={16} /> Écrire sur WhatsApp
            </Magnetic>
          </div>
        </div>
      </div>
    </section>
  );
}



function Pinned({ d }) {
  const ref = useRef(null); const [p, setP] = useState(0);
  useEffect(() => { const f = () => { const b = ref.current.getBoundingClientRect(); setP(Math.max(0, Math.min(1, -b.top / (b.height - innerHeight)))); }; f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  const o = d.process; const val = Math.round(o.from + (o.to - o.from) * p); const si = Math.min(o.stages.length - 1, Math.floor(p * o.stages.length));
  return (
    <section ref={ref} className="relative h-[300vh]" aria-label={o.title}>
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden px-5 sm:px-10" style={{ background: `color-mix(in srgb,var(--soft) ${40 + p * 60}%,var(--bg))` }}>
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 md:grid-cols-2">
          <div>
            <h2 className="disp text-5xl sm:text-7xl">{o.title}</h2>
            <p className="mt-5 max-w-sm opacity-75">{o.text}</p>
            <ol className="mt-8 flex flex-wrap gap-2">{o.stages.map((s, i) => <li key={s} className={`rounded-full px-4 py-2 text-sm font-semibold transition-all duration-500 ${i <= si ? "ac" : "k1"} ${i === si ? "scale-110" : ""}`}>{s}</li>)}</ol>
          </div>
          <div className="flex flex-col items-center gap-4">
            <div className="relative mx-auto aspect-square w-full max-w-xs sm:max-w-sm" role="img" aria-label={`${val} °C, étape ${o.stages[si]}`}>
              {o.img && (
                <div className="absolute inset-5 overflow-hidden rounded-full opacity-25 shadow-inner">
                  <img src={o.img} alt="" aria-hidden className="h-full w-full object-cover" />
                </div>
              )}
              <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90">
                <circle cx="100" cy="100" r="88" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="6" />
                <circle cx="100" cy="100" r="88" fill="none" stroke="var(--acc)" strokeWidth="6" strokeLinecap="round" strokeDasharray={553} strokeDashoffset={553 * (1 - p)} />
              </svg>
              <div className="absolute inset-0 grid place-items-center text-center">
                <div>
                  <p className="disp text-7xl tabular-nums sm:text-8xl">{val}<span className="text-3xl">°C</span></p>
                  <p className="mt-2 text-sm font-semibold opacity-70">{o.stages[si]}</p>
                </div>
              </div>
            </div>
            {o.imgAlt && <p className="text-xs font-semibold tracking-wider uppercase opacity-55">{o.imgAlt}</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

function Photo({ src, alt, tint }) {
  const [bad, setBad] = useState(false);
  return bad ? <div role="img" aria-label={alt} className="absolute inset-0" style={{ background: `linear-gradient(135deg,${tint},var(--soft))` }} /> : <img src={src} alt={alt} loading="lazy" onError={() => setBad(true)} className="absolute inset-0 h-full w-full object-cover" />;
}

function Lightbox({ photos, index, onClose, setIndex }) {
  useEffect(() => {
    const k = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") setIndex((i) => (i + photos.length - 1) % photos.length);
      if (e.key === "ArrowRight") setIndex((i) => (i + 1) % photos.length);
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [onClose, setIndex, photos.length]);

  const [src, alt] = photos[index];
  const hiRes = src.replace("w=900", "w=1600");

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between bg-black/90 p-4 sm:p-8 backdrop-blur-md" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="flex items-center justify-between text-white">
        <span className="text-sm font-semibold opacity-75">{index + 1} / {photos.length}</span>
        <button onClick={onClose} aria-label="Fermer" className="grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20">
          <Ic n="x" />
        </button>
      </div>
      <div className="relative my-auto flex max-h-[75vh] w-full items-center justify-center">
        <button onClick={() => setIndex((i) => (i + photos.length - 1) % photos.length)} aria-label="Photo précédente" className="absolute left-2 sm:left-4 z-10 grid h-12 w-12 place-items-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80">
          <Ic n="l" s={22} />
        </button>
        <img src={hiRes} alt={alt} className="max-h-[75vh] max-w-full rounded-2xl object-contain shadow-2xl" />
        <button onClick={() => setIndex((i) => (i + 1) % photos.length)} aria-label="Photo suivante" className="absolute right-2 sm:right-4 z-10 grid h-12 w-12 place-items-center rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80">
          <Ic n="r" s={22} />
        </button>
      </div>
      <div className="text-center text-white">
        <p className="text-lg font-semibold">{alt}</p>
        <p className="mt-1 text-xs opacity-60">Utilisez les flèches du clavier ou les boutons pour naviguer</p>
      </div>
    </div>
  );
}

function Gallery({ d }) {
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const sh = [
    ["h-64", 0.05], ["h-80", -0.04], ["h-60", 0.06],
    ["h-72", -0.05], ["h-64", 0.03], ["h-80", -0.04],
    ["h-60", 0.05], ["h-72", -0.03], ["h-64", 0.04]
  ];
  return (
    <section className="overflow-hidden px-5 py-28 sm:px-10" aria-label="Galerie">
      <Reveal>
        <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold tracking-widest uppercase opacity-55">Photographies</span>
            <h2 className="disp mt-1 text-5xl sm:text-7xl">Un aperçu des lieux.</h2>
          </div>
          <p className="text-sm font-medium opacity-65">Cliquez sur une photo pour l'agrandir</p>
        </div>
      </Reveal>
      <div className="mx-auto mt-12 grid max-w-6xl grid-cols-2 items-start gap-4 md:grid-cols-3">
        {d.photos.map(([src, alt], i) => (
          <figure
            key={src}
            onClick={() => setLightboxIndex(i)}
            className={`tile relative ${sh[i % sh.length][0]} cursor-pointer overflow-hidden rounded-3xl shadow-md`}
            style={{ transform: `translateY(calc(var(--sy,0)*${sh[i % sh.length][1]}px))` }}
          >
            <Photo src={src} alt={alt} tint="var(--acc)" />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4 pt-10 text-sm font-semibold text-white flex items-end justify-between">
              <span>{alt}</span>
              <span className="text-xs opacity-75 shrink-0 ml-2">⤢</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="mx-auto mt-6 max-w-6xl text-xs opacity-50">Photographies haute définition · Sélectionnées pour sublimer l'univers du lieu.</p>
      {lightboxIndex !== null && (
        <Lightbox photos={d.photos} index={lightboxIndex} setIndex={setLightboxIndex} onClose={() => setLightboxIndex(null)} />
      )}
    </section>
  );
}

function Reviews({ d }) {
  const [i, setI] = useState(0); const [hold, setHold] = useState(false); const n = d.reviews.length;
  useEffect(() => { setI(0); }, [d]);
  useEffect(() => { if (hold) return; const t = setInterval(() => setI((x) => (x + 1) % n), 6500); return () => clearInterval(t); }, [hold, n]);
  const [name, text, when] = d.reviews[i];
  return (
    <section id="avis" className="scroll-mt-20 px-5 py-24 sm:px-10" aria-label="Avis Google" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <div className="mx-auto max-w-4xl">
        <Reveal className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="disp text-4xl sm:text-6xl">Avis Google</h2>
          <p className="flex items-center gap-3 text-sm font-semibold"><Stars s={18} /><span className="tabular-nums">{d.rating[0]} / 5 · {d.rating[1]} avis</span></p>
        </Reveal>
        <figure key={i + d.name} className="item sf mt-10 min-h-[15rem] rounded-3xl p-7 sm:p-12" aria-live="polite">
          <Stars s={18} />
          <blockquote className="disp mt-5 text-2xl leading-snug sm:text-4xl">« {text} »</blockquote>
          <figcaption className="mt-6 flex items-center gap-3 text-sm"><span className="ac grid h-10 w-10 place-items-center rounded-full font-bold">{name[0]}</span><span><b>{name}</b><span className="block opacity-60">{when} · Avis Google</span></span></figcaption>
        </figure>
        <div className="mt-6 flex items-center justify-between">
          <div className="flex gap-2">{d.reviews.map((r, k) => <button key={r[0]} onClick={() => setI(k)} aria-label={`Avis de ${r[0]}`} aria-current={k === i} className="dot" />)}</div>
          <div className="flex gap-2"><button onClick={() => setI((i + n - 1) % n)} aria-label="Avis précédent" className="k1 grid h-11 w-11 place-items-center rounded-full"><Ic n="l" /></button><button onClick={() => setI((i + 1) % n)} aria-label="Avis suivant" className="k1 grid h-11 w-11 place-items-center rounded-full"><Ic n="r" /></button></div>
        </div>
      </div>
    </section>
  );
}

/** Envoie un formulaire à l'API et renvoie la réponse, ou lève une erreur lisible. */
async function postJson(url, body) {
  let res;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new Error("Connexion impossible. Vérifiez votre réseau et réessayez.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Une erreur est survenue, merci de réessayer.");
  return data;
}

// Valeur minimale d'un champ datetime-local : maintenant, à la minute près.
const nowLocal = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
const todayLocal = () => nowLocal().slice(0, 10);

function FormError({ msg }) {
  if (!msg) return null;
  return <p role="alert" className="mt-5 rounded-2xl bg-red-500/15 px-4 py-3 text-sm font-semibold text-red-400">{msg}</p>;
}

function Booking({ d, provider, setProvider, venueKey = "Restaurant" }) {
  const [sent, setSent] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const ext = provider !== "interne";

  const handleBooking = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const f = e.target;
    try {
      const data = await postJson("/api/reservations", {
        venue_id: venueIdOf(venueKey),
        client_name: f.name.value,
        client_email: f.email.value,
        client_phone: f.phone.value,
        guest_count: Number(f.guests.value),
        date_time: f.when.value,
        notes: f.notes.value,
      });
      setSent(data.code);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="reserver" className="relative scroll-mt-20 overflow-hidden px-5 py-28 sm:px-10">
      <div aria-hidden className="absolute inset-x-0 bottom-0 h-2/3" style={{ background: "radial-gradient(ellipse at 50% 120%,rgba(var(--glow),.45),transparent 65%)" }} />
      <div className="relative mx-auto grid max-w-6xl gap-14 md:grid-cols-2">
        <Reveal>
          <h2 className="disp text-5xl sm:text-7xl">Venez nous voir.</h2>
          <p className="mt-6 text-xl">{d.address}</p>
          <p className="mt-2"><a href={`tel:${d.tel}`} className="underline underline-offset-4">{d.telShow}</a></p>
          <dl className="dv mt-8 max-w-xs tabular-nums">{d.hours.map(([a, b]) => <div key={a} className="flex justify-between py-3"><dt className="opacity-70">{a}</dt><dd className="font-semibold">{b}</dd></div>)}</dl>
          <div className="mt-6"><Status sched={d.sched} /></div>
        </Reveal>
        <Reveal delay={150}>
          <div className="sf rounded-3xl p-7 shadow-lg sm:p-9">
            <p className="disp text-3xl">Réserver une table</p>
            {ext ? (
              <div className="item mt-6"><p className="opacity-75">Les réservations de {d.name} sont gérées sur {provider}. Vous y verrez les disponibilités en temps réel.</p>
                <div className="mt-6"><Magnetic href={d.booking.url || PROVIDERS[provider]} target="_blank"><Ic n="cal" />Réserver sur {provider}<Ic n="ext" s={16} /></Magnetic></div></div>
            ) : sent ? (
              <div className="item py-10 text-center" role="status">
                <span className="ac mx-auto grid h-14 w-14 place-items-center rounded-full"><Ic n="check" s={26} /></span>
                <p className="disp mt-4 text-4xl">Demande envoyée</p>
                <p className="tx mt-3 inline-block rounded-full bg-black/10 px-4 py-1.5 font-mono text-xs font-bold dark:bg-white/10">Référence : {sent}</p>
                <p className="mt-3 text-sm opacity-70">L'équipe a bien reçu votre demande et vous recontacte pour confirmer la table.</p>
                <button onClick={() => setSent(null)} className="mt-6 text-sm font-semibold underline underline-offset-4 opacity-70 hover:opacity-100">Faire une autre réservation</button>
              </div>
            ) : (
              <form onSubmit={handleBooking} className="grid gap-x-4 sm:grid-cols-2">
                <label className="mt-5 block text-sm font-semibold sm:col-span-2">Nom<input required name="name" autoComplete="name" maxLength={80} className="inp" /></label>
                <label className="mt-5 block text-sm font-semibold">E-mail<input required name="email" type="email" autoComplete="email" className="inp" /></label>
                <label className="mt-5 block text-sm font-semibold">Téléphone <span className="font-normal opacity-60">(facultatif)</span><input name="phone" type="tel" autoComplete="tel" className="inp" /></label>
                <label className="mt-5 block text-sm font-semibold">Couverts
                  <select name="guests" defaultValue="2" className="inp">{Array.from({ length: 12 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n} {n > 1 ? "personnes" : "personne"}</option>)}</select>
                </label>
                <label className="mt-5 block text-sm font-semibold">Date et heure<input required name="when" type="datetime-local" min={nowLocal()} className="inp" /></label>
                <label className="mt-5 block text-sm font-semibold sm:col-span-2">Remarque <span className="font-normal opacity-60">(allergie, occasion…)</span><input name="notes" maxLength={500} className="inp" /></label>
                <div className="sm:col-span-2"><FormError msg={error} /></div>
                <button type="submit" disabled={loading} className="ac mag mt-7 min-h-12 w-full rounded-full font-semibold active:scale-[.98] disabled:opacity-60 sm:col-span-2">
                  {loading ? "Envoi…" : "Envoyer la demande"}
                </button>
              </form>
            )}
            {DEMO_MODE && (
              <div className="mt-7 border-t bd pt-4"><p className="text-xs font-semibold opacity-60">Démo : moteur de réservation au choix</p>
                <div className="mt-2 flex flex-wrap gap-2">{["interne", ...Object.keys(PROVIDERS)].map((p) => <button key={p} aria-pressed={provider === p} onClick={() => { setProvider(p); setSent(null); }} className={`mag min-h-9 rounded-full px-3 text-xs font-semibold ${provider === p ? "ac" : "k1"}`}>{p === "interne" ? "Formulaire intégré" : p}</button>)}</div></div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const EVENT_TYPES = ["Anniversaire", "Repas d'entreprise", "Mariage ou fiançailles", "Cocktail dînatoire", "Autre"];

function Private({ d, venueKey = "Restaurant" }) {
  const [sent, setSent] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePrivate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const f = e.target;
    try {
      const data = await postJson("/api/privatizations", {
        venue_id: venueIdOf(venueKey),
        client_name: f.name.value,
        client_email: f.email.value,
        client_phone: f.phone.value,
        guest_count: Number(f.guests.value),
        desired_date: f.date.value,
        event_type: f.type.value,
        notes: f.notes.value,
      });
      setSent(data.code);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="privatisation" className="scroll-mt-20 px-5 py-28 sm:px-10">
      <div className="sf mx-auto grid max-w-6xl gap-12 overflow-hidden rounded-[2rem] p-7 shadow-xl sm:p-14 md:grid-cols-[1fr_1.1fr]">
        <Reveal>
          {d.privateImg && (
            <div className="relative mb-8 h-56 w-full overflow-hidden rounded-2xl shadow-md sm:h-64">
              <img src={d.privateImg} alt={d.privateAlt} loading="lazy" className="h-full w-full object-cover transition-transform duration-700 hover:scale-105" />
              <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/60 via-transparent to-transparent p-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-white">{d.privateAlt}</span>
              </div>
            </div>
          )}
          <h2 className="disp text-4xl sm:text-6xl">Privatisation & événements privés.</h2>
          <p className="mt-6 max-w-sm opacity-75">Anniversaire, repas d'équipe, mariage intime ou lancement : nous privatisons la salle, composons un menu sur mesure et nous occupons du reste.</p>
          <ul className="dv mt-8 max-w-sm tabular-nums">{d.privateInfo.map(([a, b]) => <li key={a} className="flex justify-between gap-6 py-3"><span className="opacity-70">{a}</span><b className="text-right">{b}</b></li>)}</ul>
        </Reveal>
        <Reveal delay={120}>
          {sent ? (
            <div className="item grid min-h-[20rem] place-items-center text-center" role="status">
              <div>
                <span className="ac mx-auto grid h-14 w-14 place-items-center rounded-full"><Ic n="check" s={26} /></span>
                <p className="disp mt-4 text-4xl">Demande envoyée</p>
                <p className="tx mt-3 inline-block rounded-full bg-black/10 px-4 py-1.5 font-mono text-xs font-bold dark:bg-white/10">Dossier : {sent}</p>
                <p className="mt-3 opacity-70">Nous étudions votre projet et revenons vers vous avec un devis détaillé.</p>
              </div>
            </div>
          ) : (
            <form onSubmit={handlePrivate} className="grid gap-x-4 sm:grid-cols-2">
              <label className="mt-5 block text-sm font-semibold sm:col-span-2">Nom ou société<input required name="name" autoComplete="name" maxLength={80} className="inp" /></label>
              <label className="mt-5 block text-sm font-semibold">E-mail<input required name="email" type="email" autoComplete="email" className="inp" /></label>
              <label className="mt-5 block text-sm font-semibold">Téléphone <span className="font-normal opacity-60">(facultatif)</span><input name="phone" type="tel" autoComplete="tel" className="inp" /></label>
              <label className="mt-5 block text-sm font-semibold">Nombre de convives<input required name="guests" type="number" min="8" max="500" className="inp" /></label>
              <label className="mt-5 block text-sm font-semibold">Date souhaitée<input required name="date" type="date" min={todayLocal()} className="inp" /></label>
              <label className="mt-5 block text-sm font-semibold sm:col-span-2">Type d'événement<select required name="type" defaultValue="" className="inp"><option value="" disabled>Choisir…</option>{EVENT_TYPES.map((x) => <option key={x}>{x}</option>)}</select></label>
              <label className="mt-5 block text-sm font-semibold sm:col-span-2">Votre projet <span className="font-normal opacity-60">(facultatif)</span><textarea name="notes" rows={3} maxLength={1000} className="inp !py-3" /></label>
              <div className="sm:col-span-2"><FormError msg={error} /></div>
              <button type="submit" disabled={loading} className="ac mag mt-7 min-h-12 rounded-full font-semibold disabled:opacity-60 sm:col-span-2">
                {loading ? "Envoi…" : "Demander un devis"}
              </button>
            </form>
          )}
        </Reveal>
      </div>
      <div className="mt-20 w-full select-none overflow-hidden px-4 text-center" aria-hidden="true">
        <p className="disp mx-auto text-center text-[clamp(2.5rem,7.5vw,7rem)] leading-none tracking-tight opacity-80 transition-opacity hover:opacity-100">{d.name}</p>
      </div>
    </section>
  );
}

const CALLS = [["serveur", "Appeler un serveur", "🛎️"], ["addition", "Demander l'addition", "💳"], ["eau", "Carafe d'eau", "💧"]];

function TableServiceButton({ tableNum, venueKey }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(null);
  const table = parseInt(tableNum, 10);

  const sendCall = async (type) => {
    setStatus({ text: "Envoi…" });
    try {
      const data = await postJson("/api/service-calls", { venue_id: venueIdOf(venueKey), table_number: table, call_type: type });
      setStatus({ text: data.message || "Demande transmise à l'équipe" });
      setTimeout(() => { setStatus(null); setOpen(false); }, 2500);
    } catch (err) {
      setStatus({ text: err.message, error: true });
      setTimeout(() => setStatus(null), 3500);
    }
  };

  if (!table || table < 1 || table > 99) return null;

  return (
    <div className="fixed bottom-24 right-5 z-40 sm:bottom-8 sm:right-8">
      {open && (
        <div className="glass mb-3 w-64 space-y-2 rounded-3xl border bd p-4 text-sm shadow-2xl">
          <div className="flex items-center justify-between border-b bd pb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Table {table} · Service</span>
            <button onClick={() => setOpen(false)} aria-label="Fermer" className="opacity-60 hover:opacity-100"><Ic n="x" s={16} /></button>
          </div>
          {status ? (
            <p role="status" className={`py-3 text-center text-xs font-bold ${status.error ? "text-red-400" : "tx"}`}>{status.text}</p>
          ) : (
            CALLS.map(([type, label, emoji]) => (
              <button key={type} onClick={() => sendCall(type)} className="sf flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left font-semibold transition hover:scale-[1.02]">
                <span aria-hidden>{emoji}</span> {label}
              </button>
            ))
          )}
        </div>
      )}
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="ac mag flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold shadow-2xl">
        <span className="h-2.5 w-2.5 animate-ping rounded-full bg-current" />
        <span>Table {table} · Service</span>
      </button>
    </div>
  );
}

function MobileBar({ d }) {
  const b = "flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold active:scale-95 transition-transform";
  return (
    <nav aria-label="Actions rapides" className="glass fixed inset-x-0 bottom-0 z-40 flex border-t bd pb-[env(safe-area-inset-bottom)] md:hidden">
      <a href={`tel:${d.tel}`} className={b}><Ic n="phone" s={20} />Appeler</a>
      <a href={`https://wa.me/${d.whatsapp?.replace(/[^0-9]/g, "")}`} target="_blank" rel="noopener noreferrer" className={b}><Ic n="whatsapp" s={20} />WhatsApp</a>
      <button onClick={() => go("reserver")} className={`${b} ac !flex-[1.2] rounded-t-2xl`}><Ic n="cal" s={20} />Réserver</button>
    </nav>
  );
}

function VenueDemo() {
  const urlParams = new URLSearchParams(window.location.search);
  const initialKey = urlParams.get('key') === 'Restaurant' ? 'Restaurant' : 'Café';
  const initialView = urlParams.get('view');
  const tableParam = urlParams.get('table');

  const [key, setKey] = useState(initialKey);
  const [dark, setDark] = useState(true);
  const [provider, setProvider] = useState("interne");
  const [selectedDish, setSelectedDish] = useState(null);

  const d = PRESETS[key];
  const p = d.palettes[dark ? "dark" : "light"];

  // Titre de l'onglet, couleur de la barre du navigateur et ?key= dans l'URL.
  useEffect(() => {
    document.title = `${d.name} · ${d.city}`;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", p.bg);
    if (DEMO_MODE) {
      const u = new URL(location.href);
      u.searchParams.set("key", key);
      history.replaceState(null, "", u);
    }
  }, [d, p.bg, key]);
  const root = useRef(null);

  useEffect(() => {
    let r;
    const f = () => {
      cancelAnimationFrame(r);
      r = requestAnimationFrame(() => root.current?.style.setProperty("--sy", scrollY));
    };
    addEventListener("scroll", f, { passive: true });
    if (urlParams.get('scroll') === 'bottom') {
      setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 400);
    }
    return () => removeEventListener("scroll", f);
  }, []);

  return (
    <div ref={root} className={`vd min-h-screen ${dark ? "dark" : ""}`} style={{ "--bg": p.bg, "--ink": p.ink, "--acc": p.acc, "--onacc": p.onacc, "--soft": p.soft, "--glow": p.glow, "--sy": 0 }}>
      <style>{css}</style>
      <header className="fixed inset-x-0 top-0 z-30">
        <nav aria-label="Principal" className="glass mx-auto mt-4 flex max-w-5xl items-center justify-between gap-3 rounded-full px-4 py-2 sm:px-5">
          <a href="#" className="disp text-xl">{d.name}</a>
          <div className="hidden gap-6 text-sm font-semibold md:flex">
            {[["carte", "Carte"], ["faq", "FAQ"], ["avis", "Avis"], ["privatisation", "Privatisation"]].map(([id, l]) => (
              <a key={id} href={`#${id}`} className="hover:tx">{l}</a>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setDark(!dark)} aria-label={dark ? "Passer en mode clair" : "Passer en mode sombre"} className="k1 grid h-10 w-10 place-items-center rounded-full"><Ic n={dark ? "sun" : "moon"} /></button>
            <button onClick={() => go("reserver")} className="ac hidden min-h-10 items-center rounded-full px-4 text-sm font-semibold sm:inline-flex">Réserver</button>
          </div>
        </nav>
      </header>
      <main className={initialView ? "pt-24" : ""}>
        {initialView === 'faq' ? (
          <>
            <FAQ d={d} />
            <Amenities d={d} />
            <Menu d={d} onSelectDish={setSelectedDish} venueKey={key} />
          </>
        ) : initialView === 'carte' ? (
          <>
            <Amenities d={d} />
            <Menu d={d} onSelectDish={setSelectedDish} venueKey={key} />
            <FAQ d={d} />
          </>
        ) : (
          <>
            <Hero d={d} />
            <Marquee items={d.marquee} />
            <section className="mx-auto grid max-w-6xl gap-10 px-5 py-28 sm:grid-cols-3 sm:px-10">{d.stats.map(([n, l], i) => <Reveal key={l} delay={i * 120}><p className="disp text-7xl sm:text-8xl"><Count to={n} /></p><p className="mt-2 opacity-70">{l}</p></Reveal>)}</section>
            <Menu d={d} onSelectDish={setSelectedDish} venueKey={key} />
            <Amenities d={d} />
            <Pinned d={d} />
            <Gallery d={d} />
            <Reviews d={d} />
            <FAQ d={d} />
            <Booking d={d} provider={provider} setProvider={setProvider} venueKey={key} />
            <Private d={d} venueKey={key} />
          </>
        )}
      </main>
      <footer className="px-5 pb-40 text-center text-sm opacity-50 md:pb-24">
        © {new Date().getFullYear()} {d.name}, {d.city} · <a href="/admin" className="underline underline-offset-4 hover:opacity-100">Espace équipe</a>
      </footer>
      {DEMO_MODE && !tableParam && <div role="group" aria-label="Aperçu d'un autre établissement" className="fixed bottom-20 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full bg-white p-1 text-sm font-semibold text-[#17100c] shadow-2xl md:bottom-4">
        <span className="hidden pl-4 pr-1 opacity-60 sm:inline">Démo :</span>
        {Object.keys(PRESETS).map((k) => <button key={k} aria-pressed={key === k} onClick={() => setKey(k)} className={`min-h-10 rounded-full px-4 transition-colors ${key === k ? "bg-[#17100c] text-white" : "hover:bg-black/10"}`}>{k}</button>)}
      </div>}
      <MobileBar d={d} />
      {selectedDish && <DishModal item={selectedDish} onClose={() => setSelectedDish(null)} />}
      <TableServiceButton tableNum={tableParam} venueKey={key} />
    </div>
  );
}

createRoot(document.getElementById("root")).render(<VenueDemo />);
