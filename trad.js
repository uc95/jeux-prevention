/* © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE).
   Pages traduites (arabe, portugais, turc) : petit jeu vrai/faux et lecture à voix haute avec la voix de l’appareil. */
(function () {
  'use strict';
  var L = window.TRAD, Q = window.TRAD_QUIZ;
  if (!L) return;

  /* ---------- statistiques anonymes (mêmes règles que le reste du site) ---------- */
  function statsActives() {
    var ok = true;
    try { ok = localStorage.getItem('jp-stats') !== '0'; } catch (e) { /* rien */ }
    return !!window.STATS_URL && ok && navigator.doNotTrack !== '1' && window.doNotTrack !== '1' && navigator.globalPrivacyControl !== true;
  }
  function stat(type, question, resultat, valeur, max) {
    if (!statsActives()) return;
    var src = (/[?&]src=([a-z0-9-]{1,30})/.exec(location.search) || [])[1] || '';
    var d = JSON.stringify({ jeu: 'traduction-' + L.code, type: type, question: question || '', resultat: resultat || '', valeur: valeur || 0, max: max || 0, source: src });
    try { if (!(navigator.sendBeacon && navigator.sendBeacon(window.STATS_URL, new Blob([d], { type: 'text/plain' })))) fetch(window.STATS_URL, { method: 'POST', mode: 'no-cors', body: d }); } catch (e) { /* rien */ }
  }

  function el(tag, attrs, enfants) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') n.className = v; else if (k === 'text') n.textContent = v; else n.setAttribute(k, v === true ? '' : v);
    });
    (enfants || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function f(t, o) { return t.replace(/\{(\w+)\}/g, function (m, k) { return o[k]; }); }
  function focus(n) { if (!n.hasAttribute('tabindex')) n.setAttribute('tabindex', '-1'); n.focus(); }

  /* ---------- lecture à voix haute ---------- */
  var synth = window.speechSynthesis, voix = null, enCours = false;
  function chercherVoix() {
    if (!synth) return null;
    var v = synth.getVoices() || [];
    return v.filter(function (x) { return x.lang && x.lang.toLowerCase().indexOf(L.voix) === 0; })[0] || null;
  }
  var bouton = document.getElementById('trad-ecouter');
  function majBouton() { if (bouton) { bouton.textContent = enCours ? L.arreter : L.ecouter; bouton.setAttribute('aria-pressed', enCours ? 'true' : 'false'); } }
  function texteALire() {
    var zone = document.getElementById('contenu'), morceaux = [];
    Array.prototype.forEach.call(zone.querySelectorAll('h1, h2, p, li, .q-texte, .retour p'), function (n) {
      if (n.closest('[hidden]') || n.closest('.choix') || n.closest('.trad-pied')) return;
      if (n.tagName === 'P' && n.closest('li')) return;
      var t = n.textContent.trim(); if (t) morceaux.push(t);
    });
    return morceaux;
  }
  function lire(parts) {
    if (!synth) return;
    synth.cancel();
    voix = voix || chercherVoix();
    if (!voix) { annoncer(L.pas_voix); return; }
    enCours = true; majBouton();
    parts.forEach(function (t, i) {
      var u = new SpeechSynthesisUtterance(t); u.voice = voix; u.lang = voix.lang; u.rate = 0.95;
      if (i === parts.length - 1) u.onend = u.onerror = function () { enCours = false; majBouton(); };
      synth.speak(u);
    });
  }
  function annoncer(t) { var a = document.getElementById('annonce'); a.textContent = ''; setTimeout(function () { a.textContent = t; }, 50); var m = document.getElementById('trad-message'); if (m) { m.textContent = t; m.hidden = false; } }
  if (bouton) {
    if (!synth) bouton.hidden = true;
    bouton.addEventListener('click', function () {
      if (enCours) { synth.cancel(); enCours = false; majBouton(); return; }
      lire(texteALire()); stat('option', '', 'ecouter');
    });
    if (synth) synth.onvoiceschanged = function () { voix = chercherVoix(); };
  }

  /* ---------- petit jeu vrai / faux ---------- */
  var racine = document.getElementById('trad-jeu');
  if (racine && Q) {
    var i = 0, score = 0;
    function poser() {
      racine.innerHTML = '';
      var q = Q[i];
      var prog = el('p', { class: 'progression', text: f(L.question_n, { i: i + 1, n: Q.length }) });
      var texte = el('p', { class: 'q-texte', text: q.texte });
      var choix = el('div', { class: 'choix' });
      var bloc = el('section', { class: 'question' }, [prog, texte, choix]);
      var boutons = [['vrai', L.vrai, '✔', 'btn-ok'], ['faux', L.faux, '✖', 'btn-arnaque']].map(function (c) {
        var b = el('button', { class: 'btn ' + c[3], type: 'button' }, [el('span', { class: 'gros', 'aria-hidden': 'true', text: c[2] + ' ' }), c[1]]);
        b._id = c[0];
        b.addEventListener('click', function () { repondre(c[0]); });
        choix.appendChild(b); return b;
      });
      function repondre(id) {
        var juste = id === q.reponse;
        if (juste) score++;
        boutons.forEach(function (b) {
          b.disabled = true;
          if (b._id === q.reponse) { b.classList.add('bon'); b.appendChild(el('span', { class: 'vh', text: L.bonne })); }
          else if (b._id === id) { b.classList.add('mauvais'); b.appendChild(el('span', { class: 'vh', text: L.votre })); }
        });
        stat('reponse', 'Q' + (i + 1), juste ? 'juste' : 'faux');
        var suite = el('button', { class: 'btn btn-principal', type: 'button', text: i + 1 < Q.length ? L.suivante : '🏁' });
        var retour = el('div', { class: 'retour ' + (juste ? 'bon' : 'mauvais') }, [el('p', { class: 'verdict', text: juste ? L.bravo : L.rate }), el('p', { text: q.explication }), suite]);
        bloc.appendChild(retour);
        suite.addEventListener('click', function () { i++; if (i < Q.length) { poser(); focus(racine.querySelector('.progression')); } else fin(); });
        focus(retour);
        if (enCours) lire([juste ? L.bravo : L.rate, q.explication]);
      }
      racine.appendChild(bloc);
    }
    function fin() {
      racine.innerHTML = '';
      var p = el('p', { class: 'verdict', text: f(L.score, { s: score, n: Q.length }) });
      var b = el('button', { class: 'btn btn-principal', type: 'button', text: L.rejouer });
      b.addEventListener('click', function () { i = 0; score = 0; poser(); focus(racine.querySelector('.progression')); stat('debut'); });
      racine.appendChild(el('section', { class: 'question resultat' }, [p, b]));
      focus(p);
      stat('fin', '', '', score, Q.length);
    }
    poser();
  }
  stat('visite');
})();
