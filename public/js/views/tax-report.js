import { taxReport, getCategoryById } from "../models.js";
import { escapeHtml, formatCurrency, formatDateLong, currentYear } from "../utils.js";

export function showTaxReport(overlay, expenses, year = currentYear()) {
  let yr = year;

  function render() {
    const t = taxReport(expenses, yr);

    const years = new Set([currentYear(), currentYear() - 1]);
    expenses.forEach(e => { if (e.date) years.add(Number(String(e.date).slice(0, 4))); });
    const sortedYears = [...years].filter(y => y > 2000).sort((a, b) => b - a);

    overlay.innerHTML = `
      <div class="overlay">
        <div class="sheet">
          <div class="sheet-header">
            <span class="sheet-title">Riepilogo detrazioni ${yr}</span>
            <div style="display:flex;gap:8px">
              <button class="sheet-close no-print" id="tax-print" title="Stampa / Salva PDF" style="font-size:14px">⎙</button>
              <button class="sheet-close" id="tax-close">×</button>
            </div>
          </div>

          <div class="chips no-print" style="margin-bottom:20px">
            ${sortedYears.map(y => `<button class="chip ${y === yr ? "on" : ""}" data-year="${y}">${y}</button>`).join("")}
          </div>

          <div class="tax-block">
            <div class="tax-block-title">Bilancio annuale ${yr}</div>
            <div class="tax-balance">
              <div class="cell"><div class="l">Entrate</div><div class="v tnum" style="color:var(--credit)">${formatCurrency(t.totalIncome)}</div></div>
              <div class="cell"><div class="l">Uscite</div><div class="v tnum">${formatCurrency(t.totalAllSpent)}</div></div>
              <div class="cell"><div class="l">Saldo</div><div class="v tnum" style="color:${t.balance >= 0 ? "var(--credit)" : "var(--debit)"}">${t.balance >= 0 ? "+" : ""}${formatCurrency(t.balance)}</div></div>
            </div>
          </div>

          ${t.byCategory.length ? `
            <div class="tax-block">
              <div class="credit-card" style="margin:0">
                <div class="cc-eye">Stima detrazione lorda</div>
                <div class="cc-fig tnum"><span class="cur">€</span> ${formatCurrency(t.totalDeduction).replace("€", "").trim()}</div>
                <div class="cc-sub">su ${formatCurrency(t.totalSpent)} di spese detraibili · ${t.items.length} ${t.items.length === 1 ? "voce" : "voci"}</div>
              </div>
            </div>

            <div class="tax-block">
              <div class="tax-block-title">Spese detraibili per categoria</div>
              ${t.byCategory.map(cat => {
                const c = getCategoryById(cat.category);
                return `<div class="tax-cat">
                  <div class="tax-cat-head">
                    <div class="n"><span class="swatch" style="background:${c.color}"></span>${escapeHtml(cat.category)} <span style="color:var(--ink-3);font-size:12px;font-weight:400">${formatCurrency(cat.spent)} spesi</span></div>
                    <span class="catrow-amt tnum" style="color:var(--credit)">+${formatCurrency(cat.deduction)}</span>
                  </div>
                  <div class="card" style="margin:0">
                    <table class="ftable">
                      <thead><tr><th>Data</th><th>Descrizione</th><th class="r">Spesa</th><th class="r">%</th><th class="r">Stima</th></tr></thead>
                      <tbody>
                        ${cat.items.map(it => `<tr>
                          <td>${formatDateLong(it.date)}</td>
                          <td>${escapeHtml(it.name)}${it.note ? `<div class="sub-note">${escapeHtml(it.note)}</div>` : ""}</td>
                          <td class="r">${formatCurrency(it.amount)}</td>
                          <td class="r">${it.detrazionePct}%</td>
                          <td class="r" style="color:var(--credit)">${formatCurrency(it.deduction)}</td>
                        </tr>`).join("")}
                      </tbody>
                    </table>
                  </div>
                </div>`;
              }).join("")}
              <div class="tax-total-row"><span style="font-weight:700">Totale spese detraibili</span><span class="big tnum">${formatCurrency(t.totalSpent)}</span></div>
              <div class="tax-total-row" style="margin-top:6px;padding-top:6px;border-top:none"><span style="font-weight:700">Stima detrazione lorda</span><span class="big tnum" style="color:var(--credit)">+${formatCurrency(t.totalDeduction)}</span></div>
            </div>

            <div class="no-print" style="font-size:11px;color:var(--ink-3);text-align:center;padding:8px 4px 16px;line-height:1.6">
              Stima al lordo di franchigie (es. 129,11 € per spese sanitarie) e tetti massimi di legge.
            </div>

            <button class="btn btn-primary no-print" id="tax-download">Esporta CSV detraibili (${yr})</button>
          ` : `
            <div class="card" style="margin:0"><div class="empty"><span class="big">Nessuna spesa detraibile</span>Per il ${yr} non risultano movimenti segnati come detraibili.</div></div>
          `}
        </div>
      </div>
    `;

    overlay.classList.remove("hidden");
    overlay.querySelectorAll("[data-year]").forEach(b => b.addEventListener("click", () => { yr = parseInt(b.dataset.year); render(); }));
    overlay.querySelector("#tax-print")?.addEventListener("click", () => window.print());
    overlay.querySelector("#tax-download")?.addEventListener("click", () => {
      const csv = generateTaxCSV(t);
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = `detrazioni-${yr}.csv`; a.click();
      URL.revokeObjectURL(a.href);
    });
    overlay.querySelector("#tax-close")?.addEventListener("click", () => overlay.classList.add("hidden"));
    overlay.querySelector(".overlay")?.addEventListener("click", ev => { if (ev.target.classList.contains("overlay")) overlay.classList.add("hidden"); });
  }
  render();
}

function generateTaxCSV(t) {
  const esc = s => `"${String(s || "").replace(/"/g, '""')}"`;
  const num = n => Number(n || 0).toFixed(2).replace(".", ",");
  const head = "Data;Categoria;Descrizione;Note;Importo (€);% Detrazione;Stima detrazione (€)";
  const rows = t.byCategory.flatMap(cat => cat.items.map(it =>
    [formatDateLong(it.date), esc(cat.category), esc(it.name), esc(it.note), num(it.amount), it.detrazionePct || 0, num(it.deduction)].join(";")
  ));
  return [head, ...rows].join("\n");
}