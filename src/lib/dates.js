/**
 * Petites aides de dates, toujours dans le fuseau de l'établissement
 * (Europe/Paris par défaut, modifiable avec la variable TZ_VENUE).
 */
const TZ = process.env.TZ_VENUE || 'Europe/Paris';

/** Date locale au format AAAA-MM-JJ, décalée de `offsetDays` jours. */
function localDate(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86_400_000);
  // en-CA donne directement le format AAAA-MM-JJ
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

module.exports = { localDate, TZ };
