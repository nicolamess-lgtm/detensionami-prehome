/* Le statistiche delle pagine delle fonti, per Nicola: GET /api/statistiche?k=<chiave>
   (la chiave è il segreto STAT_CHIAVE del progetto Cloudflare). Solo numeri. */
const NOMI = {
  'timeline-fonti': 'TIMELINE', 'il-potere-della-cacca-fonti': 'Il potere della cacca',
  'mai-piu-fonti': 'Mai più!', 'primi-2000-giorni-fonti': 'I suoi primi 2000 giorni',
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const durata = (s) => s >= 3600 ? Math.floor(s / 3600) + ' h ' + Math.round(s % 3600 / 60) + ' min' : s >= 60 ? Math.round(s / 60) + ' min' : s + ' s';

export async function onRequestGet({ request, env }) {
  const k = new URL(request.url).searchParams.get('k') || '';
  if (!env.STAT_CHIAVE || k !== env.STAT_CHIAVE) return new Response('Non autorizzato', { status: 403 });
  const tot = (await env.STAT.prepare(
    "SELECT pagina, SUM(CASE WHEN tipo='apertura' THEN n END) aperture, SUM(CASE WHEN tipo='tempo' THEN n END) letture, " +
    "SUM(CASE WHEN tipo='tempo' THEN secondi END) secondi, SUM(CASE WHEN tipo='pdf' THEN n END) pdf, SUM(CASE WHEN tipo='libro' THEN n END) libro, " +
    "MIN(giorno) dal FROM conteggi GROUP BY pagina").all()).results;
  const giorni = (await env.STAT.prepare(
    "SELECT giorno, pagina, SUM(CASE WHEN tipo='apertura' THEN n END) aperture, SUM(CASE WHEN tipo='pdf' THEN n END) pdf, SUM(CASE WHEN tipo='tempo' THEN secondi END) secondi " +
    "FROM conteggi WHERE giorno >= date('now','-30 day') GROUP BY giorno, pagina ORDER BY giorno DESC").all()).results;
  const top = (await env.STAT.prepare(
    "SELECT pagina, tipo, chiave, SUM(n) n FROM conteggi WHERE tipo IN ('pdf','libro') GROUP BY pagina, tipo, chiave ORDER BY n DESC LIMIT 60").all()).results;
  let h = '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<title>Statistiche delle fonti</title><style>body{font:17px/1.5 system-ui;margin:20px;max-width:1000px;color:#1d3557}table{border-collapse:collapse;width:100%;margin:10px 0 28px}td,th{border-bottom:1px solid #ddd;padding:6px 8px;text-align:left}th{background:#f1f3f7}td.n{text-align:right}</style>' +
    '<h1>Statistiche delle pagine delle fonti</h1><p>Solo numeri, nessun dato di chi legge. «Letture» = visite rimaste aperte almeno qualche secondo; il tempo conta solo con la pagina davanti.</p>' +
    '<h2>Totali</h2><table><tr><th>Libro</th><th>Aperture</th><th>Tempo totale</th><th>Tempo medio</th><th>PDF aperti</th><th>File del libro</th><th>Dal</th></tr>';
  for (const r of tot) h += `<tr><td>${esc(NOMI[r.pagina] || r.pagina)}</td><td class=n>${r.aperture || 0}</td><td class=n>${durata(r.secondi || 0)}</td><td class=n>${r.letture ? durata(Math.round(r.secondi / r.letture)) : '-'}</td><td class=n>${r.pdf || 0}</td><td class=n>${r.libro || 0}</td><td>${esc(r.dal)}</td></tr>`;
  h += '</table><h2>Ultimi 30 giorni</h2><table><tr><th>Giorno</th><th>Libro</th><th>Aperture</th><th>PDF aperti</th><th>Tempo</th></tr>';
  for (const r of giorni) h += `<tr><td>${esc(r.giorno)}</td><td>${esc(NOMI[r.pagina] || r.pagina)}</td><td class=n>${r.aperture || 0}</td><td class=n>${r.pdf || 0}</td><td class=n>${durata(r.secondi || 0)}</td></tr>`;
  h += '</table><h2>I file più aperti</h2><table><tr><th>Libro</th><th>Voce</th><th>Volte</th></tr>';
  for (const r of top) h += `<tr><td>${esc(NOMI[r.pagina] || r.pagina)}</td><td>${r.tipo === 'libro' ? '📘 ' : ''}${esc(r.chiave)}</td><td class=n>${r.n}</td></tr>`;
  h += '</table>';
  return new Response(h, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}
