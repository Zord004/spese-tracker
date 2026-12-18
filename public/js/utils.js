/** Neutralizza HTML nei testi inseriti dall'utente. @param {*} s @returns {string} */
export function escapeHtml(s) { return typeof s !== "string" ? "" : s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
/** Formato euro italiano; da 1000 in su arrotonda all'unità. @param {number} n @returns {string} */
export function formatCurrency(n) { return new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR", maximumFractionDigits: Math.abs(n) >= 1000 ? 0 : 2 }).format(n); }
/** @param {string|Date} d @returns {string} chiave YYYY-MM */
export function monthKey(d) {
  // Per le date "YYYY-MM-DD" si estrae direttamente (niente Date = niente slittamenti di fuso:
  // new Date("2026-01-01") è mezzanotte UTC e in fusi a ovest scivolerebbe al mese/anno prima).
  if (typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d)) return d.slice(0, 7);
  const t = new Date(d); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`;
}
/** @param {string} k chiave YYYY-MM @returns {string} es. "Gen 2026" */
export function monthLabel(k) { const [y, m] = k.split("-"); return ["Gen","Feb","Mar","Apr","Mag","Giu","Lug","Ago","Set","Ott","Nov","Dic"][+m-1] + " " + y; }
/** @param {string} k chiave YYYY-MM @returns {string} es. "Gen" */
export function monthShort(k) { const [, m] = k.split("-"); return ["Gen","Feb","Mar","Apr","Mag","Giu","Lug","Ago","Set","Ott","Nov","Dic"][+m-1]; }
/** @param {string|Date} d @param {number} n @returns {Date} */
export function addMonths(d, n) {
  // Aritmetica sul calendario in UTC: il risultato non dipende dal fuso orario del dispositivo
  // (new Date("2026-03-01") è mezzanotte UTC e in fusi a ovest scivolerebbe al giorno prima).
  // Il giorno viene limitato all'ultimo del mese di arrivo (31 gen + 1 mese = 28 feb).
  // Si legge con .toISOString().slice(0, 10) (o .slice(0, 7) per il mese).
  const p = parseISO(d) || (() => { const t = new Date(d); return { y: t.getFullYear(), m: t.getMonth(), d: t.getDate() }; })();
  const target = new Date(Date.UTC(p.y, p.m + n, 1));
  const last = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(p.d, last));
  return target;
}
/** Scompone "YYYY-MM-DD" (anche con orario in coda) senza passare da Date. @param {string|Date} d */
function parseISO(d) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d)); return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null; }
/** @returns {string} data odierna YYYY-MM-DD */
export function todayISO() { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`; }
/** @returns {string} chiave del mese corrente YYYY-MM (locale) */
export function currentMonthKey() { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}`; }
/** @returns {number} */
export function currentYear() { return new Date().getFullYear(); }
/** @param {string} d @returns {string} */
export function formatDate(d) {
  const p = parseISO(d); if (!p) return "";
  // Differenza in giorni di CALENDARIO rispetto a oggi (locale), non in ore: tra mezzanotte e le 2
  // una data odierna non deve risultare "nel futuro" né "ieri".
  const t = new Date();
  const diffDays = Math.round((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) - Date.UTC(p.y, p.m, p.d)) / 86400000);
  const date = new Date(p.y, p.m, p.d);
  if (diffDays < 0) return date.toLocaleDateString("it-IT", { day: "numeric", month: "short" }); // data futura
  if (diffDays === 0) return "Oggi";
  if (diffDays === 1) return "Ieri";
  if (diffDays < 7) return `${diffDays}g fa`;
  return date.toLocaleDateString("it-IT", { day: "numeric", month: "short" });
}
/** @param {string} d @returns {string} */
export function formatDateLong(d) { const p = parseISO(d); return p ? new Date(p.y, p.m, p.d).toLocaleDateString("it-IT") : ""; }

/** Piccola icona informativa: al tocco mostra la spiegazione (usa il tooltip condiviso dei grafici). @param {string} tip */
export function infoBtn(tip) { return `<button class="info-i" data-tip="${escapeHtml(tip)}" aria-label="Informazioni">i</button>`; }
