// Palette categoria — tinte desaturate, coerenti col tema istituzionale
export const CATEGORIES = [
  { id: "Cibo",          icon: "•", color: "#c56a3f" },
  { id: "Tecnologia",    icon: "•", color: "#3f6098" },
  { id: "Casa",          icon: "•", color: "#9a7c3b" },
  { id: "Auto/Moto",     icon: "•", color: "#a34d4d" },
  { id: "Salute",        icon: "•", color: "#4f8a6b" },
  { id: "Abbigliamento", icon: "•", color: "#7a5c96" },
  { id: "Svago",         icon: "•", color: "#9c5a78" },
  { id: "Formazione",    icon: "•", color: "#4a7a96" },
  { id: "Altro",         icon: "•", color: "#7c8a99" },
];

export const INCOME_CATEGORIES = [
  { id: "Stipendio", icon: "•", color: "#1a7048" },
  { id: "Bonus",     icon: "•", color: "#1a7048" },
  { id: "Mancia",    icon: "•", color: "#9a7c3b" },
  { id: "Rimborso",  icon: "•", color: "#4a7a96" },
  { id: "Regalo",    icon: "•", color: "#9c5a78" },
  { id: "Vendita",   icon: "•", color: "#7a5c96" },
  { id: "Altro",     icon: "•", color: "#7c8a99" },
];

export const AMORT_OPTIONS = [
  { value: 1, label: "—" },
  { value: 3, label: "3m" },
  { value: 6, label: "6m" },
  { value: 12, label: "12m" },
  { value: 24, label: "24m" },
  { value: 36, label: "36m" },
  { value: 60, label: "60m" },
  { value: "custom", label: "Custom" },
];

export const RECURRENCE_OPTIONS = [
  { value: "Nessuna",      label: "Nessuna" },
  { value: "Giornaliera",  label: "Ogni giorno" },
  { value: "Mensile",      label: "Ogni mese" },
  { value: "Trimestrale",  label: "Ogni trimestre" },
  { value: "Annuale",      label: "Ogni anno" },
  { value: "custom",       label: "Custom" },
];

export const NATURE_OPTIONS = [
  { value: "variabile", label: "Variabile" },
  { value: "fisso",     label: "Fisso" },
];

export const TYPE_OPTIONS = [
  { value: "spesa",   label: "Spesa" },
  { value: "entrata", label: "Entrata" },
];

export const DEDUCTION_DEFAULTS = {
  "Salute": 19, "Casa": 50, "Formazione": 19,
  "Auto/Moto": 0, "Tecnologia": 0, "Abbigliamento": 0, "Svago": 0, "Cibo": 0, "Altro": 0,
};

export const DEFAULT_CATEGORY = "Altro";

// Valute supportate per la multi-valuta (il server converte in EUR)
export const CURRENCIES = ["EUR", "USD", "GBP", "JPY", "CHF", "CAD", "AUD", "SEK", "NOK", "DKK"];
export const STORAGE_KEY = "myexpenses";
export const BUDGET_KEY = "myexpenses_budget";
export const THEME_KEY = "myexpenses_theme";
export const GEOCACHE_KEY = "myexpenses_geocache";
export const INCOME_KEY = "myexpenses_income";
export const VARBUDGET_KEY = "myexpenses_varbudget";
export const CAT_BUDGETS_KEY = "myexpenses_cat_budgets";
export const TAX_PROFILE_KEY = "myexpenses_tax_profile";

// Catalogo categorie "vivo": parte dai default in constants.js e viene
// aggiornato a runtime con lo schema letto da Notion (/api/schema).
// Alle categorie nuove (non note) assegna un colore deterministico.
/** @typedef {import("./types.js").Category} Category */

const FALLBACK_PALETTE = ["#c56a3f","#3f6098","#9a7c3b","#a34d4d","#4f8a6b","#7a5c96","#9c5a78","#4a7a96","#6a8f5a","#b0704a","#5a7ab0","#8a6a9c"];
function hashIndex(str, mod) { let h = 0; for (let i = 0; i < String(str).length; i++) h = (h * 31 + String(str).charCodeAt(i)) >>> 0; return h % mod; }

let _exp = CATEGORIES.map(c => ({ ...c }));
let _inc = INCOME_CATEGORIES.map(c => ({ ...c }));

/** @returns {Category[]} */
export function expenseCategories() { return _exp; }
/** @returns {Category[]} */
export function incomeCategories() { return _inc; }

/** Aggiorna il catalogo con lo schema letto da Notion. @param {string[]} expNames @param {string[]} incNames */
export function setCategories(expNames, incNames) {
  const knownExp = new Map(CATEGORIES.map(c => [c.id, c.color]));
  const knownInc = new Map(INCOME_CATEGORIES.map(c => [c.id, c.color]));
  if (Array.isArray(expNames) && expNames.length) {
    _exp = expNames.map(id => ({ id, icon: "•", color: knownExp.get(id) || FALLBACK_PALETTE[hashIndex(id, FALLBACK_PALETTE.length)] }));
  }
  if (Array.isArray(incNames) && incNames.length) {
    _inc = incNames.map(id => ({ id, icon: "•", color: knownInc.get(id) || "#1a7048" }));
  }
}

/** @param {string} id @param {string} [type] @returns {Category} */
export function getCat(id, type = "spesa") {
  const list = type === "entrata" ? _inc : _exp;
  return list.find(c => c.id === id) || {
    id: id || "Altro", icon: "•",
    color: type === "entrata" ? "#1a7048" : FALLBACK_PALETTE[hashIndex(id || "Altro", FALLBACK_PALETTE.length)],
  };
}