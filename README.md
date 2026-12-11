# Restaurant Site

[![CI](https://github.com/BENAZIZAMOHAMEDYACINE/restaurant-site/actions/workflows/ci.yml/badge.svg)](https://github.com/BENAZIZAMOHAMEDYACINE/restaurant-site/actions/workflows/ci.yml)
![Node.js 22](https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white)
![React 18](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![SQLite](https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white)

Site vitrine pour restaurants et cafés, livré avec un **back-office de service** : réservations, carte en temps réel, appels depuis les tables par QR code et demandes de privatisation.

Un seul serveur Node.js, une base SQLite, aucun service tiers obligatoire.

![Site public : page d'accueil du restaurant](docs/screenshots/site-restaurant.png)

---

## Ce que le client obtient

### Site public

- **Page d'accueil animée** : titre en grand, statut « Ouvert / Fermé » calculé en direct à l'heure de Paris, boutons Appeler, WhatsApp et Itinéraire.
- **Carte en ligne** : catégories, filtres (végétarien, sans gluten, fait maison), fiche allergènes par plat (règlement INCO), plats épuisés barrés en direct, version imprimable / PDF.
- **Réservation de table** : formulaire intégré (couverts, date, remarque) ou redirection vers TheFork, ZenChef ou SevenRooms.
- **Privatisation** : demande de devis avec type d'événement et nombre de convives.
- **Service à table par QR code** : le client scanne le QR de sa table, ouvre la carte et peut appeler un serveur, demander l'addition ou une carafe d'eau.
- FAQ avec recherche, galerie photo, avis clients, mode clair / sombre, barre d'actions sur mobile.

| Café | Carte | Mobile, table 4 |
| --- | --- | --- |
| ![Café](docs/screenshots/site-cafe.png) | ![Carte](docs/screenshots/site-carte.png) | ![Appel de table sur mobile](docs/screenshots/mobile-table.png) |

### Back-office (`/admin`)

- **Tableau de bord** : couverts du jour, réservations à confirmer, appels de table en cours, plats épuisés, journal d'activité.
- **Service en direct** : les appels des tables arrivent en temps réel ; « Prendre en charge » puis « Résolu ».
- **Réservations** : confirmer, installer, terminer, annuler, assigner une table, contacter le client sur WhatsApp, ajouter une réservation par téléphone.
- **Carte & ruptures** : ajouter, modifier, supprimer un plat ; le marquer épuisé en un clic (visible immédiatement sur le site).
- **Privatisations** : suivi des demandes de devis.
- **QR codes des tables** : planche imprimable, un QR par table, téléchargeable en haute définition.
- **Paramètres** : note de service du jour, Wi-Fi, numéros de contact.
- Utilisable sur ordinateur, tablette et téléphone.

| Tableau de bord | Réservations | QR codes | Mobile |
| --- | --- | --- | --- |
| ![Tableau de bord](docs/screenshots/admin-tableau-de-bord.png) | ![Réservations](docs/screenshots/admin-reservations.png) | ![QR codes](docs/screenshots/admin-qr.png) | ![Back-office sur mobile](docs/screenshots/admin-mobile.png) |

---

## Démarrage rapide

Prérequis : **Node.js 22.5 ou plus récent** (le projet utilise le module SQLite intégré à Node).

```bash
git clone https://github.com/BENAZIZAMOHAMEDYACINE/restaurant-site.git
cd restaurant-site
npm install
npm run build
npm start
```

- Site public : http://localhost:3000
- Back-office : http://localhost:3000/admin (mot de passe de développement : `demo`)

La base `data/restaurant.db` est créée au premier démarrage avec deux établissements de démonstration (un café à Paris, un restaurant à Lyon). Pour repartir de zéro : `npm run db:reset`.

Pendant le développement, `npm run dev` reconstruit le front et redémarre le serveur à chaque modification.

### Commandes

| Commande | Rôle |
| --- | --- |
| `npm run build` | Compile le JavaScript et le CSS dans `public/assets/` |
| `npm start` | Démarre le serveur |
| `npm run dev` | Build + serveur en mode surveillance |
| `npm test` | Lance les tests de l'API |
| `npm run db:reset` | Supprime la base (recréée au démarrage suivant) |

---

## Configuration

Copiez `.env.example` en `.env` et remplissez-le. Le fichier est lu automatiquement au démarrage.

| Variable | Rôle | Par défaut |
| --- | --- | --- |
| `ADMIN_PASSWORD` | Mot de passe du back-office. **Obligatoire en production**, 12 caractères minimum. | `demo` en développement |
| `SESSION_SECRET` | Clé de signature des sessions. Sans elle, l'équipe est déconnectée à chaque redémarrage. | aléatoire |
| `NODE_ENV` | `production` en ligne (cookies sécurisés, mot de passe fort exigé) | `development` |
| `PORT` | Port HTTP | `3000` |
| `TRUST_PROXY` | `true` derrière Nginx, Render, Railway… | `false` |
| `DATA_DIR` | Dossier de la base SQLite | `./data` |
| `SEED_DEMO` | `false` pour démarrer sans les données de démonstration | `true` |
| `TZ_VENUE` | Fuseau horaire de l'établissement | `Europe/Paris` |

Générer un `SESSION_SECRET` :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Adapter le site à un client

1. **Textes, couleurs, photos, horaires** : objet `PRESETS` en haut de [`src/client/site.jsx`](src/client/site.jsx). Chaque établissement y a sa palette (clair / sombre), son titre, ses horaires d'ouverture (utilisés pour le statut « Ouvert / Fermé »), sa FAQ, sa galerie et ses avis.
2. **Mode démo** : passez `DEMO_MODE` à `false` dans le même fichier. Cela retire le sélecteur Café / Restaurant, l'aperçu des moteurs de réservation et le générateur de QR côté public.
3. **Carte, coordonnées et réglages** : données de départ dans [`src/seed.js`](src/seed.js), puis gestion au quotidien depuis le back-office.
4. **Avis clients** : les avis et la note affichés sont des **exemples fictifs**. Remplacez-les par de vrais avis du client avant la mise en ligne.
5. **Photos** : les images de démonstration viennent d'Unsplash. Remplacez-les par les photos du client (n'importe quelle URL en `https://`, ou des fichiers placés dans `public/`).
6. Reconstruisez : `npm run build`.

---

## Mise en ligne

### Sur un VPS (OVH, Hetzner, Scaleway…)

```bash
# sur le serveur, avec Node.js 22 installé
git clone https://github.com/BENAZIZAMOHAMEDYACINE/restaurant-site.git && cd restaurant-site
npm ci && npm run build
cp .env.example .env   # puis remplir ADMIN_PASSWORD, SESSION_SECRET, NODE_ENV=production, TRUST_PROXY=true
npm install -g pm2
pm2 start npm --name restaurant -- start
pm2 save && pm2 startup
```

Ensuite, Nginx en reverse proxy vers le port 3000, et un certificat HTTPS gratuit avec Certbot :

```nginx
server {
    server_name www.mon-restaurant.fr mon-restaurant.fr;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo certbot --nginx -d mon-restaurant.fr -d www.mon-restaurant.fr
```

**Nom de domaine** : chez le registrar (OVH, Gandi, Namecheap…), créez un enregistrement `A` pour `@` et pour `www` vers l'adresse IP du serveur.

### Avec Docker

```bash
docker build -t restaurant-site .
docker run -d --name restaurant -p 3000:3000 \
  -e ADMIN_PASSWORD='un-mot-de-passe-solide' \
  -e SESSION_SECRET='...' \
  -e TRUST_PROXY=true \
  -v restaurant-data:/data \
  restaurant-site
```

### Sur une plateforme (Render, Railway, Fly.io)

- Build : `npm ci && npm run build` · Démarrage : `npm start`
- Variables : celles du tableau ci-dessus, avec `NODE_ENV=production` et `TRUST_PROXY=true`
- **Ajoutez un disque persistant** monté sur `DATA_DIR`, sinon les réservations sont perdues à chaque déploiement.

### Sauvegardes

Toutes les données tiennent dans un seul fichier : `data/restaurant.db`. Une copie quotidienne de ce fichier (cron, ou sauvegarde du volume Docker) suffit.

---

## Sécurité

- Back-office protégé par mot de passe : session dans un cookie signé (HMAC-SHA256), `HttpOnly`, `SameSite=Strict`, `Secure` en production, valable 12 h.
- Protection CSRF : toute modification exige un en-tête que seul le back-office envoie.
- Limitation du nombre de requêtes sur la connexion (10 essais / 15 min) et sur les formulaires publics.
- Validation de toutes les données reçues (e-mail, téléphone, dates, prix, statuts, longueurs).
- L'API publique n'expose ni le Wi-Fi, ni le nom du responsable, ni le numéro d'urgence.
- Seul le dossier `public/` est servi : la base et le code source ne sont pas téléchargeables.
- En-têtes `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`.
- Police et QR codes générés en local : aucune donnée de visiteur envoyée à Google ou à un service de QR.

---

## Architecture

```
├── public/              pages HTML, favicon (+ assets/ généré par le build)
├── scripts/             build (esbuild + Tailwind) et mode dev
├── src/
│   ├── server.js        point d'entrée : configuration et démarrage
│   ├── app.js           application Express (pages, API, erreurs, en-têtes)
│   ├── db.js            connexion SQLite et schéma
│   ├── seed.js          données de démonstration
│   ├── routes/          public.js (carte, formulaires) · admin.js (back-office)
│   ├── lib/             auth, validation, limiteur, codes de dossier, dates
│   └── client/          site.jsx · admin.jsx · styles.css (React + Tailwind)
└── test/                tests de l'API (node:test)
```

**Technologies** : Node.js 22 · Express 5 · SQLite (`node:sqlite`) · React 18 · Tailwind CSS 3 · esbuild.

### API

| Méthode | Route | Accès |
| --- | --- | --- |
| `GET` | `/api/venues/:id` | public |
| `GET` | `/api/menu/:venue_id` | public |
| `POST` | `/api/reservations` | public (limité) |
| `POST` | `/api/privatizations` | public (limité) |
| `POST` | `/api/service-calls` | public (limité) |
| `POST` | `/api/auth/login` · `/api/auth/logout` | public (limité) |
| `GET` | `/api/venues` · `/api/reservations` · `/api/privatizations` · `/api/service-calls` · `/api/stats/:venue_id` | équipe |
| `PATCH` | `/api/venues/:id` · `/api/reservations/:id/status` · `/api/reservations/:id/table` · `/api/privatizations/:id` · `/api/service-calls/:id/status` · `/api/service-calls/:id/resolve` | équipe |
| `POST` `PUT` `DELETE` | `/api/menu/:venue_id/item[/:id]` · `/api/menu/:venue_id/toggle-stock/:id` | équipe |
| `DELETE` | `/api/reservations/:id` | équipe |

---

## Limites actuelles et évolutions possibles

- Pas encore d'e-mail automatique : l'équipe confirme les réservations elle-même (téléphone, WhatsApp ou e-mail).
- Un mot de passe unique pour toute l'équipe (pas de comptes individuels).
- Les textes du site public sont dans le code (`PRESETS`) ; seuls la carte et les réglages se modifient depuis le back-office.

Pistes : e-mails de confirmation, comptes par employé, acompte en ligne pour les privatisations, éditeur des textes et photos dans le back-office.

---

## Licence

Code propriétaire, tous droits réservés. Voir [LICENSE](LICENSE).
