// Scrittura tollerante su Notion: se una colonna NON esiste, la si toglie e si riprova,
// così le colonne facoltative (Valuta, Importo originale…) degradano senza errori.
// Le colonne OBBLIGATORIE per il significato del dato (es. «Tipo» per un'entrata) non si
// scartano mai in silenzio: altrimenti un'entrata verrebbe salvata e poi riletta come spesa.

export class MissingColumnError extends Error {
  /** @param {string} column */
  constructor(column) { super(`Colonna Notion mancante: ${column}`); this.name = "MissingColumnError"; this.column = column; }
}

/** Estrae dal messaggio d'errore Notion il nome di una proprietà inesistente. @param {unknown} msg */
export function missingProp(msg) {
  const m = String(msg || "").match(/([\w %/'À-ù]+?) is not a property that exists/i);
  return m ? m[1].trim() : null;
}

/**
 * @param {(props: Record<string, any>) => Promise<any>} fn  scrittura vera (create/update)
 * @param {Record<string, any>} props
 * @param {{required?: string[], retry?: (f: () => Promise<any>) => Promise<any>}} [opts]
 */
export async function safeWrite(fn, props, { required = [], retry = (f) => f() } = {}) {
  const p = { ...props };
  for (let i = 0; i < 6; i++) {
    try { return await retry(() => fn(p)); }
    catch (err) {
      const miss = missingProp(err?.message) || (String(err?.message || "").includes("Tipo") ? "Tipo" : null);
      if (miss && p[miss] !== undefined) {
        if (required.includes(miss)) throw new MissingColumnError(miss);
        delete p[miss]; continue;
      }
      throw err;
    }
  }
  throw new Error("safeWrite: troppe proprietà mancanti");
}
