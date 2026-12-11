/**
 * Back-office de l'établissement (React).
 * Compilé par `npm run build` vers public/assets/admin.js.
 */
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import QRCode from "qrcode";

/**
 * Appel à l'API du back-office : ajoute l'en-tête anti-CSRF, renvoie le JSON
 * et lève une erreur lisible (affichée en notification) si la requête échoue.
 */
// SQLite enregistre les dates en UTC ("AAAA-MM-JJ HH:MM:SS") : on les affiche à l'heure locale.
const parseUtc = (s) => new Date(String(s).replace(" ", "T") + "Z");
const fmtTime = (d) => d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });

async function api(url, options = {}) {
  let res;
  try {
    res = await fetch(url, {
      method: options.method,
      body: options.body,
      headers: { "X-Requested-With": "fetch", ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
    });
  } catch {
    if (!options.quiet) notify("Connexion au serveur impossible", "error");
    throw new Error("network");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    window.dispatchEvent(new Event("auth:expired"));
    throw new Error("unauthorized");
  }
  if (!res.ok) {
    notify(data.error || "Une erreur est survenue", "error");
    throw new Error(data.error || "error");
  }
  return data;
}

// --- Notifications --------------------------------------------------------
function notify(text, type = "success") {
  window.dispatchEvent(new CustomEvent("notify", { detail: { text, type, id: Date.now() + Math.random() } }));
}

function Toasts() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const on = (e) => {
      setItems((x) => [...x, e.detail]);
      setTimeout(() => setItems((x) => x.filter((t) => t.id !== e.detail.id)), 3500);
    };
    window.addEventListener("notify", on);
    return () => window.removeEventListener("notify", on);
  }, []);
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[60] flex flex-col gap-2" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} role={t.type === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-sm font-semibold shadow-2xl ${t.type === "error" ? "bg-red-600 text-white" : "bg-emerald-600 text-white"}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
}

/** QR code généré dans le navigateur (aucun service externe). */
function QrImage({ url, size = 112 }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    QRCode.toDataURL(url, { width: 300, margin: 1 }).then(setSrc).catch(() => setSrc(""));
  }, [url]);
  return src ? <img src={src} alt="" width={size} height={size} style={{ width: size, height: size }} /> : <div style={{ width: size, height: size }} />;
}

// --- Connexion ------------------------------------------------------------
function Login({ onSuccess }) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: e.target.password.value }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Connexion impossible");
      onSuccess();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="grid min-h-screen place-items-center bg-zinc-950 p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl border border-zinc-800 bg-zinc-900 p-8 shadow-2xl">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-orange-600 text-xl text-white shadow-lg shadow-orange-600/30" aria-hidden>🔒</span>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-white">Espace équipe</h1>
        <p className="mt-1 text-sm text-zinc-400">Réservations, carte et appels de table.</p>
        <label className="mt-6 block text-xs font-bold text-zinc-300">Mot de passe
          <input name="password" type="password" required autoFocus autoComplete="current-password" className="mt-1.5 w-full rounded-xl border border-zinc-700 bg-zinc-950 p-3 text-sm text-white focus:border-orange-500 focus:outline-none" />
        </label>
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-red-400">{error}</p>}
        <button disabled={loading} className="mt-6 w-full rounded-xl bg-orange-600 py-3 text-sm font-bold text-white transition hover:bg-orange-500 disabled:opacity-60">
          {loading ? "Connexion…" : "Se connecter"}
        </button>
        <a href="/" className="mt-4 block text-center text-xs font-semibold text-zinc-500 hover:text-zinc-300">← Retour au site</a>
      </form>
    </div>
  );
}

function Root() {
  const [auth, setAuth] = useState(null); // null = vérification en cours
  useEffect(() => {
    fetch("/api/auth/me").then((r) => r.json()).then((d) => setAuth(d.authenticated)).catch(() => setAuth(false));
    const expired = () => setAuth(false);
    window.addEventListener("auth:expired", expired);
    return () => window.removeEventListener("auth:expired", expired);
  }, []);
  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setAuth(false);
  };
  return (
    <>
      {auth === null ? <div className="min-h-screen bg-zinc-950" /> : auth ? <AdminApp onLogout={logout} /> : <Login onSuccess={() => setAuth(true)} />}
      <Toasts />
    </>
  );
}

const ICONS = {
  dashboard: "M3 3h7v9H3zm11 0h7v5h-7zm0 9h7v9h-7zM3 16h7v5H3z",
  reservations: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
  menu: "M3 6h18M3 12h18M3 18h18M4 6v12M20 6v12",
  bell: "M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0",
  qr: "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v7M14 20h3",
  events: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z",
  plus: "M12 5v14M5 12h14",
  check: "M20 6L9 17l-5-5",
  x: "M18 6L6 18M6 6l12 12",
  phone: "M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z",
  whatsapp: "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z",
  external: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3",
  refresh: "M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
  trash: "M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
  edit: "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z",
  print: "M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v8H6z",
  clock: "M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm0 18a8 8 0 1 1 8-8 8 8 0 0 1-8 8zm1-13h-2v6l5.25 3.15.75-1.23-4.5-2.67z"
};

function Ic({ n, s = 18, className = "" }) {
  const d = ICONS[n];
  if (!d) return null;
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      {d.split("|").map((p, i) => <path key={i} d={p} />)}
    </svg>
  );
}

function AdminApp({ onLogout }) {
  const urlParams = new URLSearchParams(window.location.search);
  const [venueId, setVenueId] = useState(() => urlParams.get('venue') || 'restaurant');
  const [tab, setTab] = useState(() => urlParams.get('tab') || 'dashboard');
  
  const [venues, setVenues] = useState([]);
  const [stats, setStats] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [serviceCalls, setServiceCalls] = useState([]);
  const [privatizations, setPrivatizations] = useState([]);
  
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  // Modals
  const [showNewResModal, setShowNewResModal] = useState(false);
  const [showNewDishModal, setShowNewDishModal] = useState(false);
  const [editingDish, setEditingDish] = useState(null);
  const [assigningTableRes, setAssigningTableRes] = useState(null);

  // Filters
  const [resStatusFilter, setResStatusFilter] = useState('all');
  const [menuCatFilter, setMenuCatFilter] = useState('all');

  // Fetch all core data
  const fetchData = async () => {
    try {
      const [vRes, sRes, rRes, mRes, cRes, pRes] = await Promise.all([
        api('/api/venues', { quiet: true }),
        api(`/api/stats/${venueId}`, { quiet: true }),
        api(`/api/reservations?venue_id=${venueId}`, { quiet: true }),
        api(`/api/menu/${venueId}`, { quiet: true }),
        api(`/api/service-calls?venue_id=${venueId}`, { quiet: true }),
        api(`/api/privatizations?venue_id=${venueId}`, { quiet: true })
      ]);

      setVenues(vRes);
      setStats(sRes);
      setReservations(rRes);
      setMenuItems(mRes.items || []);
      setServiceCalls(cRes);
      setPrivatizations(pRes);
      setLastUpdate(new Date());
      setLoading(false);
    } catch {
      // serveur injoignable : on réessaie au prochain rafraîchissement
    }
  };

  // Rafraîchissement toutes les 4 secondes pour suivre la salle en direct
  // (en pause quand l'onglet n'est pas visible).
  useEffect(() => {
    fetchData();
    const interval = setInterval(() => !document.hidden && fetchData(), 4000);
    return () => clearInterval(interval);
  }, [venueId]);

  const currentVenue = venues.find(v => v.id === venueId) || { name: venueId === 'cafe' ? 'Kiln & Co.' : 'Maison Aubrac' };

  // Instant 86 / Toggle Stock
  const toggleStock = async (itemId) => {
    try {
      const res = await api(`/api/menu/${venueId}/toggle-stock/${itemId}`, { method: 'POST' });
      if (res.success) {
        notify(res.is_sold_out ? `${res.name} : marqué épuisé` : `${res.name} : de nouveau disponible`);
        setMenuItems(prev => prev.map(item => item.id === itemId ? { ...item, is_sold_out: !item.is_sold_out } : item));
        fetchData();
      }
    } catch {
      // l'erreur est déjà affichée par api()
    }
  };

  // Change reservation status
  const updateResStatus = async (id, status) => {
    try {
      await api(`/api/reservations/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
      fetchData();
    } catch {
      // l'erreur est déjà affichée par api()
    }
  };

  // Assign table
  const assignTable = async (id, tableNum) => {
    try {
      await api(`/api/reservations/${id}/table`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table_number: tableNum })
      });
      setAssigningTableRes(null);
      fetchData();
    } catch {
      // l'erreur est déjà affichée par api()
    }
  };

  // Resolve service call
  const resolveCall = async (id) => {
    try {
      await api(`/api/service-calls/${id}/resolve`, { method: 'PATCH' });
      fetchData();
    } catch {
      // l'erreur est déjà affichée par api()
    }
  };

  // Delete menu item
  const deleteDish = async (id) => {
    if (!confirm("Voulez-vous vraiment supprimer ce plat de la carte ?")) return;
    try {
      await api(`/api/menu/${venueId}/item/${id}`, { method: 'DELETE' });
      fetchData();
    } catch {
      // l'erreur est déjà affichée par api()
    }
  };

  // Filtered reservations
  const filteredReservations = reservations.filter(r => {
    if (resStatusFilter === 'all') return true;
    return r.status === resStatusFilter;
  });

  // Categories
  const categories = ['all', ...new Set(menuItems.map(i => i.category))];
  const filteredMenuItems = menuItems.filter(i => {
    if (menuCatFilter === 'all') return true;
    return i.category === menuCatFilter;
  });

  const pendingCalls = serviceCalls.filter(c => c.status !== 'resolu');

  const navItems = [
    { id: 'dashboard', label: "Vue d'ensemble", icon: 'dashboard' },
    { id: 'service', label: 'Service en direct', icon: 'bell', badge: pendingCalls.length },
    { id: 'reservations', label: 'Réservations', icon: 'reservations', badge: stats?.pendingReservations },
    { id: 'menu', label: 'Carte & ruptures', icon: 'menu', badge: stats?.soldOutCount ? `${stats.soldOutCount} épuisé${stats.soldOutCount > 1 ? 's' : ''}` : null, badgeColor: 'bg-red-500/20 text-red-400 border border-red-500/30' },
    { id: 'events', label: 'Privatisations', icon: 'events' },
    { id: 'qr', label: 'QR codes des tables', icon: 'qr' },
    { id: 'settings', label: 'Paramètres', icon: 'settings' }
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-zinc-950 font-sans">
      
      {/* ======================================================= */}
      {/* SIDEBAR NAVIGATION */}
      {/* ======================================================= */}
      <aside className="hidden md:flex w-64 border-r border-zinc-800 bg-zinc-900/60 flex-col justify-between p-4 shrink-0 overflow-y-auto">
        <div>
          {/* App Brand Header */}
          <div className="flex items-center gap-3 px-2 py-3 border-b border-zinc-800">
            <span className="h-10 w-10 rounded-xl bg-orange-600 grid place-items-center font-bold text-lg text-white shadow-lg shadow-orange-600/30">
              {venueId === 'cafe' ? '☕' : '🥩'}
            </span>
            <div>
              <h1 className="font-extrabold text-base tracking-tight leading-tight">Espace équipe</h1>
              <span className="text-xs text-zinc-400">Back-office</span>
            </div>
          </div>

          {/* Choix de l'établissement (affiché s'il y en a plusieurs) */}
          {venues.length > 1 && (
            <div className="mt-4 p-1.5 bg-zinc-950 rounded-xl border border-zinc-800/80 flex gap-1">
              {venues.map(v => (
                <button
                  key={v.id}
                  onClick={() => setVenueId(v.id)}
                  className={`flex-1 py-1.5 text-xs font-semibold rounded-lg transition-all ${venueId === v.id ? 'bg-orange-600 text-white shadow' : 'text-zinc-400 hover:text-white'}`}
                >
                  {v.name}
                </button>
              ))}
            </div>
          )}

          {/* Navigation Menu */}
          <nav className="mt-6 space-y-1">
            {navItems.map(item => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors ${tab === item.id ? 'bg-zinc-800 text-white font-bold' : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'}`}
              >
                <div className="flex items-center gap-3">
                  <Ic n={item.icon} s={18} className={tab === item.id ? 'text-orange-500' : 'text-zinc-400'} />
                  <span>{item.label}</span>
                </div>
                {item.badge ? (
                  <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${item.badgeColor || 'bg-orange-500 text-white'}`}>
                    {item.badge}
                  </span>
                ) : null}
              </button>
            ))}
          </nav>
        </div>

        {/* Bottom info & Quick links */}
        <div className="border-t border-zinc-800 pt-3">
          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-zinc-300 bg-zinc-800/60 hover:bg-zinc-800 transition"
          >
            <span className="flex items-center gap-2">
              <Ic n="external" s={14} className="text-orange-400" />
              Voir le site public
            </span>
            <span className="text-[10px] bg-zinc-700 px-1.5 py-0.5 rounded text-zinc-300">Live</span>
          </a>
          <div className="mt-3 flex items-center justify-between px-2 text-[11px] text-zinc-500">
            <span>Synchronisé</span>
            <span className="flex items-center gap-1.5 font-mono">
              <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
              {lastUpdate.toLocaleTimeString('fr-FR')}
            </span>
          </div>
        </div>
      </aside>

      {/* ======================================================= */}
      {/* MAIN WORKSPACE CONTENT */}
      {/* ======================================================= */}
      <main className="flex-1 flex flex-col overflow-y-auto bg-zinc-950">
        
        {/* Navigation mobile */}
        <div className="no-print md:hidden sticky top-0 z-20 border-b border-zinc-800 bg-zinc-900/95 backdrop-blur">
          <div className="flex items-center justify-between gap-2 px-4 pt-3">
            <div className={`flex rounded-xl border border-zinc-800 bg-zinc-950 p-1 text-xs font-semibold ${venues.length > 1 ? '' : 'invisible'}`}>
              {venues.map(v => (
                <button key={v.id} onClick={() => setVenueId(v.id)} className={`rounded-lg px-3 py-1.5 ${venueId === v.id ? 'bg-orange-600 text-white' : 'text-zinc-400'}`}>{v.name}</button>
              ))}
            </div>
            <button onClick={onLogout} className="rounded-lg px-3 py-1.5 text-xs font-semibold text-zinc-400 hover:bg-zinc-800">Déconnexion</button>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 py-2" aria-label="Sections">
            {navItems.map(item => (
              <button key={item.id} onClick={() => setTab(item.id)} className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${tab === item.id ? 'bg-zinc-800 text-white' : 'text-zinc-400'}`}>
                <Ic n={item.icon} s={14} />{item.label}
                {item.badge ? <span className="rounded-full bg-orange-500 px-1.5 text-[10px] text-white">{item.badge}</span> : null}
              </button>
            ))}
          </nav>
        </div>

        {/* Top Workspace Header */}
        <header className="border-b border-zinc-800 bg-zinc-900/40 px-4 sm:px-8 py-4 flex flex-wrap gap-3 items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-xl font-extrabold tracking-tight text-white">{currentVenue.name}</span>
            <span className="text-xs px-2.5 py-1 rounded-full bg-zinc-800 text-zinc-400 font-medium">
              {currentVenue.city}
            </span>
            {currentVenue.service_note && (
              <span className="hidden lg:inline text-xs text-amber-400/90 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full max-w-md truncate">
                📢 {currentVenue.service_note}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onLogout}
              className="hidden md:block px-3 py-2 text-xs font-semibold text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition"
            >
              Déconnexion
            </button>
            <button
              onClick={fetchData}
              title="Rafraîchir les données"
              className="p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition"
            >
              <Ic n="refresh" s={16} />
            </button>

            {tab === 'reservations' && (
              <button
                onClick={() => setShowNewResModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs shadow-lg shadow-orange-600/20 transition active:scale-95"
              >
                <Ic n="plus" s={15} />
                Nouvelle Réservation
              </button>
            )}

            {tab === 'menu' && (
              <button
                onClick={() => setShowNewDishModal(true)}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-semibold text-xs shadow-lg shadow-orange-600/20 transition active:scale-95"
              >
                <Ic n="plus" s={15} />
                Ajouter un Plat
              </button>
            )}
          </div>
        </header>

        {/* Content Body Based on Tab */}
        <div className="p-4 sm:p-8 flex-1 max-w-7xl w-full mx-auto">
          
          {/* ---------------------------------------------------- */}
          {/* 1. DASHBOARD OVERVIEW */}
          {/* ---------------------------------------------------- */}
          {tab === 'dashboard' && stats && (
            <div className="space-y-8">
              {/* KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-sm">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-xs font-semibold uppercase tracking-wider">Couverts Aujourd'hui</span>
                    <Ic n="reservations" s={18} className="text-orange-500" />
                  </div>
                  <p className="mt-2 text-4xl font-extrabold text-white tracking-tight">{stats.todayCovers}</p>
                  <p className="mt-1 text-xs text-zinc-400">{stats.todayReservations} réservations prévues</p>
                </div>

                <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-sm">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-xs font-semibold uppercase tracking-wider">En Attente Confirmation</span>
                    <Ic n="clock" s={18} className="text-amber-500" />
                  </div>
                  <p className="mt-2 text-4xl font-extrabold text-amber-400 tracking-tight">{stats.pendingReservations}</p>
                  <button onClick={() => setTab('reservations')} className="mt-1 text-xs text-amber-500 underline font-medium">
                    Traiter les demandes →
                  </button>
                </div>

                <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-sm">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-xs font-semibold uppercase tracking-wider">Appels Tables en Direct</span>
                    <span className="relative flex h-3 w-3">
                      {stats.activeCalls > 0 && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>}
                      <span className={`relative inline-flex rounded-full h-3 w-3 ${stats.activeCalls > 0 ? 'bg-red-500' : 'bg-emerald-500'}`}></span>
                    </span>
                  </div>
                  <p className="mt-2 text-4xl font-extrabold text-white tracking-tight">{stats.activeCalls}</p>
                  <button onClick={() => setTab('service')} className="mt-1 text-xs text-zinc-400 hover:text-white underline font-medium">
                    Voir les appels de salle →
                  </button>
                </div>

                <div className="p-5 rounded-2xl bg-zinc-900 border border-zinc-800 shadow-sm">
                  <div className="flex items-center justify-between text-zinc-400">
                    <span className="text-xs font-semibold uppercase tracking-wider">Ruptures Actives (86)</span>
                    <Ic n="menu" s={18} className="text-red-400" />
                  </div>
                  <p className={`mt-2 text-4xl font-extrabold tracking-tight ${stats.soldOutCount > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                    {stats.soldOutCount}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">sur {stats.totalItems} références à la carte</p>
                </div>
              </div>

              {/* Active Service Calls Alert Banner if any */}
              {pendingCalls.length > 0 && (
                <div className="p-5 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <span className="h-10 w-10 rounded-full bg-red-500 text-white grid place-items-center font-bold text-lg pulse-ring">
                      🔔
                    </span>
                    <div>
                      <h3 className="font-bold text-red-300 text-sm">
                        {pendingCalls.length} appel(s) client actif(s) en salle
                      </h3>
                      <p className="text-xs text-red-200/70">
                        Table(s) : {pendingCalls.map(c => `Table ${c.table_number} (${c.call_type})`).join(', ')}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setTab('service')}
                    className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl transition"
                  >
                    Prendre en charge
                  </button>
                </div>
              )}

              {/* Live Activity & Quick Actions Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Activity Log */}
                <div className="lg:col-span-2 p-6 rounded-2xl bg-zinc-900 border border-zinc-800">
                  <h3 className="font-bold text-base text-white mb-4 flex items-center justify-between">
                    <span>Journal d'activité en direct</span>
                    <span className="text-xs font-normal text-zinc-400">10 derniers événements</span>
                  </h3>
                  <div className="space-y-3">
                    {stats.recentActivity && stats.recentActivity.length ? (
                      stats.recentActivity.map(log => (
                        <div key={log.id} className="flex items-start justify-between py-2.5 border-b border-zinc-800/60 last:border-0 text-sm">
                          <div>
                            <p className="font-semibold text-zinc-200">{log.action}</p>
                            {log.details && <p className="text-xs text-zinc-400 mt-0.5">{log.details}</p>}
                          </div>
                          <span className="text-[11px] text-zinc-500 font-mono shrink-0 ml-4">
                            {fmtTime(parseUtc(log.created_at))}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-zinc-500">Aucune activité enregistrée récemment.</p>
                    )}
                  </div>
                </div>

                {/* Quick Staff Controls */}
                <div className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4">
                  <h3 className="font-bold text-base text-white">Raccourcis Équipe</h3>
                  
                  <div className="p-4 rounded-xl bg-zinc-950 border border-zinc-800">
                    <span className="text-xs font-bold text-zinc-400 uppercase tracking-wider block">Wi-Fi Salle Clients</span>
                    <p className="mt-1 font-mono text-sm text-zinc-200">{currentVenue.wifi_network}</p>
                    <p className="font-mono text-xs text-orange-400 mt-0.5">Clé : {currentVenue.wifi_pass}</p>
                  </div>

                  <div className="space-y-2">
                    <button
                      onClick={() => setTab('reservations')}
                      className="w-full py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700/80 text-left text-xs font-semibold text-zinc-200 flex items-center justify-between transition"
                    >
                      <span>Voir les réservations du service</span>
                      <span className="text-orange-400">→</span>
                    </button>
                    <button
                      onClick={() => setTab('menu')}
                      className="w-full py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700/80 text-left text-xs font-semibold text-zinc-200 flex items-center justify-between transition"
                    >
                      <span>Gérer les ruptures (Instant 86)</span>
                      <span className="text-orange-400">→</span>
                    </button>
                    <button
                      onClick={() => setTab('qr')}
                      className="w-full py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700/80 text-left text-xs font-semibold text-zinc-200 flex items-center justify-between transition"
                    >
                      <span>Imprimer planche QR codes tables</span>
                      <span className="text-orange-400">→</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------- */}
          {/* 2. LIVE FLOOR & SERVICE CALLS */}
          {/* ---------------------------------------------------- */}
          {tab === 'service' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-white tracking-tight">Appels en Salle & Clochettes</h2>
                  <p className="text-xs text-zinc-400 mt-1">Demandes envoyées en direct par les clients depuis les QR codes de tables</p>
                </div>
                <span className="text-xs bg-zinc-800 px-3 py-1.5 rounded-lg text-zinc-300 font-mono">
                  {pendingCalls.length} appel(s) en attente
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {serviceCalls.map(call => {
                  const isPending = call.status === 'en_attente';
                  const isTaken = call.status === 'pris_en_charge';
                  const isResolved = call.status === 'resolu';

                  const callLabels = {
                    serveur: '🛎️ Appel Serveur',
                    addition: '💳 Demande d\'addition',
                    eau: '💧 Carafe d\'eau',
                    autre: '💬 Demande client'
                  };

                  return (
                    <div
                      key={call.id}
                      className={`p-5 rounded-2xl border transition-all ${isPending ? 'bg-red-500/10 border-red-500/40 shadow-lg shadow-red-500/10' : isTaken ? 'bg-amber-500/10 border-amber-500/30' : 'bg-zinc-900 border-zinc-800 opacity-60'}`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-xl bg-zinc-950 font-mono font-extrabold text-base text-white border border-zinc-800">
                          Table {call.table_number}
                        </span>
                        <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${isPending ? 'bg-red-500 text-white' : isTaken ? 'bg-amber-500 text-zinc-950' : 'bg-zinc-800 text-zinc-400'}`}>
                          {isPending ? 'EN ATTENTE' : isTaken ? 'EN COURS' : 'RÉSOLU'}
                        </span>
                      </div>

                      <p className="mt-4 font-bold text-lg text-white">
                        {callLabels[call.call_type] || call.call_type}
                      </p>
                      <p className="mt-1 text-xs text-zinc-400 font-mono">
                        Reçu à {fmtTime(parseUtc(call.created_at))}
                      </p>

                      {!isResolved && (
                        <div className="mt-5 flex gap-2">
                          {isPending && (
                            <button
                              onClick={async () => {
                                await api(`/api/service-calls/${call.id}/status`, {
                                  method: 'PATCH',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ status: 'pris_en_charge' })
                                });
                                fetchData();
                              }}
                              className="flex-1 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white transition"
                            >
                              Prendre en charge
                            </button>
                          )}
                          <button
                            onClick={() => resolveCall(call.id)}
                            className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition"
                          >
                            ✓ Marquer résolu
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {serviceCalls.length === 0 && (
                <div className="p-16 text-center rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400">
                  <p className="text-3xl">☕</p>
                  <p className="mt-2 font-bold text-white">Aucun appel actif en salle pour le moment</p>
                  <p className="text-xs text-zinc-500 mt-1">Dès qu'un client scanne son QR code à table pour appeler un serveur, l'alerte retentira ici.</p>
                </div>
              )}
            </div>
          )}

          {/* ---------------------------------------------------- */}
          {/* 3. RESERVATIONS MANAGEMENT */}
          {/* ---------------------------------------------------- */}
          {tab === 'reservations' && (
            <div className="space-y-6">
              {/* Filter Pills */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'all', label: 'Toutes' },
                    { id: 'en_attente', label: 'En attente' },
                    { id: 'confirme', label: 'Confirmées' },
                    { id: 'installe', label: 'Installé en salle' },
                    { id: 'termine', label: 'Terminé' },
                    { id: 'annule', label: 'Annulées' }
                  ].map(f => (
                    <button
                      key={f.id}
                      onClick={() => setResStatusFilter(f.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${resStatusFilter === f.id ? 'bg-orange-600 text-white shadow' : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white'}`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <span className="text-xs text-zinc-400 font-mono">
                  {filteredReservations.length} réservation(s) affichée(s)
                </span>
              </div>

              {/* Table of Reservations */}
              <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/60 shadow">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-900 text-xs font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
                    <tr>
                      <th className="px-5 py-3.5">Code</th>
                      <th className="px-5 py-3.5">Client</th>
                      <th className="px-5 py-3.5">Date & Heure</th>
                      <th className="px-5 py-3.5">Couverts</th>
                      <th className="px-5 py-3.5">Table</th>
                      <th className="px-5 py-3.5">Statut</th>
                      <th className="px-5 py-3.5 text-right">Actions Rapides</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70">
                    {filteredReservations.map(res => {
                      const statusBadges = {
                        en_attente: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
                        confirme: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
                        installe: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
                        termine: 'bg-zinc-800 text-zinc-400',
                        annule: 'bg-red-500/20 text-red-400 line-through'
                      };

                      const whatsappUrl = `https://wa.me/${res.client_phone?.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Bonjour ${res.client_name}, nous confirmons avec plaisir votre réservation chez ${currentVenue.name} pour le ${res.date_time} (${res.guest_count} pers.). À très bientôt !`)}`;

                      return (
                        <tr key={res.id} className="hover:bg-zinc-800/30 transition">
                          <td className="px-5 py-4 font-mono font-bold text-xs text-orange-400">{res.code}</td>
                          <td className="px-5 py-4">
                            <p className="font-bold text-white">{res.client_name}</p>
                            <p className="text-xs text-zinc-400">{res.client_email}</p>
                            {res.client_phone && <p className="text-xs text-zinc-400 font-mono mt-0.5">{res.client_phone}</p>}
                            {res.notes && <p className="text-xs text-amber-400/90 mt-1 italic">Note: {res.notes}</p>}
                          </td>
                          <td className="px-5 py-4 font-mono text-zinc-200">{res.date_time}</td>
                          <td className="px-5 py-4 font-bold text-white">
                            <span className="px-2.5 py-1 rounded-lg bg-zinc-800 text-xs">{res.guest_count} pers.</span>
                          </td>
                          <td className="px-5 py-4">
                            <button
                              onClick={() => setAssigningTableRes(res)}
                              className="text-xs font-mono font-semibold px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700/60"
                            >
                              {res.table_number || 'Assigner'} ✎
                            </button>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${statusBadges[res.status] || 'bg-zinc-800'}`}>
                              {res.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right space-x-1 shrink-0">
                            {res.status === 'en_attente' && (
                              <button
                                onClick={() => updateResStatus(res.id, 'confirme')}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition"
                              >
                                Confirmer
                              </button>
                            )}
                            {res.status === 'confirme' && (
                              <button
                                onClick={() => updateResStatus(res.id, 'installe')}
                                className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs transition"
                              >
                                Installer
                              </button>
                            )}
                            {res.status === 'installe' && (
                              <button
                                onClick={() => updateResStatus(res.id, 'termine')}
                                className="px-2.5 py-1 rounded-lg bg-zinc-700 hover:bg-zinc-600 text-white font-bold text-xs transition"
                              >
                                Libérer Table
                              </button>
                            )}
                            {res.client_phone && (
                              <a
                                href={whatsappUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-block p-1.5 rounded-lg bg-emerald-600/20 text-emerald-400 hover:bg-emerald-600/30 transition align-middle"
                                title="Envoyer confirmation WhatsApp"
                              >
                                <Ic n="whatsapp" s={15} />
                              </a>
                            )}
                            {res.status !== 'annule' && (
                              <button
                                onClick={() => updateResStatus(res.id, 'annule')}
                                className="p-1.5 rounded-lg bg-red-600/20 text-red-400 hover:bg-red-600/30 transition align-middle"
                                title="Annuler"
                              >
                                <Ic n="x" s={15} />
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ---------------------------------------------------- */}
          {/* 4. MENU & STOCK MANAGEMENT (INSTANT 86) */}
          {/* ---------------------------------------------------- */}
          {tab === 'menu' && (
            <div className="space-y-6">
              {/* Category Filter and Stats */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                  {categories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setMenuCatFilter(cat)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${menuCatFilter === cat ? 'bg-orange-600 text-white shadow' : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white'}`}
                    >
                      {cat === 'all' ? 'Toutes les catégories' : cat}
                    </button>
                  ))}
                </div>

                <p className="text-xs text-zinc-400">
                  💡 Cliquez sur le switch pour marquer instantanément un plat comme <b className="text-red-400">Épuisé</b> ou <b className="text-emerald-400">Disponible</b> sur le site client.
                </p>
              </div>

              {/* Menu Items Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMenuItems.map(item => (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border transition-all ${item.is_sold_out ? 'bg-red-950/20 border-red-500/30' : 'bg-zinc-900 border-zinc-800'}`}
                  >
                    <div className="flex gap-4">
                      {item.img && (
                        <img
                          src={item.img}
                          alt={item.name}
                          className={`h-20 w-20 rounded-xl object-cover shrink-0 ${item.is_sold_out ? 'grayscale opacity-60' : ''}`}
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className={`font-bold text-base truncate ${item.is_sold_out ? 'line-through text-red-400' : 'text-white'}`}>
                            {item.name}
                          </h4>
                          <span className="font-mono font-bold text-orange-400 shrink-0">{item.price} €</span>
                        </div>
                        <span className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">{item.category}</span>
                        <p className="text-xs text-zinc-400 line-clamp-2 mt-1">{item.description}</p>
                      </div>
                    </div>

                    {/* Allergen & Dietary Badges */}
                    <div className="mt-3 flex flex-wrap gap-1">
                      {item.is_veg && <span className="text-[10px] bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full font-medium">Végé</span>}
                      {item.is_gluten_free && <span className="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full font-medium">Sans Gluten</span>}
                      {item.is_homemade && <span className="text-[10px] bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full font-medium">Fait Maison</span>}
                      {item.allergens && item.allergens.map((al, idx) => (
                        <span key={idx} className="text-[10px] bg-zinc-800 text-zinc-400 px-2 py-0.5 rounded-full">
                          {al}
                        </span>
                      ))}
                    </div>

                    {/* Stock Switch and Actions */}
                    <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={!item.is_sold_out}
                          onChange={() => toggleStock(item.id)}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-red-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600 relative"></div>
                        <span className={`text-xs font-bold ${item.is_sold_out ? 'text-red-400' : 'text-emerald-400'}`}>
                          {item.is_sold_out ? 'Épuisé (86)' : 'En Stock'}
                        </span>
                      </label>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setEditingDish(item)}
                          className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800"
                          title="Modifier"
                        >
                          <Ic n="edit" s={15} />
                        </button>
                        <button
                          onClick={() => deleteDish(item.id)}
                          className="p-1.5 text-zinc-400 hover:text-red-400 rounded-lg hover:bg-zinc-800"
                          title="Supprimer"
                        >
                          <Ic n="trash" s={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ---------------------------------------------------- */}
          {/* 5. PRIVATIZATION INQUIRIES */}
          {/* ---------------------------------------------------- */}
          {tab === 'events' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white tracking-tight">Demandes de Privatisation & Événements</h2>
                <p className="text-xs text-zinc-400 mt-1">Devis et demandes envoyées depuis le formulaire public du site</p>
              </div>

              <div className="space-y-4">
                {privatizations.map(priv => (
                  <div key={priv.id} className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                    <div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs font-bold text-orange-400">{priv.code}</span>
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-zinc-800 font-semibold text-zinc-300">
                          {priv.event_type}
                        </span>
                        <span className="text-xs text-emerald-400 font-bold">
                          {priv.guest_count} convives
                        </span>
                      </div>
                      <h3 className="mt-2 text-lg font-bold text-white">{priv.client_name}</h3>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        {priv.client_email} {priv.client_phone && `· ${priv.client_phone}`}
                      </p>
                      <p className="text-xs text-zinc-300 font-mono mt-2">
                        Date souhaitée : <b className="text-white">{priv.desired_date}</b>
                      </p>
                      {priv.notes && (
                        <p className="mt-2 text-xs text-zinc-400 italic bg-zinc-950 p-2.5 rounded-xl border border-zinc-800">
                          "{priv.notes}"
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-end gap-3 shrink-0">
                      <select
                        value={priv.status}
                        onChange={async (e) => {
                          await api(`/api/privatizations/${priv.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: e.target.value })
                          });
                          fetchData();
                        }}
                        className="bg-zinc-950 border border-zinc-700 text-xs font-semibold rounded-xl px-3 py-2 text-white"
                      >
                        <option value="nouveau">Nouveau dossier</option>
                        <option value="devis_envoye">Devis envoyé</option>
                        <option value="confirme">Confirmé / Acompte reçu</option>
                        <option value="refuse">Refusé / Annulé</option>
                      </select>

                      {priv.client_phone && (
                        <a
                          href={`https://wa.me/${priv.client_phone?.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Bonjour ${priv.client_name}, nous faisons suite à votre demande de privatisation pour le ${priv.desired_date} chez ${currentVenue.name}.`)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 transition"
                        >
                          <Ic n="whatsapp" s={15} /> Contacter
                        </a>
                      )}
                    </div>
                  </div>
                ))}

                {privatizations.length === 0 && (
                  <p className="py-12 text-center text-sm text-zinc-500">Aucune demande de privatisation reçue pour le moment.</p>
                )}
              </div>
            </div>
          )}

          {/* ---------------------------------------------------- */}
          {/* 6. HUB QR CODES TABLES */}
          {/* ---------------------------------------------------- */}
          {tab === 'qr' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-2xl font-bold text-white tracking-tight">Générateur & Planche QR Codes</h2>
                  <p className="text-xs text-zinc-400 mt-1">Chaque QR code ouvre la carte avec le numéro de table pré-rempli et permet d'appeler le serveur.</p>
                </div>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-semibold text-xs transition"
                >
                  <Ic n="print" s={15} /> Imprimer la planche
                </button>
              </div>

              {/* QR Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {Array.from({ length: venueId === 'cafe' ? 12 : 18 }, (_, idx) => idx + 1).map(num => {
                  const qrUrl = `${location.origin}/?key=${venueId === 'cafe' ? 'Café' : 'Restaurant'}&table=${num}#carte`;

                  return (
                    <div key={num} className="p-4 rounded-2xl bg-zinc-900 border border-zinc-800 flex flex-col items-center text-center shadow">
                      <span className="font-mono font-bold text-xs text-zinc-400 uppercase">Table</span>
                      <span className="text-2xl font-black text-white">{num}</span>
                      <div className="mt-3 bg-white p-2 rounded-xl shadow-inner">
                        <QrImage url={qrUrl} />
                      </div>
                      <div className="mt-3 flex gap-2 w-full">
                        <a
                          href={qrUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-zinc-300"
                        >
                          Tester
                        </a>
                        <a
                          href="#"
                          onClick={async (e) => {
                            e.preventDefault();
                            const a = document.createElement('a');
                            a.href = await QRCode.toDataURL(qrUrl, { width: 1000, margin: 2 });
                            a.download = `qr-table-${num}.png`;
                            a.click();
                          }}
                          className="p-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-orange-400"
                          title="Télécharger PNG"
                        >
                          ⬇
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ---------------------------------------------------- */}
          {/* 7. SETTINGS & SERVICE NOTE */}
          {/* ---------------------------------------------------- */}
          {tab === 'settings' && currentVenue && (
            <div className="max-w-2xl space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-white tracking-tight">Paramètres de l'Établissement</h2>
                <p className="text-xs text-zinc-400 mt-1">Configurez les notes du service, le Wi-Fi et les coordonnées</p>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = e.target;
                  const body = {
                    service_note: form.service_note.value,
                    wifi_network: form.wifi_network.value,
                    wifi_pass: form.wifi_pass.value,
                    manager_name: form.manager_name.value,
                    emergency_tel: form.emergency_tel.value,
                    whatsapp: form.whatsapp.value
                  };
                  await api(`/api/venues/${venueId}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                  });
                  notify("Paramètres enregistrés");
                  fetchData();
                }}
                className="p-6 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-4"
              >
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">📢 Note de service du jour</label>
                  <textarea
                    name="service_note"
                    defaultValue={currentVenue.service_note}
                    rows="3"
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-orange-500"
                    placeholder="Ex: Torréfaction fraîche du lundi..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-300 mb-1">Nom Réseau Wi-Fi</label>
                    <input
                      name="wifi_network"
                      defaultValue={currentVenue.wifi_network}
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-300 mb-1">Mot de passe Wi-Fi</label>
                    <input
                      name="wifi_pass"
                      defaultValue={currentVenue.wifi_pass}
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-zinc-300 mb-1">Responsable en salle</label>
                    <input
                      name="manager_name"
                      defaultValue={currentVenue.manager_name}
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-zinc-300 mb-1">Téléphone d'urgence</label>
                    <input
                      name="emergency_tel"
                      defaultValue={currentVenue.emergency_tel}
                      className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">Numéro WhatsApp Établissement</label>
                  <input
                    name="whatsapp"
                    defaultValue={currentVenue.whatsapp}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2.5 text-sm text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-sm transition shadow-lg shadow-orange-600/30"
                >
                  Enregistrer les modifications
                </button>
              </form>
            </div>
          )}
        </div>
      </main>

      {/* ======================================================= */}
      {/* MODALS */}
      {/* ======================================================= */}

      {/* New Reservation Modal */}
      {showNewResModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-7 max-w-md w-full shadow-2xl">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-bold text-lg text-white">Ajouter une Réservation</h3>
              <button onClick={() => setShowNewResModal(false)} className="text-zinc-400 hover:text-white">✕</button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = e.target;
                await api('/api/reservations', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    venue_id: venueId,
                    client_name: f.name.value,
                    client_email: f.email.value,
                    client_phone: f.phone.value,
                    guest_count: f.guests.value,
                    date_time: f.when.value,
                    table_number: f.table.value || 'Non assignée',
                    notes: f.notes.value
                  })
                });
                setShowNewResModal(false);
                fetchData();
              }}
              className="mt-4 space-y-3"
            >
              <label className="block text-xs font-bold text-zinc-300">Nom du client
                <input required name="name" className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-sm text-white" />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-bold text-zinc-300">E-mail
                  <input required name="email" type="email" className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-sm text-white" />
                </label>
                <label className="block text-xs font-bold text-zinc-300">Téléphone
                  <input name="phone" className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-sm text-white" />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-bold text-zinc-300">Couverts
                  <input required name="guests" type="number" defaultValue="2" min="1" className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-sm text-white" />
                </label>
                <label className="block text-xs font-bold text-zinc-300">Table (optionnel)
                  <input name="table" placeholder="Ex: Table 4" className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-sm text-white" />
                </label>
              </div>
              <label className="block text-xs font-bold text-zinc-300">Date et heure
                <input required name="when" type="datetime-local" className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-sm text-white" />
              </label>
              <label className="block text-xs font-bold text-zinc-300">Note interne
                <input name="notes" placeholder="Régime, anniversaire..." className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-sm text-white" />
              </label>
              <button type="submit" className="w-full mt-4 py-2.5 bg-orange-600 hover:bg-orange-500 font-bold text-white text-sm rounded-xl">
                Créer la réservation
              </button>
            </form>
          </div>
        </div>
      )}

      {/* New / Edit Dish Modal */}
      {(showNewDishModal || editingDish) && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-7 max-w-lg w-full shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="font-bold text-lg text-white">
                {editingDish ? 'Modifier le Plat' : 'Ajouter un Plat au Menu'}
              </h3>
              <button onClick={() => { setShowNewDishModal(false); setEditingDish(null); }} className="text-zinc-400 hover:text-white">✕</button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const f = e.target;
                const body = {
                  category: f.category.value,
                  name: f.name.value,
                  description: f.description.value,
                  price: f.price.value,
                  is_veg: f.is_veg.checked,
                  is_gluten_free: f.is_gluten_free.checked,
                  is_homemade: f.is_homemade.checked,
                  img: f.img.value,
                  allergens: f.allergens.value ? f.allergens.value.split(',').map(s => s.trim()) : []
                };
                if (editingDish) {
                  await api(`/api/menu/${venueId}/item/${editingDish.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                  });
                } else {
                  await api(`/api/menu/${venueId}/item`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body)
                  });
                }
                setShowNewDishModal(false);
                setEditingDish(null);
                fetchData();
              }}
              className="mt-4 space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-bold text-zinc-300">Catégorie
                  <input required name="category" defaultValue={editingDish?.category || (venueId === 'cafe' ? 'Cafés' : 'Plats')} className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-sm text-white" />
                </label>
                <label className="block text-xs font-bold text-zinc-300">Prix (€)
                  <input required name="price" defaultValue={editingDish?.price || '15,00'} className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-sm text-white" />
                </label>
              </div>
              <label className="block text-xs font-bold text-zinc-300">Nom du plat
                <input required name="name" defaultValue={editingDish?.name || ''} className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-sm text-white" />
              </label>
              <label className="block text-xs font-bold text-zinc-300">Description
                <textarea name="description" defaultValue={editingDish?.description || ''} rows="2" className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-sm text-white" />
              </label>
              <label className="block text-xs font-bold text-zinc-300">URL Photo (Unsplash ou lien direct)
                <input name="img" defaultValue={editingDish?.img || ''} className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-sm text-white font-mono text-xs" />
              </label>
              <label className="block text-xs font-bold text-zinc-300">Allergènes déclarés (séparés par virgule)
                <input name="allergens" defaultValue={editingDish?.allergens?.join(', ') || ''} placeholder="Ex: Lactose, Gluten, Fruits à coque" className="mt-1 w-full bg-zinc-950 border border-zinc-700 rounded-xl p-2 text-sm text-white" />
              </label>
              <div className="flex gap-4 pt-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                  <input type="checkbox" name="is_veg" defaultChecked={editingDish?.is_veg} /> Végétarien
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                  <input type="checkbox" name="is_gluten_free" defaultChecked={editingDish?.is_gluten_free} /> Sans Gluten
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
                  <input type="checkbox" name="is_homemade" defaultChecked={editingDish?.is_homemade} /> Fait Maison
                </label>
              </div>
              <button type="submit" className="w-full mt-4 py-2.5 bg-orange-600 hover:bg-orange-500 font-bold text-white text-sm rounded-xl">
                {editingDish ? 'Sauvegarder les modifications' : 'Ajouter le plat'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Assign Table Modal */}
      {assigningTableRes && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="font-bold text-base text-white">Assigner une table</h3>
            <p className="text-xs text-zinc-400 mt-1">Client : {assigningTableRes.client_name} ({assigningTableRes.guest_count} pers.)</p>
            <div className="mt-4 grid grid-cols-4 gap-2">
              {Array.from({ length: 16 }, (_, i) => `Table ${i + 1}`).map(tNum => (
                <button
                  key={tNum}
                  onClick={() => assignTable(assigningTableRes.id, tNum)}
                  className={`py-2 text-xs font-bold rounded-xl border transition ${assigningTableRes.table_number === tNum ? 'bg-orange-600 text-white border-orange-500' : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:bg-zinc-800'}`}
                >
                  {tNum.replace('Table ', 'T')}
                </button>
              ))}
            </div>
            <button
              onClick={() => setAssigningTableRes(null)}
              className="w-full mt-4 py-2 bg-zinc-800 text-xs font-semibold text-zinc-300 rounded-xl"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

    </div>
  );
}

createRoot(document.getElementById("root")).render(<Root />);
