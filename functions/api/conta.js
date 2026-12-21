/* Conteggi anonimi delle pagine delle fonti dei libri (www.detensionami.it/*-fonti/).
   POST /api/conta  {p: pagina, t: tipo, k: voce, s: secondi}
   Si salvano solo totali per giorno: quante aperture, quanti secondi, quanti
   clic su ogni PDF. Niente IP, niente cookie, niente identificativi: non si
   sa chi, solo quanti. Database D1 «detensionami-statistiche» (binding STAT). */
const PAGINE = ['timeline-fonti', 'il-potere-della-cacca-fonti', 'mai-piu-fonti', 'primi-2000-giorni-fonti'];
const TIPI = ['apertura', 'tempo', 'pdf', 'libro', 'ricerca'];

export async function onRequestPost({ request, env }) {
  try {
    const testo = await request.text();
    if (testo.length > 2000) return new Response(null, { status: 413 });
    const d = JSON.parse(testo);
    const p = String(d.p || ''), t = String(d.t || '');
    if (!PAGINE.includes(p) || !TIPI.includes(t)) return new Response(null, { status: 400 });
    const k = String(d.k || '').replace(/\s+/g, ' ').trim().slice(0, 160);
    let s = Math.round(Number(d.s) || 0);
    s = Math.max(0, Math.min(s, 7200));
    if (t === 'tempo' && s < 2) return new Response(null, { status: 204 });
    const giorno = new Date(Date.now() + 3600000).toISOString().slice(0, 10);
    await env.STAT.prepare(
      'INSERT INTO conteggi (giorno,pagina,tipo,chiave,n,secondi) VALUES (?1,?2,?3,?4,1,?5) ' +
      'ON CONFLICT(giorno,pagina,tipo,chiave) DO UPDATE SET n=n+1, secondi=secondi+?5'
    ).bind(giorno, p, t, t === 'tempo' || t === 'apertura' ? '' : k, s).run();
    return new Response(null, { status: 204 });
  } catch (e) {
    return new Response(null, { status: 400 });
  }
}
