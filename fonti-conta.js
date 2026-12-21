/* Conteggio anonimo delle pagine delle fonti: quante aperture, quanto tempo,
   quali PDF. Niente cookie né dati di chi legge. Manda a /api/conta. */
(function () {
  var p = (location.pathname.split('/').filter(Boolean)[0] || '');
  if (!/-fonti$/.test(p) || /[?&]prova/.test(location.search)) return;
  function manda(t, k, s) {
    var b = JSON.stringify({ p: p, t: t, k: k || '', s: s || 0 });
    try { if (navigator.sendBeacon && navigator.sendBeacon('/api/conta', new Blob([b], { type: 'text/plain' }))) return; } catch (e) {}
    try { fetch('/api/conta', { method: 'POST', body: b, keepalive: true }); } catch (e) {}
  }
  var segno = 'conta-' + p;
  try { if (!sessionStorage.getItem(segno)) { sessionStorage.setItem(segno, '1'); manda('apertura'); } } catch (e) { manda('apertura'); }
  // tempo con la pagina davanti, fermo dopo 2 minuti senza movimenti
  var att = 0, ultimo = Date.now(), mosso = Date.now(), mandati = 0;
  function passo() { var o = Date.now(); if (document.visibilityState === 'visible' && o - mosso < 120000) att += o - ultimo; ultimo = o; }
  setInterval(passo, 5000);
  ['scroll', 'click', 'keydown', 'touchstart', 'mousemove'].forEach(function (e) { addEventListener(e, function () { passo(); mosso = Date.now(); }, { passive: true }); });
  function chiudi() { passo(); var s = Math.round(att / 1000) - mandati; if (s >= 2) { manda('tempo', '', s); mandati += s; } }
  addEventListener('pagehide', chiudi);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') chiudi(); else { ultimo = Date.now(); mosso = Date.now(); } });
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a');
    if (!a) return;
    if (a.closest('.libro')) { var t = a.closest('.libro-file, li'); manda('libro', ((t && (t.querySelector('b') || t).textContent) || '').slice(0, 90) + ' · ' + a.textContent.trim()); return; }
    if (!a.classList.contains('btn')) return;
    var box = a.closest('.links'), e = box && box.parentElement, c = e && e.firstElementChild;
    manda('pdf', (c && c !== box ? c.textContent : a.href).trim().slice(0, 150));
  }, true);
})();
