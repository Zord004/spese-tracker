// Conversione in EUR di un movimento in valuta estera.
//  • `amount` in ingresso è nella valuta scelta; in uscita è in EUR e `originalAmount` conserva l'originale.
//  • `eurAmount` (facoltativo) è l'importo in EUR GIÀ NOTO: lo mandano il form in modifica e
//    l'import di un backup, per mantenere il cambio storico invece di rifarlo a quello di oggi.

export class RateUnavailableError extends Error {
  /** @param {string} currency */
  constructor(currency) { super(`Cambio non disponibile per ${currency}`); this.name = "RateUnavailableError"; this.currency = currency; }
}

/**
 * @param {{amount:number, currency?:string, eurAmount?:number, originalAmount?:number}} data  modificato sul posto
 * @param {(currency:string) => Promise<number|null>} getRate  tasso verso EUR (null se non disponibile)
 */
export async function applyCurrency(data, getRate) {
  const entered = data.amount, keep = data.eurAmount;
  delete data.eurAmount;
  if (!data.currency || data.currency === "EUR") { data.originalAmount = entered; data.currency = "EUR"; return; }
  data.originalAmount = entered;
  if (typeof keep === "number" && keep > 0) { data.amount = keep; return; }          // cambio storico già noto
  const rate = await getRate(data.currency);
  // Senza cambio NON si salva il valore in valuta come se fosse EUR (sarebbe un importo sbagliato
  // per sempre): si rifiuta, e il client riprova quando il servizio dei cambi torna disponibile.
  if (!rate) throw new RateUnavailableError(data.currency);
  data.amount = Math.round(entered * rate * 100) / 100;
}
