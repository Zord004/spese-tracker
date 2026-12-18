// Le funzioni sulle date non devono dipendere dal fuso orario del dispositivo.
// Ogni controllo gira in un processo separato con TZ diverso (Node legge TZ all'avvio).
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

const UTILS = new URL("../public/js/utils.js", import.meta.url).href;
const MODELS = new URL("../public/js/models.js", import.meta.url).href;
const ZONES = ["Europe/Rome", "America/New_York", "America/Los_Angeles", "Pacific/Auckland", "UTC"];

// Eseguito dentro il processo figlio: orologio fissato a 00:30 del 16 luglio in Italia (22:30 UTC del 15)
const CHILD = `
  const Real = Date, T = new Real("2026-07-15T22:30:00Z").getTime();
  globalThis.Date = class extends Real { constructor(...a) { if (a.length === 0) super(T); else super(...a); } static now() { return T; } };
  const u = await import(${JSON.stringify(UTILS)});
  const m = await import(${JSON.stringify(MODELS)});
  const t = new Date(), pad = n => String(n).padStart(2, "0");
  const local = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const y = new Date(t.getFullYear(), t.getMonth(), t.getDate() - 1);
  console.log(JSON.stringify({
    todayISO: u.todayISO(), localToday: local(t),
    oggi: u.formatDate(local(t)), ieri: u.formatDate(local(y)),
    am1: m.getAmortizationMonths({ date: "2026-03-01", am: 3 }),
    am2: m.getAmortizationMonths({ date: "2026-01-31", am: 4 }),
    am3: m.getAmortizationMonths({ date: "2026-12-31", am: 3 }),
    am4: m.getAmortizationMonths({ date: "2028-01-31", am: 2 }),
    add: u.addMonths("2026-01-31", 1).toISOString().slice(0, 10),
    mk: u.monthKey("2026-01-01"), long: u.formatDateLong("2026-01-01"),
  }));
`;

describe("indipendenza dal fuso orario", () => {
  for (const tz of ZONES) {
    test(`${tz}`, () => {
      const r = spawnSync(process.execPath, ["--input-type=module", "-e", CHILD], { env: { ...process.env, TZ: tz }, encoding: "utf8" });
      assert.equal(r.status, 0, r.stderr);
      const o = JSON.parse(r.stdout);
      assert.equal(o.todayISO, o.localToday, "todayISO deve essere la data LOCALE, non quella UTC");
      assert.equal(o.oggi, "Oggi");
      assert.equal(o.ieri, "Ieri");
      assert.deepEqual(o.am1, ["2026-03", "2026-04", "2026-05"]);
      assert.deepEqual(o.am2, ["2026-01", "2026-02", "2026-03", "2026-04"]);
      assert.deepEqual(o.am3, ["2026-12", "2027-01", "2027-02"]);
      assert.deepEqual(o.am4, ["2028-01", "2028-02"]);
      assert.equal(o.add, "2026-02-28");
      assert.equal(o.mk, "2026-01");
      assert.match(o.long, /^0?1\/0?1\/2026$/);
    });
  }
});
