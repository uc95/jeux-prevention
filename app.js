/* Jeux de prévention – moteur commun (Unis-Cité Val-d’Oise)
   - Écouter : lit à voix haute avec des fichiers audio enregistrés à l’avance
     (voix française de synthèse Piper « siwis »), donc ça marche partout,
     même sans voix installée sur l’appareil. Repli : la voix du navigateur.
   - Lecture automatique, sons, texte agrandi : réglages mémorisés sur l’appareil.
   - Lecteurs d’écran : le focus va sur chaque nouvelle étape, tout est en boutons,
     les dessins décoratifs sont masqués, les annonces passent par une zone « live ».
   Aucune donnée n’est envoyée : tout reste dans le navigateur. */

(function () {
  'use strict';

  var T = window.T || {};
  var AUDIO = window.AUDIO || {};
  window.__manquants = [];

  /* ---------- Outils ---------- */
  function f(modele, v) { return String(modele).replace(/\{(\w+)\}/g, function (_, k) { return v[k]; }); }
  var RE_EMOJI = /[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu;
  function cle(s) { return String(s).replace(RE_EMOJI, '').replace(/\s+/g, ' ').trim(); }

  function el(tag, attrs, enfants) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k === 'html') n.innerHTML = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    (enfants || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }
  function vh(t) { return el('span', { class: 'vh', text: t }); }
  function deco(tag, attrs, enfants) { attrs = attrs || {}; attrs['aria-hidden'] = 'true'; return el(tag, attrs, enfants); }

  function focusSur(n) {
    if (!n) return;
    if (!n.hasAttribute('tabindex') && !/^(BUTTON|A|INPUT)$/.test(n.tagName)) n.setAttribute('tabindex', '-1');
    try { n.focus({ preventScroll: true }); } catch (e) { n.focus(); }
    var r = n.getBoundingClientRect();
    if (r.top < 70 || r.bottom > window.innerHeight - 40) {
      window.scrollTo({ top: window.scrollY + r.top - 90, behavior: reduit() ? 'auto' : 'smooth' });
    }
  }
  function reduit() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function attendre(ms) { return reduit() ? Math.min(ms, 250) : ms; }

  /* ---------- Réglages mémorisés ---------- */
  function lirePref(k, def) { try { var v = localStorage.getItem('jp-' + k); return v === null ? def : v === '1'; } catch (e) { return def; } }
  function ecrirePref(k, v) { try { localStorage.setItem('jp-' + k, v ? '1' : '0'); } catch (e) { /* rien */ } }
  var prefs = { grand: lirePref('grand', false), auto: lirePref('auto', false), sons: lirePref('sons', true), stats: lirePref('stats', true) };

  /* ---------- Statistiques anonymes ----------
     Envoie seulement : jeu, type d'événement, nom court de la question, juste/faux, score,
     provenance (?src= du QR code d'atelier). Aucun identifiant, aucun cookie.
     Désactivées si l'utilisateur refuse ou si le navigateur demande « ne pas me pister ». */
  var JEU = window.JEU_ID || 'accueil';
  function pasDePistage() { return navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true; }
  function statsActives() { return !!window.STATS_URL && prefs.stats && !pasDePistage(); }
  var provenance = (function () {
    var m = /[?&]src=([a-z0-9-]{1,30})/.exec(location.search), s = m ? m[1] : '';
    try { if (s) sessionStorage.setItem('jp-src', s); else s = sessionStorage.getItem('jp-src') || ''; } catch (e) { /* rien */ }
    return s;
  })();
  var dejaEnvoye = {};
  function stat(type, question, resultat, valeur, max, uneFois) {
    if (!statsActives()) return;
    if (uneFois) { if (dejaEnvoye[uneFois]) return; dejaEnvoye[uneFois] = true; }
    var d = JSON.stringify({ jeu: JEU, type: type, question: question || '', resultat: resultat || '', valeur: valeur || 0, max: max || 0, source: provenance });
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(window.STATS_URL, new Blob([d], { type: 'text/plain' }))) return;
      fetch(window.STATS_URL, { method: 'POST', mode: 'no-cors', body: d, keepalive: true, headers: { 'Content-Type': 'text/plain' } });
    } catch (e) { /* tant pis */ }
  }

  /* ---------- Annonces et messages ---------- */
  function annoncer(t) {
    var a = document.getElementById('annonce');
    if (!a) return;
    a.textContent = '';
    setTimeout(function () { a.textContent = t; }, 80);
  }
  var minuteurToast = null;
  function toast(t) {
    var n = document.getElementById('toast');
    if (!n) { n = el('div', { id: 'toast', class: 'toast cache', 'aria-hidden': 'true' }); document.body.appendChild(n); }
    n.textContent = t;
    n.classList.remove('cache');
    clearTimeout(minuteurToast);
    minuteurToast = setTimeout(function () { n.classList.add('cache'); }, 3200);
    annoncer(t);
  }

  /* ---------- Sons (générés dans le navigateur, rien à télécharger) ---------- */
  var ctx = null;
  var NOTES = {
    bon: [[660, 0, 0.12], [880, 0.12, 0.22]],
    mauvais: [[330, 0, 0.18], [247, 0.18, 0.28]],
    trouve: [[988, 0, 0.1], [1319, 0.09, 0.14]],
    neutre: [[520, 0, 0.12]],
    fin: [[523, 0, 0.15], [659, 0.15, 0.15], [784, 0.3, 0.15], [1047, 0.45, 0.4]]
  };
  function son(type) {
    if (!prefs.sons) return;
    try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    if (ctx.state === 'suspended') ctx.resume();
    (NOTES[type] || []).forEach(function (n) {
      var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + n[1];
      o.type = 'sine'; o.frequency.value = n[0];
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + n[2]);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + n[2] + 0.05);
    });
  }

  /* ---------- Confettis ---------- */
  function confettis() {
    if (reduit()) return;
    var c = el('canvas', { id: 'confettis', 'aria-hidden': 'true' });
    document.body.appendChild(c);
    var w = c.width = window.innerWidth, h = c.height = window.innerHeight, x = c.getContext('2d');
    var couleurs = ['#F39200', '#FFD23F', '#22703A', '#2457A6', '#B42318', '#F2C99B'];
    var p = [];
    for (var i = 0; i < 140; i++) p.push({ x: Math.random() * w, y: -20 - Math.random() * h * 0.5, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4, r: 5 + Math.random() * 7, a: Math.random() * 6, c: couleurs[i % couleurs.length] });
    var debut = performance.now();
    (function boucle(t) {
      x.clearRect(0, 0, w, h);
      p.forEach(function (q) { q.x += q.vx; q.y += q.vy; q.a += 0.1; x.save(); x.translate(q.x, q.y); x.rotate(q.a); x.fillStyle = q.c; x.fillRect(-q.r / 2, -q.r / 4, q.r, q.r / 2); x.restore(); });
      if (t - debut < 3200) requestAnimationFrame(boucle); else c.remove();
    })(debut);
  }

  /* ---------- Lecture à voix haute ---------- */
  var lecteur = new Audio();
  lecteur.preload = 'auto';
  var file = [], enCours = false, partEnCours = '', partiesCourantes = [], prevenu = false;
  var voixFr = null;
  function chercherVoix() {
    if (!('speechSynthesis' in window)) return null;
    var v = window.speechSynthesis.getVoices() || [];
    voixFr = v.filter(function (x) { return /^fr(-|_|$)/i.test(x.lang) && x.localService; })[0] ||
             v.filter(function (x) { return /^fr/i.test(x.lang); })[0] || null;
    return voixFr;
  }
  if ('speechSynthesis' in window) {
    chercherVoix();
    try { window.speechSynthesis.addEventListener('voiceschanged', chercherVoix); } catch (e) { /* ancien navigateur */ }
  }
  function majBoutonVoix() {
    var b = document.getElementById('btn-voix');
    if (!b) return;
    b.textContent = enCours ? '⏹ Arrêter' : '🔊 Écouter';
    b.classList.toggle('lecture-en-cours', enCours);
  }
  function arreter() {
    file = []; enCours = false;
    try { lecteur.pause(); } catch (e) { /* rien */ }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    majBoutonVoix();
  }
  function suivant() {
    if (!enCours) return;
    if (!file.length) { enCours = false; majBoutonVoix(); return; }
    partEnCours = file.shift();
    var fichier = AUDIO[cle(partEnCours)];
    if (fichier) {
      lecteur.src = 'audio/' + fichier;
      var p = lecteur.play();
      if (p && p.catch) p.catch(function (e) {
        if (e && e.name === 'NotAllowedError') { arreter(); toast(T.toucherEncore); return; }
        synthese(partEnCours);
      });
    } else {
      window.__manquants.push(cle(partEnCours));
      synthese(partEnCours);
    }
  }
  lecteur.addEventListener('ended', suivant);
  lecteur.addEventListener('error', function () { if (enCours) synthese(partEnCours); });

  function synthese(t) {
    if (!('speechSynthesis' in window) || !chercherVoix()) {
      if (!prevenu) { prevenu = true; toast(T.pasDeVoix || 'Lecture impossible sur cet appareil.'); }
      suivant();
      return;
    }
    var u = new SpeechSynthesisUtterance(cle(t));
    u.voice = voixFr; u.lang = voixFr.lang; u.rate = 0.9;
    u.onend = suivant; u.onerror = suivant;
    window.speechSynthesis.speak(u);
  }
  function dire(parties) {
    arreter();
    file = (parties || []).filter(function (p) { return p && cle(p); });
    if (!file.length) return;
    enCours = true;
    majBoutonVoix();
    suivant();
  }
  // Ce que le bouton « Écouter » lira ; en lecture auto, lu tout de suite.
  function aLire(parties, auto) {
    partiesCourantes = parties || [];
    if (enCours) arreter();
    if (auto !== false && prefs.auto) dire(partiesCourantes);
  }

  /* ---------- Bandeau : réglages ---------- */
  function majBoutons() {
    document.documentElement.classList.toggle('grand', prefs.grand);
    var b;
    if ((b = document.getElementById('btn-taille'))) { b.textContent = prefs.grand ? 'A– Texte normal' : 'A+ Agrandir'; b.setAttribute('aria-pressed', String(prefs.grand)); }
    if ((b = document.getElementById('btn-auto'))) { b.textContent = 'Lecture auto : ' + (prefs.auto ? 'oui' : 'non'); b.setAttribute('aria-pressed', String(prefs.auto)); }
    if ((b = document.getElementById('btn-sons'))) { b.textContent = '🔔 Sons : ' + (prefs.sons ? 'oui' : 'non'); b.setAttribute('aria-pressed', String(prefs.sons)); }
    if ((b = document.getElementById('btn-stats'))) {
      var actif = prefs.stats && !pasDePistage();
      b.textContent = 'Participer aux statistiques anonymes : ' + (actif ? 'oui' : 'non') + (pasDePistage() ? ' (votre navigateur demande à ne pas être pisté)' : '');
      b.setAttribute('aria-pressed', String(actif));
      if (pasDePistage()) b.disabled = true;
    }
  }
  document.addEventListener('DOMContentLoaded', function () {
    majBoutons();
    var b;
    if ((b = document.getElementById('btn-taille'))) b.addEventListener('click', function () { prefs.grand = !prefs.grand; ecrirePref('grand', prefs.grand); majBoutons(); if (prefs.grand) stat('option', '', 'agrandir', 0, 0, 'agrandir'); });
    if ((b = document.getElementById('btn-sons'))) b.addEventListener('click', function () { prefs.sons = !prefs.sons; ecrirePref('sons', prefs.sons); majBoutons(); son('neutre'); if (!prefs.sons) stat('option', '', 'sons-coupes', 0, 0, 'sons'); });
    if ((b = document.getElementById('btn-stats'))) b.addEventListener('click', function () {
      if (pasDePistage()) return;
      prefs.stats = !prefs.stats; ecrirePref('stats', prefs.stats); majBoutons();
      annoncer(prefs.stats ? 'Statistiques anonymes activées.' : 'Statistiques désactivées : plus rien ne sera envoyé depuis cet appareil.');
    });
    if ((b = document.getElementById('btn-auto'))) b.addEventListener('click', function () {
      prefs.auto = !prefs.auto; ecrirePref('auto', prefs.auto); majBoutons();
      if (prefs.auto) { dire(partiesCourantes); stat('option', '', 'lecture-auto', 0, 0, 'auto'); } else arreter();
    });
    if ((b = document.getElementById('btn-voix'))) b.addEventListener('click', function () {
      if (enCours) arreter(); else { dire(partiesCourantes); stat('option', '', 'ecouter', 0, 0, 'ecouter'); }
    });
    if (!partiesCourantes.length && window.LECTURE_PAGE) aLire(window.LECTURE_PAGE, false);
    stat('visite');
    if (window.DEMARRER) { window.DEMARRER(); stat('debut'); }
  });

  /* ---------- Score commun à la page ---------- */
  var score = { n: 0, max: 0 };
  function majEtoiles(gagne) {
    var e = document.getElementById('etoiles');
    if (!e) return;
    e.textContent = '⭐ ' + score.n + (score.n > 1 ? ' étoiles' : ' étoile');
    if (gagne) { e.classList.remove('gagne'); void e.offsetWidth; e.classList.add('gagne'); }
  }
  function gagner(n) { score.n += (n || 1); majEtoiles(true); }
  function progression(texte, fait, total) {
    var p = document.getElementById('progression');
    if (p) p.textContent = texte;
    var b = document.querySelector('#barre-jeu > div');
    if (b) b.style.width = Math.round((fait / total) * 100) + '%';
  }

  /* ---------- Texte avec indices cachés ----------
     Un segment est soit du texte, soit {t, titre, i} (un indice). */
  function segments(liste, ctx) {
    var frag = document.createDocumentFragment();
    (Array.isArray(liste) ? liste : [liste]).forEach(function (s) {
      if (typeof s === 'string') { frag.appendChild(document.createTextNode(s)); return; }
      var span = el('span', { class: 'indice-cache', text: s.t });
      if (ctx) ctx.indices.push({ noeud: span, data: s });
      frag.appendChild(span);
    });
    return frag;
  }

  /* ---------- Maquettes : SMS, appel, mail, vidéo, porte ---------- */
  function barreEtat() {
    return deco('div', { class: 'barre-etat' }, [el('span', { text: '10:41' }), el('span', { text: '📶 🔋' })]);
  }
  var maquettes = {
    sms: function (s, ctx) {
      var nom = el('p', { class: 'nom' }, [vh('SMS reçu de : '), segments(s.de, ctx)]);
      return el('div', { class: 'telephone', role: 'group', 'aria-label': 'SMS reçu' }, [
        barreEtat(),
        el('div', { class: 'sms-tete' }, [
          deco('span', { class: 'retour-fleche', text: '‹' }),
          deco('span', { class: 'avatar', text: s.initiale || '?' , style: s.couleur ? 'background:' + s.couleur : null }),
          el('div', null, [nom, s.sous ? el('p', { class: 'sous-nom', text: s.sous }) : null])
        ]),
        el('div', { class: 'sms-corps' }, [
          deco('p', { class: 'sms-date', text: s.date || 'Aujourd’hui 10:41' }),
          el('p', { class: 'sms-bulle' }, [vh('Message : '), segments(s.texte, ctx)])
        ]),
        deco('div', { class: 'sms-saisie' }, [el('span', { text: 'Message' }), el('b', { text: '↑' })])
      ]);
    },
    appel: function (s, ctx) {
      return el('div', { role: 'group', 'aria-label': 'Appel entrant' }, [
        el('div', { class: 'telephone' }, [
          el('div', { class: 'appel' }, [
            el('p', { class: 'etat-appel', text: 'Appel entrant…' }),
            deco('div', { class: 'avatar-appel', text: s.icone || '👤' }),
            el('p', { class: 'nom-appel' }, [vh('Appelant : '), segments(s.de, ctx)]),
            s.numero ? el('p', { class: 'num-appel' }, [segments(s.numero, ctx)]) : null,
            deco('div', { class: 'boutons-appel' }, [el('span', { class: 'refuser', text: '✆' }), el('span', { class: 'accepter', text: '✆' })])
          ])
        ]),
        el('div', { class: 'paroles' }, [el('p', { class: 'qui', text: 'Au bout du fil :' }), el('p', null, [segments(s.texte, ctx)])])
      ]);
    },
    mail: function (s, ctx) {
      return el('div', { class: 'mail', role: 'group', 'aria-label': 'Mail reçu' }, [
        deco('div', { class: 'barre-mail' }, [el('i', { style: 'background:#F87171' }), el('i', { style: 'background:#FBBF24' }), el('i', { style: 'background:#34D399' }), ' Boîte de réception']),
        el('div', { class: 'champs' }, [
          el('p', null, [el('span', { class: 'lbl', text: 'De : ' }), segments(s.de, ctx), ' ', el('span', null, ['<', segments(s.adresse, ctx), '>'])]),
          el('p', null, [el('span', { class: 'lbl', text: 'Objet : ' }), el('span', { class: 'objet' }, [segments(s.objet, ctx)])])
        ]),
        el('div', { class: 'corps-mail' }, [
          s.logo ? deco('span', { class: 'logo-faux', text: s.logo }) : null,
          el('p', null, [segments(s.texte, ctx)]),
          s.bouton ? el('div', { class: 'faux-bouton' }, [vh('Bouton : '), segments(s.bouton, ctx)]) : null
        ])
      ]);
    },
    video: function (s, ctx) {
      return el('div', { class: 'video', role: 'group', 'aria-label': 'Vidéo sponsorisée' }, [
        deco('div', { class: 'ecran', html: SVG_PRESENTATEUR + '<span class="sponso">Sponsorisé</span><span class="lecture">▶</span>' }),
        el('p', { class: 'qui-video' }, ['Vidéo : ', segments(s.de, ctx)]),
        el('p', { class: 'sous-titre' }, [segments(s.texte, ctx)]),
        el('div', { class: 'pied-video' }, [
          s.bouton ? el('span', { class: 'faux-bouton' }, [vh('Bouton : '), segments(s.bouton, ctx)]) : null,
          deco('span', { text: '👍 12 k   💬 840' })
        ])
      ]);
    },
    porte: function (s, ctx) {
      return el('div', { class: 'porte-scene', role: 'group', 'aria-label': 'On sonne à la porte' }, [
        deco('div', { html: SVG_PORTE }),
        el('div', { class: 'paroles' }, [el('p', { class: 'qui' }, [segments(s.de, ctx), ' :']), el('p', null, [segments(s.texte, ctx)])])
      ]);
    }
  };

  var SVG_PRESENTATEUR = '<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice">' +
    '<rect x="0" y="128" width="320" height="52" fill="#0B1B3F"/><rect x="40" y="132" width="240" height="10" rx="5" fill="#1D4ED8"/>' +
    '<path d="M110 180 L120 118 Q160 100 200 118 L210 180 Z" fill="#1F2937"/><path d="M152 112 L160 150 L168 112 Z" fill="#B91C1C"/>' +
    '<path d="M148 108 L160 118 L172 108 L168 104 L152 104 Z" fill="#F9FAFB"/>' +
    '<rect x="151" y="88" width="18" height="20" fill="#E8B48A"/><circle cx="160" cy="72" r="27" fill="#F1C29B"/>' +
    '<path d="M133 68 Q136 40 162 42 Q186 42 187 66 Q178 52 160 54 Q142 54 133 68 Z" fill="#4B3621"/>' +
    '<circle cx="150" cy="73" r="3" fill="#1F2937"/><circle cx="170" cy="73" r="3" fill="#1F2937"/>' +
    '<path d="M150 85 Q160 93 170 85" stroke="#7C2D12" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<text x="250" y="60" font-size="26" font-weight="900" fill="#FDE047" font-family="Verdana">€€€</text></svg>';

  var SVG_PORTE = '<svg viewBox="0 0 220 300">' +
    '<rect x="10" y="10" width="200" height="290" rx="6" fill="#E9D3B5"/><rect x="30" y="30" width="160" height="270" rx="4" fill="#8B5E3C"/>' +
    '<rect x="48" y="150" width="124" height="120" rx="6" fill="#7A5133"/><circle cx="168" cy="170" r="8" fill="#F2C94C"/>' +
    '<circle cx="110" cy="92" r="58" fill="#CFE6F5" stroke="#3B2A1E" stroke-width="8"/>' +
    '<clipPath id="oeil"><circle cx="110" cy="92" r="54"/></clipPath><g clip-path="url(#oeil)">' +
    '<path d="M62 150 L72 112 Q110 96 148 112 L158 150 Z" fill="#FACC15"/><rect x="84" y="112" width="8" height="40" fill="#E5E7EB"/><rect x="128" y="112" width="8" height="40" fill="#E5E7EB"/>' +
    '<circle cx="110" cy="80" r="20" fill="#E8B48A"/><path d="M88 74 Q110 52 132 74 L136 70 Q110 44 84 70 Z" fill="#1E3A8A"/><rect x="84" y="68" width="52" height="8" rx="3" fill="#1E3A8A"/>' +
    '<circle cx="103" cy="82" r="2.5" fill="#111"/><circle cx="117" cy="82" r="2.5" fill="#111"/><path d="M103 91 Q110 95 117 91" stroke="#7C2D12" stroke-width="2.5" fill="none"/>' +
    '<rect x="132" y="112" width="26" height="34" rx="3" fill="#F9FAFB" stroke="#6B7280" stroke-width="2"/></g></svg>';

  function rendreSupport(s, ctx) { return s && maquettes[s.type] ? maquettes[s.type](s, ctx) : null; }

  /* =====================================================================
     QUIZ : une question à la fois, explication, chasse aux indices, action
     ===================================================================== */
  function quiz(o) {
    var racine = document.getElementById(o.racine);
    var items = o.questions, i = 0, dejaJoue = !!o.focusDebut;
    items.forEach(function (q) { score.max += 1 + (q.indices ? q.indices.length : 0) + (q.action ? 1 : 0); });
    majEtoiles();

    function afficher() {
      racine.innerHTML = '';
      var q = items[i], n = items.length;
      var txtProg = f(T.question, { i: i + 1, n: n });
      progression(txtProg, i, n);
      var ctx = { indices: [] };
      var titre = el('h2', { class: 'consigne' }, [vh(txtProg + ' '), q.consigne || o.consigne]);
      var bloc = el('section', { class: 'question', 'aria-label': txtProg });
      bloc.appendChild(titre);
      if (q.carte) bloc.appendChild(el('div', { class: 'grande-carte' }, [deco('span', { class: 'illu', text: q.carte }), el('p', { text: q.texte })]));
      var sup = rendreSupport(q.support, ctx);
      if (sup) bloc.appendChild(el('div', { class: 'maquette' }, [sup]));
      if (q.texte && !q.carte) bloc.appendChild(el('p', { class: 'texte-question', text: q.texte }));

      var choix = q.choix || o.choix;
      var zoneChoix = el('div', { class: 'choix' });
      var boutons = choix.map(function (c) {
        var b = el('button', { class: 'btn ' + (c.classe || ''), type: 'button' }, [c.icone ? deco('span', { class: 'gros', text: c.icone }) : null, c.label]);
        b._id = c.id;
        b.addEventListener('click', function () { repondre(q, c.id, boutons, bloc, ctx, sup); });
        zoneChoix.appendChild(b);
        return b;
      });
      bloc.appendChild(zoneChoix);
      racine.appendChild(bloc);
      if (dejaJoue) focusSur(titre);
      dejaJoue = true;

      var lire = [txtProg, q.consigne || o.consigne].concat(q.lecture || []);
      if (q.texte) lire.push(q.texte);
      choix.forEach(function (c, k) { lire.push(f(T.reponseNum, { i: k + 1 })); lire.push(c.label); });
      if (i === 0 && o.lectureAvant) lire = o.lectureAvant.concat(lire);
      aLire(lire, i > 0 || !!o.focusDebut);
    }

    function marquer(boutons, bonneId, choisiId) {
      boutons.forEach(function (b) {
        b.disabled = true;
        if (b._id === bonneId) { b.classList.add('bon'); b.appendChild(vh(' (bonne réponse)')); }
        else if (b._id === choisiId) { b.classList.add('mauvais'); b.appendChild(vh(' (votre réponse)')); }
      });
    }

    function repondre(q, id, boutons, bloc, ctx, sup) {
      var juste = id === q.reponse;
      stat('reponse', q.stat, juste ? 'juste' : 'faux');
      marquer(boutons, q.reponse, id);
      if (juste) { gagner(); son('bon'); } else son('mauvais');
      var verdict = juste ? T.bravo : T.rate;
      var retour = el('div', { class: 'retour ' + (juste ? 'bon' : 'mauvais') }, [
        el('p', { class: 'verdict', text: verdict }),
        el('p', { text: q.explication })
      ]);
      var lire = [verdict, q.explication];
      if (q.rassurant) {
        retour.appendChild(el('p', { class: 'verdict', text: T.rassurant }));
        retour.appendChild(el('ul', { class: 'liste-ok' }, q.rassurant.map(function (r) { return el('li', { text: r }); })));
        lire.push(T.rassurant); lire = lire.concat(q.rassurant);
      }
      bloc.appendChild(retour);
      var actions = el('div', { class: 'actions' });
      bloc.appendChild(actions);

      if (q.indices && ctx.indices.length) {
        lire.push(f(T.missionConsigne, { n: ctx.indices.length }));
        chasse(q, bloc, ctx, sup, actions);
      } else {
        actions.appendChild(boutonSuite(q, bloc));
      }
      focusSur(retour);
      aLire(lire);
    }

    function boutonSuite(q, bloc) {
      var dernier = i + 1 >= items.length;
      var lbl = q.action ? T.continuer : (dernier ? T.resultat : T.suivante);
      return el('button', { class: 'btn btn-principal', type: 'button', text: lbl, onclick: function () {
        if (q.action) { this.remove(); action(q, bloc); } else allerSuivant();
      } });
    }

    function chasse(q, bloc, ctx, sup, actions) {
      var total = ctx.indices.length, trouves = 0, parLeJoueur = 0;
      var compteur = el('p', { class: 'compteur', 'aria-live': 'polite', text: f(T.missionCompteur, { x: 0, n: total }) });
      var liste = el('ol', { class: 'liste-indices' });
      var mission = el('div', { class: 'mission' }, [
        el('h3', { class: 'titre-mission', text: T.missionTitre }),
        el('p', { text: f(T.missionConsigne, { n: total }) }),
        compteur, liste
      ]);
      bloc.insertBefore(mission, actions);
      var suite = boutonSuite(q, bloc);
      var montrer = el('button', { class: 'btn-lien', type: 'button', text: T.montrerIndices, onclick: function () {
        ctx.indices.forEach(function (x, k) { if (!x.trouve) trouver(k, false); });
        montrer.remove();
      } });
      actions.appendChild(montrer);
      actions.appendChild(suite);
      suite.addEventListener('click', function () { stat('indices', q.stat, '', parLeJoueur, total); });

      // Les indices restent du texte normal (aucun effet au survol) : il faut vraiment les chercher.
      // Pour le clavier et les lecteurs d'écran, ce sont des boutons (role="button").
      ctx.indices.forEach(function (x, k) {
        var b = el('span', { class: 'indice', role: 'button', tabindex: '0', text: x.data.t });
        b.addEventListener('click', function (e) { e.stopPropagation(); trouver(k, true); });
        b.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); trouver(k, true); }
        });
        x.noeud.replaceWith(b);
        x.noeud = b;
      });
      sup.classList.add('en-chasse');
      sup.addEventListener('click', function (e) {
        if (trouves < total && !e.target.closest('.indice')) { son('neutre'); toast(T.pasIndice); }
      });

      function trouver(k, parJoueur) {
        var x = ctx.indices[k];
        if (x.trouve) { aLire([x.data.lecture]); return; }
        x.trouve = true; trouves++;
        x.noeud.classList.add('trouve');
        x.noeud.setAttribute('aria-disabled', 'true');
        x.noeud.appendChild(deco('span', { class: 'pastille', text: String(trouves) }));
        x.noeud.appendChild(vh(' (indice trouvé)'));
        liste.appendChild(el('li', null, [el('b', { text: x.data.titre }), ' : ' + x.data.i]));
        if (parJoueur) { gagner(); son('trouve'); parLeJoueur++; }
        compteur.textContent = trouves === total ? T.indicesTous : f(T.missionCompteur, { x: trouves, n: total });
        if (parJoueur) {
          annoncer(x.data.titre + ' : ' + x.data.i);
          var lire = [x.data.lecture];
          if (trouves === total) { son('bon'); lire.push(T.indicesTous); }
          aLire(lire);
        }
        if (trouves === total) { if (montrer.parentNode) montrer.remove(); sup.classList.remove('en-chasse'); }
      }
    }

    function action(q, bloc) {
      var a = q.action;
      var titre = el('h3', { class: 'consigne', text: a.question });
      var zone = el('div', { class: 'question-action' }, [titre]);
      var choixZone = el('div', { class: 'choix colonne' });
      var boutons = a.choix.map(function (c) {
        var b = el('button', { class: 'btn proposition', type: 'button' }, [c.icone ? deco('span', { class: 'icone-prop', text: c.icone }) : null, c.label]);
        b._id = c.id;
        b.addEventListener('click', function () {
          var juste = c.id === a.reponse;
          stat('reponse', q.stat ? q.stat + ' : que faire' : '', juste ? 'juste' : 'faux');
          marquer(boutons, a.reponse, c.id);
          if (juste) { gagner(); son('bon'); } else son('mauvais');
          var verdict = juste ? T.bravo : T.rate;
          var retour = el('div', { class: 'retour ' + (juste ? 'bon' : 'mauvais') }, [el('p', { class: 'verdict', text: verdict }), el('p', { text: a.explication })]);
          zone.appendChild(retour);
          var dernier = i + 1 >= items.length;
          zone.appendChild(el('div', { class: 'actions' }, [el('button', { class: 'btn btn-principal', type: 'button', text: dernier ? T.resultat : T.suivante, onclick: allerSuivant })]));
          focusSur(retour);
          aLire([verdict, a.explication]);
        });
        choixZone.appendChild(b);
        return b;
      });
      zone.appendChild(choixZone);
      bloc.appendChild(zone);
      focusSur(titre);
      var lire = [a.question];
      a.choix.forEach(function (c, k) { lire.push(f(T.reponseNum, { i: k + 1 })); lire.push(c.label); });
      aLire(lire);
    }

    function allerSuivant() {
      i++;
      if (i < items.length) afficher(); else fin(o);
    }
    o.rejouer = function () { i = 0; score.n = o.etoilesDepart || 0; majEtoiles(); afficher(); };
    afficher();
  }

  /* ---------- Écran de fin commun ---------- */
  function fin(o) {
    var racine = document.getElementById(o.racine);
    racine.innerHTML = '';
    progression(T.termine, 1, 1);
    var pct = score.max ? score.n / score.max : 0;
    var niv = (o.niveaux || []).filter(function (x) { return pct >= x.min; })[0] || { badge: '🎉', titre: '', message: '' };
    var txtScore = f(T.scoreTxt, { x: score.n, n: score.max });
    var titre = el('h2', { text: o.titreFin || T.termine });
    var bloc = el('section', { class: 'question resultat' }, [
      deco('span', { class: 'badge-niveau', text: niv.badge }),
      titre,
      el('p', { class: 'niveau', text: niv.titre }),
      el('p', { class: 'score' }, [deco('span', { text: '⭐ ' }), txtScore]),
      el('p', { text: niv.message }),
      o.bilan ? el('ul', { class: 'bilan' }, o.bilan().map(function (b) { return el('li', { text: b }); })) : null,
      o.reflexes ? el('div', { class: 'reflexes' }, [el('h3', { text: T.reflexesTitre }), el('ul', null, o.reflexes.map(function (r) { return el('li', { text: r }); }))]) : null,
      el('div', { class: 'choix' }, [
        el('button', { class: 'btn btn-principal', type: 'button', text: T.rejouer, onclick: function () { arreter(); window.location.reload(); } }),
        o.suite ? el('a', { class: 'btn', href: o.suite.href, text: o.suite.label }) : null,
        el('a', { class: 'btn', href: 'index.html', text: T.accueil })
      ])
    ]);
    stat('fin', '', '', score.n, score.max);
    var lireAtelier = [];
    var dejaRepondu = false;
    try { dejaRepondu = sessionStorage.getItem('jp-atelier') === '1'; } catch (e) { /* rien */ }
    if (statsActives() && !dejaRepondu) {
      var zoneAtelier = el('div', { class: 'retour info question-atelier' });
      var qa = el('p', { class: 'verdict', text: T.atelierQuestion });
      var boutonsA = el('div', { class: 'choix' });
      [['oui', T.atelierOui], ['non', T.atelierNon], ['nsp', T.atelierNsp]].forEach(function (x) {
        boutonsA.appendChild(el('button', { class: 'btn', type: 'button', text: x[1], onclick: function () {
          stat('atelier', '', x[0]);
          try { sessionStorage.setItem('jp-atelier', '1'); } catch (e) { /* rien */ }
          zoneAtelier.innerHTML = '';
          var merci = el('p', { class: 'verdict', text: T.atelierMerci });
          zoneAtelier.appendChild(merci);
          focusSur(merci);
          aLire([T.atelierMerci]);
        } }));
      });
      zoneAtelier.appendChild(qa); zoneAtelier.appendChild(boutonsA);
      bloc.insertBefore(zoneAtelier, bloc.lastChild);
      lireAtelier = [T.atelierQuestion, T.atelierOui, T.atelierNon, T.atelierNsp];
    }
    racine.appendChild(bloc);
    son('fin');
    if (pct >= 0.6) confettis();
    focusSur(titre);
    var lire = [o.titreFin || T.termine, txtScore, niv.titre, niv.message];
    if (o.reflexes) { lire.push(T.reflexesTitre); lire = lire.concat(o.reflexes); }
    aLire(lire.concat(lireAtelier));
  }

  /* =====================================================================
     DISCUSSION SIMULÉE AVEC UNE IA
     ===================================================================== */
  function chat(o) {
    var racine = document.getElementById(o.racine);
    var tours = o.tours, i = 0, dejaJoue = !!o.focusDebut;
    score.max += tours.length;
    majEtoiles();

    function afficher() {
      racine.innerHTML = '';
      var t = tours[i], n = tours.length;
      var txtProg = f(T.situation, { i: i + 1, n: n });
      progression(txtProg, i, n);
      var titre = el('h2', { class: 'consigne' }, [vh(txtProg + ' '), t.situation]);
      var fil = el('div', { class: 'chat-fil' });
      var chatBox = el('div', { class: 'chat', role: 'group', 'aria-label': 'Discussion avec un assistant IA' }, [
        deco('div', { class: 'chat-tete' }, [el('span', { text: '🤖' }), el('span', { text: 'Assistant IA' })]),
        fil
      ]);
      if (t.iaAvant) fil.appendChild(el('p', { class: 'bulle-ia' }, [el('span', { class: 'qui', text: 'Assistant IA :' }), t.iaAvant]));
      var question = t.question || T.ecrire;
      var zone = el('div', { class: 'choix colonne' });
      var bloc = el('section', { class: 'question', 'aria-label': txtProg }, [titre, chatBox, el('p', { class: 'consigne', style: 'margin-top:16px', text: question }), zone]);
      var premierEssai = true, reussi = false;
      var boutons = t.propositions.map(function (p) {
        var b = el('button', { class: 'btn proposition', type: 'button' }, [deco('span', { class: 'icone-prop', text: p.envoi === false ? '👉' : '✉️' }), p.texte]);
        b.addEventListener('click', function () { choisir(p, b); });
        zone.appendChild(b);
        return b;
      });
      racine.appendChild(bloc);
      if (dejaJoue) focusSur(titre);
      dejaJoue = true;
      var lire = [txtProg, t.situation];
      if (t.iaAvant) { lire.push(T.iaDit); lire.push(t.iaAvant); }
      lire.push(question);
      t.propositions.forEach(function (p, k) { lire.push(f(T.reponseNum, { i: k + 1 })); lire.push(p.texte); });
      if (i === 0 && o.lectureAvant) lire = o.lectureAvant.concat(lire);
      aLire(lire, i > 0);

      function choisir(p, b) {
        boutons.forEach(function (x) { x.disabled = true; });
        var anc = bloc.querySelectorAll('.retour, .actions');
        Array.prototype.forEach.call(anc, function (x) { x.remove(); });
        var bloque = p.bon === false;
        if (p.envoi !== false) {
          fil.appendChild(el('p', { class: 'bulle-moi' + (bloque ? ' bloque' : '') }, [vh('Vous : '), el('span', { class: 'barre-texte', text: p.texte }),
            bloque ? el('span', { class: 'etat-envoi', text: T.nonEnvoye }) : null]));
        }
        var suiteFn = function () {
          var cls = p.bon === true ? 'bon' : (p.bon === false ? 'mauvais' : 'info');
          var verdict = p.bon === true ? T.coachBon : (p.bon === false ? T.coachStop : T.coachBof);
          if (p.bon === true && premierEssai) gagner();
          if (premierEssai) stat('reponse', t.stat, p.bon === true ? 'juste' : 'faux');
          son(p.bon === true ? 'bon' : (p.bon === false ? 'mauvais' : 'neutre'));
          var retour = el('div', { class: 'retour ' + cls }, [el('p', { class: 'verdict', text: verdict }), el('p', { text: p.coach })]);
          bloc.appendChild(retour);
          var actions = el('div', { class: 'actions' });
          if (p.bon !== true) {
            actions.appendChild(el('button', { class: 'btn', type: 'button', text: T.autreChoix, onclick: function () {
              boutons.forEach(function (x) { if (x !== b) x.disabled = false; });
              retour.remove(); actions.remove();
              focusSur(zone.querySelector('button:not([disabled])'));
            } }));
          }
          var dernier = i + 1 >= tours.length;
          actions.appendChild(el('button', { class: 'btn btn-principal', type: 'button', text: dernier ? T.continuer : T.situationSuivante, onclick: function () {
            i++;
            if (i < tours.length) afficher(); else o.ensuite();
          } }));
          bloc.appendChild(actions);
          premierEssai = false;
          focusSur(retour);
          var lire = [];
          if (p.ia && !bloque) { lire.push(T.iaDit); lire.push(p.ia); }
          lire.push(verdict); lire.push(p.coach);
          aLire(lire);
        };
        if (p.ia && !bloque) {
          var ecrit = deco('p', { class: 'bulle-ia' }, [el('span', { class: 'ecrit' }, [el('i'), el('i'), el('i')])]);
          fil.appendChild(ecrit);
          setTimeout(function () {
            ecrit.replaceWith(el('p', { class: 'bulle-ia' }, [el('span', { class: 'qui', text: 'Assistant IA :' }), p.ia]));
            suiteFn();
          }, attendre(1100));
        } else suiteFn();
      }
    }
    afficher();
  }

  /* =====================================================================
     SALON : repérer les dangers (chaque objet est un bouton)
     ===================================================================== */
  function salon(o) {
    var racine = document.getElementById(o.racine);
    var dangers = o.zones.filter(function (z) { return z.danger; });
    var total = dangers.length, trouves = [];
    score.max += total;
    majEtoiles();
    progression(f(T.dangersCompteur, { x: 0, n: total }), 0, total);

    var compteur = el('p', { class: 'vh', 'aria-live': 'polite', text: f(T.dangersCompteur, { x: 0, n: total }) });
    var retour = el('div', { class: 'retour info cache' });
    var liste = el('ol', { class: 'liste-dangers' });
    var cadre = el('div', { class: 'salon-cadre', html: o.svg });
    var suite = el('div', { class: 'actions cache' }, [el('button', { class: 'btn btn-principal', type: 'button', text: T.continuer, onclick: o.ensuite })]);

    o.zones.forEach(function (z) {
      var b = el('button', { type: 'button', class: 'zone', 'aria-label': z.nom, style: 'left:' + z.x + '%;top:' + z.y + '%;width:' + z.w + '%;height:' + z.h + '%;' }, [deco('span', { class: 'num' })]);
      b.addEventListener('click', function (e) { e.stopPropagation(); toucher(z, b); });
      cadre.appendChild(b);
    });
    cadre.querySelector('svg').addEventListener('click', function () {
      son('neutre');
      montrer('mauvais', T.rienIci, T.rienIciAide);
      aLire([T.rienIci, T.rienIciAide]);
    });

    var indiceBtn = el('button', { class: 'btn-outil', type: 'button', text: T.indice, onclick: function () {
      var reste = dangers.filter(function (z) { return trouves.indexOf(z.id) === -1; });
      if (!reste.length) return;
      var b = cadre.querySelector('[data-id="' + reste[0].id + '"]');
      b.classList.add('indice-montre');
      setTimeout(function () { b.classList.remove('indice-montre'); }, 3200);
      montrer('info', T.indice, T.indiceMsg);
      focusSur(b);
    } });

    racine.appendChild(el('div', null, [
      el('p', { class: 'vh', text: T.salonAide }),
      compteur, cadre, retour, suite,
      el('h2', { text: T.dangersTrouves }), liste,
      el('p', { class: 'intro' }, [T.bloque + ' ', indiceBtn])
    ]));
    Array.prototype.forEach.call(cadre.querySelectorAll('.zone'), function (b, k) { b.setAttribute('data-id', o.zones[k].id); });
    aLire((o.lectureAvant || []).concat([T.salonAide]), false);

    function montrer(cls, titre, texte) {
      retour.className = 'retour ' + cls;
      retour.innerHTML = '';
      retour.appendChild(el('p', { class: 'verdict', text: titre }));
      retour.appendChild(el('p', { text: texte }));
    }
    function toucher(z, b) {
      if (z.danger) {
        if (trouves.indexOf(z.id) === -1) {
          trouves.push(z.id);
          b.classList.add('trouve');
          b.querySelector('.num').textContent = trouves.length;
          b.setAttribute('aria-label', z.nom + ' : danger trouvé');
          liste.appendChild(el('li', null, [el('b', { text: z.titre }), ' : ' + z.texte]));
          gagner(); son('trouve');
          var txt = f(T.dangersCompteur, { x: trouves.length, n: total });
          compteur.textContent = txt;
          progression(txt, trouves.length, total);
        }
        montrer('bon', z.annonce, z.texte);
        var lire = [z.annonce, z.texte];
        if (trouves.length === total) {
          son('fin'); suite.classList.remove('cache');
          retour.appendChild(el('p', { class: 'verdict', text: T.salonFini }));
          lire.push(T.salonFini);
          aLire(lire);
          focusSur(retour);
          return;
        }
        annoncer(z.annonce + ' ' + z.texte);
        aLire(lire);
      } else {
        b.classList.add('sans-danger');
        b.setAttribute('aria-label', z.nom + ' : pas de danger');
        son('neutre');
        montrer('info', z.annonce, z.texte);
        annoncer(z.annonce + ' ' + z.texte);
        aLire([z.annonce, z.texte]);
      }
    }
  }

  /* =====================================================================
     ORDRE : remettre des étapes dans l’ordre, une par une
     ===================================================================== */
  function ordre(o) {
    var racine = document.getElementById(o.racine);
    var etapes = o.etapes, total = etapes.length, k = 0, rate = false;
    score.max += total;
    majEtoiles();
    racine.innerHTML = '';
    var titre = el('h2', { class: 'consigne', text: o.consigne });
    var fait = el('ol', { class: 'ordre-fait', 'aria-label': T.etapesPlacees });
    var question = el('p', { class: 'consigne' });
    var zone = el('div', { class: 'choix colonne' });
    var bloc = el('section', { class: 'question' }, [titre, el('p', { class: 'intro', text: o.aide }), fait, question, zone]);
    racine.appendChild(bloc);
    var restants = o.melange.map(function (idx) { return etapes[idx]; });
    focusSur(titre);
    tour(true);

    function tour(premier) {
      progression(f(T.etape, { i: Math.min(k + 1, total), n: total }), k, total);
      zone.innerHTML = '';
      var q = f(T.ordreQuelle, { k: k + 1 });
      question.textContent = q;
      rate = false;
      restants.forEach(function (e) {
        var b = el('button', { class: 'btn proposition', type: 'button' }, [deco('span', { class: 'icone-prop', text: e.icone }), e.texte]);
        b.addEventListener('click', function () { choisir(e, b); });
        zone.appendChild(b);
      });
      var lire = premier ? [o.consigne, o.aide, q] : [q];
      restants.forEach(function (e) { lire.push(e.texte); });
      aLire(lire);
    }
    function choisir(e, b) {
      if (e === etapes[k]) {
        if (!rate) gagner();
        stat('reponse', 'Se relever : étape ' + (k + 1), rate ? 'faux' : 'juste');
        son('bon');
        fait.appendChild(el('li', { text: e.texte }));
        restants.splice(restants.indexOf(e), 1);
        k++;
        if (k < total) {
          annoncer(T.ordreBravo + ' ' + e.texte);
          tour(false);
          focusSur(question);
        } else termine();
      } else {
        rate = true;
        son('mauvais');
        b.classList.remove('secoue'); void b.offsetWidth; b.classList.add('secoue');
        toast(T.ordrePasEncore);
        aLire([T.ordrePasEncore]);
      }
    }
    function termine() {
      progression(f(T.etape, { i: total, n: total }), total, total);
      question.remove(); zone.remove();
      son('fin');
      var retour = el('div', { class: 'retour bon' }, [el('p', { class: 'verdict', text: o.fin.titre }), el('p', { text: o.fin.texte })]);
      bloc.appendChild(retour);
      bloc.appendChild(el('div', { class: 'actions' }, [el('button', { class: 'btn btn-principal', type: 'button', text: T.continuer, onclick: o.ensuite })]));
      focusSur(retour);
      aLire([o.fin.titre, o.fin.texte]);
    }
  }

  /* ---------- Changer de partie (titre de la page) ---------- */
  function partie(titre, intro) {
    var h = document.querySelector('#entete-page h1');
    var p = document.querySelector('#entete-page .intro');
    if (h) h.textContent = titre;
    if (p) p.textContent = intro;
    if (h) focusSur(h);
  }

  window.Jeu = {
    quiz: quiz, chat: chat, salon: salon, ordre: ordre, partie: partie, fin: fin,
    dire: dire, aLire: aLire, arreter: arreter, score: score, cle: cle,
    etat: function () { return { parties: partiesCourantes.slice(), enCours: enCours, src: lecteur.currentSrc }; }
  };
})();
