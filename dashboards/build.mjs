// Generates the dashboard pages from sample datasets.
// Each page states plainly that the data is sample data, and shows the SQL
// that would produce the same view against the real database.
import { writeFileSync } from 'node:fs';

const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const DAY = 86400000;

function days(n) { const out = []; const now = Date.UTC(2026, 11, 22); for (let i = n - 1; i >= 0; i--) out.push(new Date(now - i * DAY).toISOString().slice(0, 10)); return out; }

function barChart(rows, { height = 120, accent = 'var(--accent)' } = {}) {
  const max = Math.max(...rows.map((r) => r.v), 1);
  return `<div class="dchart" style="height:${height}px">${rows.map((r, i) => `
    <div class="dcol" title="${r.k ?? r.d}: ${r.label ?? r.v}">
      <div class="dfill" style="height:${Math.max(2, (r.v / max) * 100)}%;background:${accent}"></div>
      <span class="dtick">${i % 5 === 0 ? (r.k ?? r.d).slice(5) : ""}</span>
    </div>`).join('')}</div>`;
}

function hbars(rows) {
  const max = Math.max(...rows.map((r) => r.v), 1);
  return `<div class="hbars">${rows.map((r) => `
    <div class="hrow"><span class="hk">${r.k}</span><div class="htrack"><i style="width:${(r.v / max) * 100}%"></i></div><span class="hv">${r.label ?? r.v}</span></div>`).join('')}</div>`;
}

function table(cols, rows) {
  return `<table class="dtable"><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

function page({ title, project, subtitle, kpis, chartTitle, chart, mixTitle, mix, tableTitle, cols, rows, sql, note }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} — dashboard</title><link rel="stylesheet" href="../assets/site.css">
<style>
.dash{padding-top:34px}
.dhead{display:flex;align-items:baseline;justify-content:space-between;gap:16px;flex-wrap:wrap;border-bottom:1px solid var(--line);padding-bottom:18px;margin-bottom:26px}
.dhead h1{font-family:var(--serif);font-weight:400;font-size:clamp(34px,6vw,56px);margin:0;letter-spacing:-.01em}
.sample{font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:#0a0c05;background:var(--accent);border-radius:999px;padding:4px 10px}
.filters{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:22px}
.f{font-family:var(--mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;border:1px solid var(--line-2);border-radius:999px;padding:7px 14px;color:var(--muted);cursor:pointer;background:none}
.f[data-on="true"]{border-color:var(--accent);color:var(--accent)}
.kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin-bottom:22px}
.kpi div{border:1px solid var(--line);border-radius:12px;padding:18px;background:var(--surface)}
.kpi b{display:block;font-family:var(--serif);font-size:30px;line-height:1.1}
.kpi span{font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.panel{border:1px solid var(--line);border-radius:14px;padding:20px;background:var(--surface);margin-bottom:18px}
.panel h2{font-family:var(--sans);font-size:13px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin:0 0 16px;font-weight:500}
.dchart{display:flex;align-items:flex-end;gap:3px;height:150px;padding-top:6px}
.dcol{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;gap:4px}
.dfill{width:100%;border-radius:2px 2px 0 0;opacity:.85}
.dtick{font-family:var(--mono);font-size:8.5px;color:var(--muted-2);height:12px;white-space:nowrap}
.hbars{display:grid;gap:9px}
.hrow{display:grid;grid-template-columns:minmax(90px,1.2fr) 2fr 56px;gap:10px;align-items:center;font-size:13px;color:#c6ccd4}
.htrack{height:8px;background:var(--line);border-radius:4px;overflow:hidden}
.htrack i{display:block;height:100%;background:var(--accent);opacity:.8}
.hv{font-family:var(--mono);font-size:11px;color:var(--muted);text-align:right}
.dtable{width:100%;border-collapse:collapse;margin-top:4px}
.dtable th{font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);text-align:left;padding:0 10px 8px;border-bottom:1px solid var(--line-2)}
.dtable td{padding:10px;border-bottom:1px solid var(--line);font-size:13.5px}
pre.sql{font-family:var(--mono);font-size:11.5px;line-height:1.6;color:#9fb3c8;background:#0a0d10;border:1px solid var(--line);border-radius:10px;padding:16px;overflow:auto;margin:0}
.note{font-size:13px;color:var(--muted);margin-top:10px}
</style></head><body>
<nav><div class="wrap"><a class="brand" href="../index.html">Hossam<b>.</b>Sultan</a>
<ul><li><a href="../index.html#work">Projects</a></li><li><a href="../roadmap.html">Work</a></li><li><a href="../index.html#contact">Contact</a></li></ul></div></nav>
<main class="wrap dash">
  <div class="dhead"><div><h1>${title}</h1><p class="note" style="margin:6px 0 0">${subtitle}</p></div><span class="sample">Sample data</span></div>
  <div class="filters"><button class="f" data-on="true">Last 30 days</button><button class="f">Last 7 days</button><button class="f">Last 90 days</button><button class="f">${project}</button></div>
  <div class="kpi">${kpis.map((k) => `<div><b>${k.v}</b><span>${k.k}</span></div>`).join('')}</div>
  <div class="panel"><h2>${chartTitle}</h2>${chart}</div>
  <div class="panel"><h2>${mixTitle}</h2>${mix}</div>
  <div class="panel"><h2>${tableTitle}</h2>${table(cols, rows)}</div>
  <div class="panel"><h2>The query behind it</h2><pre class="sql">${sql}</pre>
    <p class="note">${note}</p></div>
</main>
<footer><div class="wrap"><div class="foot"><div><a class="btn" href="../roadmap.html">Back to the work</a></div><div class="small">© 2026 Hossam Sultan</div></div></div></footer>
</body></html>`;
}

/* ---------- NOVA: sales ---------- */
{
  const rand = rng(11);
  const ds = days(30);
  const orders = ds.map((d, i) => ({ d, v: Math.round(3 + rand() * 9 + (i > 22 ? 4 : 0)) }));
  const revenue = orders.reduce((s, o) => s + o.v * (900 + Math.round(rand() * 700)), 0);
  const mix = [
    { k: 'Oud Noir', v: 38 }, { k: 'Amber Rose', v: 27 }, { k: 'Citrus Vetiver', v: 19 }, { k: 'Musk Blanc', v: 12 }, { k: 'Discovery set', v: 8 },
  ];
  const rows = [
    ['NV-1042', '2026-12-22', 'Oud Noir 50ml × 2', 'EGP 2,760', 'Paid'],
    ['NV-1041', '2026-12-22', 'Amber Rose 50ml', 'EGP 1,450', 'Paid'],
    ['NV-1040', '2026-12-21', 'Discovery set', 'EGP 950', 'Pending'],
    ['NV-1039', '2026-12-21', 'Citrus Vetiver 50ml', 'EGP 1,320', 'Paid'],
    ['NV-1038', '2026-12-20', 'Oud Noir 50ml', 'EGP 1,380', 'Refunded'],
  ];
  writeFileSync('dashboards/nova.html', page({
    title: 'NOVA — sales',
    project: 'NOVA',
    subtitle: 'Orders, revenue and product mix for the brand storefront.',
    kpis: [
      { v: String(orders.reduce((s, o) => s + o.v, 0)), k: 'orders, 30 days' },
      { v: `EGP ${revenue.toLocaleString('en-GB')}`, k: 'revenue' },
      { v: 'EGP 1,286', k: 'average order' },
      { v: '3.1%', k: 'refund rate' },
    ],
    chartTitle: 'Orders per day',
    chart: barChart(orders),
    mixTitle: 'Product mix (units sold)',
    mix: hbars(mix),
    tableTitle: 'Recent orders',
    cols: ['Order', 'Date', 'Items', 'Total', 'Status'],
    rows,
    sql: `select date_trunc('day', created_at) as day,\n       count(*) as orders,\n       sum(total) as revenue\nfrom orders\nwhere created_at >= now() - interval '30 days'\n  and status <> 'cancelled'\ngroup by 1\norder by 1;`,
    note: 'Sample data: the shape a live query would return. Swap the table name and this page runs against the real orders table.',
  }));
}

console.log('built nova dashboard');
