import { taxReport, getCategoryById } from "../models.js";
import { escapeHtml, formatCurrency, formatDateLong, currentYear, monthShort } from "../utils.js";

export function showTaxReport(overlay, expenses, year = currentYear()) {
  let yr = year;

  function render() {
    const t = taxReport(expenses, yr);
    const prev = taxReport(expenses, yr - 1);
    const hasPrev = prev.allExpenses.length > 0 || prev.incomeItems.length > 0;

    const years = new Set([currentYear(), currentYear() - 1]);
    expenses.forEach(e => { if (e.date) years.add(Number(String(e.date).slice(0, 4))); });
    const sortedYears = [...years].filter(y => y > 2000).sort((a, b) => b - a);

    // Tasso di risparmio annuale
    const sr = t.totalIncome > 0 ? ((t.totalIncome - t.totalAllSpent) / t.totalIncome) * 100 : null;
    const prevSr = prev.totalIncome > 0 ? ((prev.totalIncome - prev.totalAllSpent) / prev.totalIncome) * 100 : null;

    // Prospetto mese per mese (Gen–Dic)
    const months = Array.from({ length: 12 }, (_, i) => {
      const mk = `${yr}-${String(i + 1).padStart(2, "0")}`;
      const inc = t.incomeItems.filter(e => String(e.date).slice(0, 7) === mk).reduce((s, e) => s + e.amount, 0);
      const exp = t.allExpenses.filter(e => String(e.date).slice(0, 7) === mk).reduce((s, e) => s + e.amount, 0);
      return { mk, label: monthShort(mk), inc, exp, bal: inc - exp };
    });
    const monthsDiv = yr === currentYear() ? (new Date().getMonth() + 1) : 12;

    const delta = (cur, old, invert = false) => {
      if (!hasPrev || !old) return "—";
      const pct = ((cur - old) / Math.abs(old)) * 100;
      const sign = pct > 0 ? "+" : "";
      const good = invert ? pct <= 0 : pct >= 0;
      return `<span style="color:${good ? "var(--credit)" : "var(--debit)"}">${sign}${pct.toFixed(1)}%</span>`;
    };

    const deltaPts = (cur, old) => {
      if (cur == null || old == null) return "—";
      const diff = cur - old;
      const sign = diff > 0 ? "+" : "";
      return `<span style="color:${diff >= 0 ? "var(--credit)" : "var(--debit)"}">${sign}${diff.toFixed(1)} pp</span>`;
    };

    overlay.innerHTML = `
      <div class="overlay">
        <div class="sheet">
          <div class="sheet-header">
            <span class="sheet-title">Rendiconto ${yr}</span>
            <div style="display:flex;gap:8px">
              <button class="sheet-close no-print" id="tax-print" title="Stampa / Salva PDF" style="font-size:14px">⎙</button>
              <button class="sheet-close" id="tax-close">×</button>
            </div>
          </div>

          <div class="chips no-print" style="margin-bottom:20px">
            ${sortedYears.map(y => `<button class="chip ${y === yr ? "on" : ""}" data-year="${y}">${y}</button>`).join("")}
          </div>

          <div class="tax-block">
            <div class="tax-block-title">Sintesi ${yr}${hasPrev ? ` vs ${yr - 1}` : ""}</div>
            <div class="card" style="margin:0">
              <table class="ftable">
                <thead>
                  <tr>
                    <th>Voce</th>
                    <th class="r">${yr}</th>
                    ${hasPrev ? `<th class="r">${yr - 1}</th><th class="r">Var.</th>` : ""}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Entrate</td>
                    <td class="r" style="color:var(--credit)">${formatCurrency(t.totalIncome)}</td>
                    ${hasPrev ? `<td class="r">${formatCurrency(prev.totalIncome)}</td><td class="r">${delta(t.totalIncome, prev.totalIncome)}</td>` : ""}
                  </tr>
                  <tr>
                    <td>Uscite</td>
                    <td class="r">${formatCurrency(t.totalAllSpent)}</td>
                    ${hasPrev ? `<td class="r">${formatCurrency(prev.totalAllSpent)}</td><td class="r">${delta(t.totalAllSpent, prev.totalAllSpent, true)}</td>` : ""}
                  </tr>
                  <tr class="tot">
                    <td>Saldo netto</td>
                    <td class="r" style="color:${t.balance >= 0 ? "var(--credit)" : "var(--debit)"}">${t.balance >= 0 ? "+" : ""}${formatCurrency(t.balance)}</td>
                    ${hasPrev ? `<td class="r">${prev.balance >= 0 ? "+" : ""}${formatCurrency(prev.balance)}</td><td class="r">${delta(t.balance, prev.balance)}</td>` : ""}
                  </tr>
                  ${sr != null ? `
                    <tr>
                      <td>Tasso di risparmio</td>
                      <td class="r">${sr.toFixed(1)}%</td>
                      ${hasPrev ? `<td class="r">${prevSr != null ? prevSr.toFixed(1) + "%" : "—"}</td><td class="r">${deltaPts(sr, prevSr)}</td>` : ""}
                    </tr>
                  ` : ""}
                </tbody>
              </table>
            </div>
          </div>

          <div class="tax-block">
            <div class="tax-block-title">Andamento mensile ${yr}</div>
            <div class="card" style="margin:0">
              <table class="ftable">
                <thead><tr><th>Mese</th><th class="r">Entrate</th><th class="r">Uscite</th><th class="r">Saldo</th></tr></thead>
                <tbody>
                  ${months.map(m => `<tr>
                    <td>${m.label}</td>
                    <td class="r" style="color:${m.inc > 0 ? "var(--credit)" : "var(--ink-3)"}">${m.inc > 0 ? formatCurrency(m.inc) : "—"}</td>
                    <td class="r" style="color:${m.exp > 0 ? "var(--ink)" : "var(--ink-3)"}">${m.exp > 0 ? formatCurrency(m.exp) : "—"}</td>
                    <td class="r" style="color:${m.bal > 0 ? "var(--credit)" : m.bal < 0 ? "var(--debit)" : "var(--ink-3)"}">${m.inc || m.exp ? `${m.bal >= 0 ? "+" : ""}${formatCurrency(m.bal)}` : "—"}</td>
                  </tr>`).join("")}
                  <tr class="tot">
                    <td>Totale</td>
                    <td class="r" style="color:var(--credit)">${formatCurrency(t.totalIncome)}</td>
                    <td class="r">${formatCurrency(t.totalAllSpent)}</td>
                    <td class="r" style="color:${t.balance >= 0 ? "var(--credit)" : "var(--debit)"}">${t.balance >= 0 ? "+" : ""}${formatCurrency(t.balance)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          ${t.allByCategory.length ? `
            <div class="tax-block">
              <div class="tax-block-title">Ripartizione spese per categoria</div>
              <div class="card" style="margin:0">
                <table class="ftable">
                  <thead><tr><th>Categoria</th><th class="r">Totale</th><th class="r">%</th><th class="r">Media/m</th></tr></thead>
                  <tbody>
                    ${t.allByCategory.map(cat => {
                      const c = getCategoryById(cat.category);
                      const pct = t.totalAllSpent > 0 ? (cat.spent / t.totalAllSpent) * 100 : 0;
                      return `<tr>
                        <td><span class="swatch" style="display:inline-block;margin-right:8px;vertical-align:middle;background:${c.color}"></span>${escapeHtml(cat.category)}</td>
                        <td class="r">${formatCurrency(cat.spent)}</td>
                        <td class="r">${pct.toFixed(1)}%</td>
                        <td class="r">${formatCurrency(cat.spent / monthsDiv)}</td>
                      </tr>`;
                    }).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          ` : ""}

          ${t.byCategory.length ? `
            <div class="tax-block">
              <div class="tax-block-title">Spese detraibili (${yr})</div>
              <div class="card" style="margin:0">
                <table class="ftable">
                  <thead><tr><th>Data</th><th>Descrizione</th><th class="r">Spesa</th><th class="r">%</th><th class="r">Stima</th></tr></thead>
                  <tbody>
                    ${t.byCategory.flatMap(cat => cat.items).sort((a, b) => a.date.localeCompare(b.date)).map(it => `<tr>
                      <td>${formatDateLong(it.date)}</td>
                      <td>${escapeHtml(it.name)}<div class="sub-note">${escapeHtml(it.cat)}${it.note ? ` · ${escapeHtml(it.note)}` : ""}</div></td>
                      <td class="r">${formatCurrency(it.amount)}</td>
                      <td class="r">${it.detrazionePct}%</td>
                      <td class="r" style="color:var(--credit)">${formatCurrency(it.deduction)}</td>
                    </tr>`).join("")}
                    <tr class="tot">
                      <td colspan="2">Totale detraibili (${t.items.length} voci)</td>
                      <td class="r">${formatCurrency(t.totalSpent)}</td>
                      <td></td>
                      <td class="r" style="color:var(--credit)">+${formatCurrency(t.totalDeduction)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div style="font-size:11px;color:var(--ink-3);margin-top:8px">
                Stima al lordo di franchigie (es. 129,11 € spese sanitarie) e tetti di legge.
              </div>
            </div>
          ` : ""}

          <div class="no-print" style="display:flex;gap:10px;margin-top:16px">
            <button class="btn btn-primary" id="tax-print-btn">Stampa / Salva PDF</button>
            ${t.byCategory.length ? `<button class="btn btn-secondary" id="tax-download">CSV detraibili</button>` : ""}
          </div>
        </div>
      </div>
    `;

    overlay.classList.remove("hidden");
    overlay.querySelectorAll("[data-year]").forEach(b => b.addEventListener("click", () => {
      yr = parseInt(b.getAttribute("data-year") || String(currentYear()), 10);
      render();
    }));
    const doPrint = () => window.print();
    overlay.querySelector("#tax-print")?.addEventListener("click", doPrint);
    overlay.querySelector("#tax-print-btn")?.addEventListener("click", doPrint);
    overlay.querySelector("#tax-download")?.addEventListener("click", () => {
      const csv = generateTaxCSV(t);
      const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = `detrazioni-${yr}.csv`; a.click();
      URL.revokeObjectURL(a.href);
    });
    overlay.querySelector("#tax-close")?.addEventListener("click", () => overlay.classList.add("hidden"));
    overlay.querySelector(".overlay")?.addEventListener("click", ev => { if (/** @type {Element} */ (ev.target).classList.contains("overlay")) overlay.classList.add("hidden"); });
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