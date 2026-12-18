import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { safeWrite, missingProp, MissingColumnError } from "../server/safe-write.js";
import { applyCurrency, RateUnavailableError } from "../server/currency.js";

const notionErr = (msg) => Object.assign(new Error(msg), { code: "validation_error" });

describe("safeWrite", () => {
  test("estrae il nome della colonna mancante dal messaggio di Notion", () => {
    assert.equal(missingProp("Valuta is not a property that exists. Importo originale is not a property that exists."), "Valuta");
    assert.equal(missingProp("Importo originale is not a property that exists."), "Importo originale");
    assert.equal(missingProp("altro errore"), null);
  });
  test("una colonna facoltativa mancante viene tolta e si riprova", async () => {
    const seen = [];
    const fn = async (p) => { seen.push(Object.keys(p)); if ("Valuta" in p) throw notionErr("Valuta is not a property that exists."); return "ok"; };
    assert.equal(await safeWrite(fn, { Nome: 1, Valuta: 2 }), "ok");
    assert.deepEqual(seen, [["Nome", "Valuta"], ["Nome"]]);
  });
  test("«Tipo» mancante per una SPESA si può togliere (la spesa è il default)", async () => {
    const fn = async (p) => { if ("Tipo" in p) throw notionErr("Tipo is not a property that exists."); return "ok"; };
    assert.equal(await safeWrite(fn, { Nome: 1, Tipo: 2 }, { required: [] }), "ok");
  });
  test("«Tipo» mancante per un'ENTRATA NON si toglie in silenzio: errore esplicito", async () => {
    let writes = 0;
    const fn = async (p) => { writes++; if ("Tipo" in p) throw notionErr("Tipo is not a property that exists."); return "ok"; };
    await assert.rejects(() => safeWrite(fn, { Nome: 1, Tipo: 2 }, { required: ["Tipo"] }), (e) => e instanceof MissingColumnError && e.column === "Tipo");
    assert.equal(writes, 1, "nessun secondo tentativo senza la colonna");
  });
  test("gli errori che non riguardano colonne mancanti passano invariati", async () => {
    await assert.rejects(() => safeWrite(async () => { throw new Error("boom"); }, { Nome: 1 }), /boom/);
  });
  test("usa la funzione di retry fornita", async () => {
    let n = 0; const retry = async (f) => { n++; return f(); };
    await safeWrite(async () => "ok", { Nome: 1 }, { retry }); assert.equal(n, 1);
  });
  test("non cicla all'infinito se mancano troppe colonne", async () => {
    const props = Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`C${i}`, i]));
    let k = 0;
    const fn = async (p) => { const first = Object.keys(p)[0]; k++; throw notionErr(`${first} is not a property that exists.`); };
    await assert.rejects(() => safeWrite(fn, props), /troppe proprietà/);
    assert.equal(k, 6);
  });
});

describe("applyCurrency", () => {
  const rate = (r) => async () => r;
  test("EUR: l'importo resta com'è e diventa anche l'originale", async () => {
    const d = { amount: 50, currency: "EUR" }; await applyCurrency(d, rate(99));
    assert.equal(d.amount, 50); assert.equal(d.originalAmount, 50);
  });
  test("valuta estera: converte al tasso e conserva l'originale", async () => {
    const d = { amount: 100, currency: "USD" }; await applyCurrency(d, rate(0.92));
    assert.equal(d.amount, 92); assert.equal(d.originalAmount, 100); assert.equal(d.currency, "USD");
  });
  test("con il cambio storico già noto NON consulta il tasso di oggi", async () => {
    const d = { amount: 100, currency: "USD", eurAmount: 92 };
    await applyCurrency(d, async () => { throw new Error("non doveva essere chiamato"); });
    assert.equal(d.amount, 92); assert.equal(d.originalAmount, 100); assert.ok(!("eurAmount" in d));
  });
  test("senza cambio non salva il valore in valuta come se fosse EUR", async () => {
    await assert.rejects(() => applyCurrency({ amount: 100, currency: "USD" }, rate(null)), RateUnavailableError);
  });
  test("in EUR un eurAmount spurio viene ignorato e rimosso", async () => {
    const d = { amount: 10, currency: "EUR", eurAmount: 999 }; await applyCurrency(d, rate(1));
    assert.equal(d.amount, 10); assert.ok(!("eurAmount" in d));
  });
});
