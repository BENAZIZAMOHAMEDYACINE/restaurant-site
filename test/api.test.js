/**
 * Tests de l'API (node:test, sans dépendance).
 * Lancer : npm test
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { openDatabase } = require('../src/db');
const { createApp } = require('../src/app');
const { localDate } = require('../src/lib/dates');

let server;
let base;
let cookie = '';

before(async () => {
  const db = openDatabase(':memory:');
  const app = createApp({ db, adminPassword: 'mot-de-passe-test', sessionSecret: 'secret-test' });
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

const call = (path, { method = 'GET', body, auth = false, csrf = true } = {}) =>
  fetch(base + path, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(auth ? { Cookie: cookie } : {}),
      ...(auth && csrf ? { 'X-Requested-With': 'fetch' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

test('la carte publique est lisible', async () => {
  const res = await call('/api/menu/restaurant');
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.items.length > 0);
  assert.ok(data.categorized.Plats);
});

test("les infos publiques d'un établissement ne contiennent pas de données internes", async () => {
  const data = await (await call('/api/venues/cafe')).json();
  assert.equal(data.name, 'Kiln & Co.');
  assert.equal(data.wifi_pass, undefined);
  assert.equal(data.emergency_tel, undefined);
  assert.equal(data.manager_name, undefined);
});

test('les fichiers du serveur et la base ne sont pas téléchargeables', async () => {
  for (const path of ['/src/server.js', '/data/restaurant.db', '/package.json', '/.env']) {
    assert.equal((await call(path)).status, 404, path);
  }
});

test('le back-office exige une connexion', async () => {
  assert.equal((await call('/api/reservations')).status, 401);
  assert.equal((await call('/api/stats/restaurant')).status, 401);
  assert.equal((await call('/api/menu/restaurant/item', { method: 'POST', body: {} })).status, 401);
});

test('un mauvais mot de passe est refusé', async () => {
  const res = await call('/api/auth/login', { method: 'POST', body: { password: 'faux' } });
  assert.equal(res.status, 401);
});

test('connexion avec le bon mot de passe', async () => {
  const res = await call('/api/auth/login', { method: 'POST', body: { password: 'mot-de-passe-test' } });
  assert.equal(res.status, 200);
  cookie = res.headers.get('set-cookie').split(';')[0];
  assert.match(cookie, /^rs_session=/);
  const me = await (await call('/api/auth/me', { auth: true })).json();
  assert.equal(me.authenticated, true);
});

test('une modification sans en-tête anti-CSRF est refusée', async () => {
  const res = await call('/api/reservations/1/status', { method: 'PATCH', body: { status: 'confirme' }, auth: true, csrf: false });
  assert.equal(res.status, 403);
});

test('réservation publique : enregistrée avec un code, table non assignable', async () => {
  const res = await call('/api/reservations', {
    method: 'POST',
    body: {
      venue_id: 'restaurant',
      client_name: 'Claire Martin',
      client_email: 'Claire@Example.com',
      guest_count: 4,
      date_time: `${localDate(1)}T20:00`,
      table_number: 'Table 1',
    },
  });
  assert.equal(res.status, 201);
  const { code } = await res.json();
  assert.match(code, /^RES-[A-Z2-9]{6}$/);

  const list = await (await call('/api/reservations?venue_id=restaurant', { auth: true })).json();
  const r = list.find((x) => x.code === code);
  assert.equal(r.client_email, 'claire@example.com');
  assert.equal(r.table_number, 'Non assignée');
  assert.equal(r.date_time, `${localDate(1)} 20:00`);
  assert.equal(r.status, 'en_attente');
});

test('réservation publique : les données invalides sont refusées', async () => {
  const cases = [
    { client_email: 'pas-un-email' },
    { date_time: '2020-01-01T12:00' },
    { guest_count: 0 },
    { guest_count: 500 },
    { client_name: '' },
    { venue_id: 'inconnu' },
  ];
  for (const override of cases) {
    const body = { venue_id: 'restaurant', client_name: 'A', client_email: 'a@example.com', guest_count: 2, date_time: `${localDate(1)}T20:00`, ...override };
    const res = await call('/api/reservations', { method: 'POST', body });
    assert.ok([400, 404].includes(res.status), JSON.stringify(override));
  }
});

test("appel de table : un double appui ne crée qu'une alerte", async () => {
  const body = { venue_id: 'cafe', table_number: 7, call_type: 'addition' };
  const first = await (await call('/api/service-calls', { method: 'POST', body })).json();
  const second = await (await call('/api/service-calls', { method: 'POST', body })).json();
  assert.equal(first.id, second.id);
});

test("la liste des appels ne mélange pas les établissements", async () => {
  const calls = await (await call('/api/service-calls?venue_id=cafe', { auth: true })).json();
  assert.ok(calls.length > 0);
  assert.ok(calls.every((c) => c.venue_id === 'cafe'));
});

test('appel de table : prise en charge puis résolution', async () => {
  const calls = await (await call('/api/service-calls?venue_id=cafe', { auth: true })).json();
  const id = calls[0].id;
  assert.equal((await call(`/api/service-calls/${id}/status`, { method: 'PATCH', body: { status: 'pris_en_charge' }, auth: true })).status, 200);
  assert.equal((await call(`/api/service-calls/${id}/resolve`, { method: 'PATCH', auth: true })).status, 200);
  const after = await (await call('/api/service-calls?venue_id=cafe', { auth: true })).json();
  assert.equal(after.find((c) => c.id === id).status, 'resolu');
});

test('carte : ajout, rupture et suppression d’un plat', async () => {
  const created = await call('/api/menu/restaurant/item', {
    method: 'POST',
    auth: true,
    body: { category: 'Plats', name: 'Plat test', price: '18.5', allergens: ['Gluten'] },
  });
  assert.equal(created.status, 201);
  const { id } = await created.json();

  const menu = await (await call('/api/menu/restaurant')).json();
  const dish = menu.items.find((x) => x.id === id);
  assert.equal(dish.price, '18,50');
  assert.deepEqual(dish.allergens, ['Gluten']);

  const toggled = await (await call(`/api/menu/restaurant/toggle-stock/${id}`, { method: 'POST', auth: true })).json();
  assert.equal(toggled.is_sold_out, true);

  assert.equal((await call(`/api/menu/restaurant/item/${id}`, { method: 'DELETE', auth: true })).status, 200);
});

test('un statut de réservation inconnu est refusé', async () => {
  const res = await call('/api/reservations/1/status', { method: 'PATCH', body: { status: 'nimporte' }, auth: true });
  assert.equal(res.status, 400);
});

test('statistiques du jour', async () => {
  const stats = await (await call('/api/stats/restaurant', { auth: true })).json();
  assert.equal(typeof stats.todayCovers, 'number');
  assert.ok(stats.totalItems > 0);
  assert.ok(Array.isArray(stats.recentActivity));
});

test('déconnexion', async () => {
  const res = await call('/api/auth/logout', { method: 'POST' });
  assert.equal(res.status, 200);
  assert.match(res.headers.get('set-cookie'), /rs_session=;/);
});
