/* © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE). */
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
  // Voix enregistrées : { empreinte du texte : fichier }. Les phrases communes à toutes les pages sont dans textes.js (AUDIO_T).
  var AUDIO = Object.assign({}, window.AUDIO_T || {}, window.AUDIO || {});
  window.__manquants = [];

  /* ---------- Outils ---------- */
  function f(modele, v) { return String(modele).replace(/\{(\w+)\}/g, function (_, k) { return v[k]; }); }
  var RE_EMOJI = /[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu;
  function cle(s) { return String(s).replace(RE_EMOJI, '').replace(/\s+/g, ' ').trim(); }
  // Empreinte courte d’un texte (FNV-1a 32 bits, base 36) : la même que hachage() dans outils/build.py.
  function empreinte(s) { var x = 0x811c9dc5; for (var i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(36); }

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
  var prefs = { grand: lirePref('grand', false), auto: lirePref('auto', false), sons: lirePref('sons', true), stats: lirePref('stats', true),
    falc: lirePref('falc', false), dys: lirePref('dys', false) };
  prefs.vitesse = (function () { try { return parseFloat(localStorage.getItem('jp-vitesse')) || 1; } catch (e) { return 1; } })();
  var VITESSES = [[1, 'normale'], [0.8, 'lente'], [1.2, 'rapide']];

  /* ---------- Mode projection (atelier) : ?projection=1 ---------- */
  // Exercice ouvert à l'intérieur d'un diaporama : ?diapo=1 (même comportement que la projection)
  try { if (window.console && !/[?&]diapo=1/.test(location.search)) console.info('© 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Ce code ne peut pas être copié ni réutilisé sans autorisation écrite : https://uc95.github.io/jeux-prevention/droits.html'); } catch (e) { /* rien */ }
  var INTEGRE = /[?&]diapo=1/.test(location.search) && window.parent !== window;
  var PROJECTION = /[?&]projection=1/.test(location.search) || INTEGRE;
  if (PROJECTION) document.documentElement.classList.add('projection');
  if (INTEGRE) document.documentElement.classList.add('integre');
  function versDiaporama(msg, extra) { try { var m = { jp: msg }; if (extra) Object.keys(extra).forEach(function (k) { m[k] = extra[k]; }); window.parent.postMessage(m, location.origin); } catch (e) { /* rien */ } }
  // Touche « suivante » de la télécommande dans un exercice : on appuie sur le bouton principal visible
  // (Montrer la réponse, Suivante, Continuer le diaporama…). Choisir une réponse reste un geste au doigt ou à la souris.
  function actionPrincipale() {
    var jeu = document.getElementById('jeu'); if (!jeu) return false;
    function visible(b) { return b && !b.disabled && b.offsetParent !== null; }
    var m = jeu.querySelector('.btn-montrer');
    if (visible(m)) { m.click(); return true; }
    var bs = jeu.querySelectorAll('.btn-principal');
    for (var j = bs.length - 1; j >= 0; j--) if (visible(bs[j])) { bs[j].click(); return true; }
    return false;
  }
  if (INTEGRE) {
    document.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'PageDown') { e.preventDefault(); actionPrincipale(); }
      else if (e.key === 'PageUp') { e.preventDefault(); versDiaporama('touche', { touche: 'precedente' }); }
      else if (e.key === 'b' || e.key === 'B' || e.key === '.') { var tg = e.target && e.target.tagName; if (tg !== 'INPUT' && tg !== 'TEXTAREA') versDiaporama('touche', { touche: 'noir' }); }
      else if (e.key === 'F5') { e.preventDefault(); versDiaporama('touche', { touche: 'plein' }); }
    });
    window.addEventListener('message', function (e) {
      if (e.origin === location.origin && e.data && e.data.jp === 'touche-suivant') actionPrincipale();
    });
  }

  /* ---------- Outils de tirage au sort ---------- */
  function melanger(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function tirer(a, n) { return n ? melanger(a).slice(0, n) : a.slice(); }
  // Dans un diaporama, l'animateur a choisi les questions à poser (paramètre q=0,4,5) : on les garde, dans l'ordre.
  function questionsChoisies(a, n) {
    var m = INTEGRE && /[?&]q=([0-9,]+)/.exec(location.search);
    if (m) {
      var choix = m[1].split(',').map(Number).filter(function (k) { return k >= 0 && k < a.length; }).map(function (k) { return a[k]; });
      if (choix.length) return choix;
    }
    return tirer(a, n);
  }
  // Texte d'explication : version facile à lire si le réglage est activé
  function expl(x, champ) { return prefs.falc && x.facile ? x.facile : x[champ || 'explication']; }
  function paraExpl(t) { return el('p', { class: 'texte-explication', text: prefs.falc ? t.replace(/([.!?]) /g, '$1\n') : t }); }

  /* ---------- Progression (gardée sur cet appareil seulement) ---------- */
  function lireProgres() { try { return JSON.parse(localStorage.getItem('jp-progres') || '{}'); } catch (e) { return {}; } }
  function ecrireProgres(p) { try { localStorage.setItem('jp-progres', JSON.stringify(p)); } catch (e) { /* rien */ } }
  function enregistrerModule(id, n, max) {
    if (PROJECTION || !id) return false;
    var p = lireProgres(), valide = max ? n / max >= 0.6 : true;
    var ancien = p[id] || {};
    p[id] = { valide: valide || !!ancien.valide, meilleur: Math.max(n, ancien.meilleur || 0), max: max, date: new Date().toISOString().slice(0, 10) };
    ecrireProgres(p);
    return valide;
  }

  /* ---------- Statistiques anonymes ----------
     Envoie seulement : jeu, type d'événement, nom court de la question, juste/faux, score,
     provenance (?src= du QR code d'atelier). Aucun identifiant, aucun cookie.
     Désactivées si l'utilisateur refuse ou si le navigateur demande « ne pas me pister ». */
  var JEU = window.JEU_ID || 'accueil';
  var PROJ_STATS = { vote: 1,  visite: 1, debut: 1, fin: 1 };
  function pasDePistage() { return navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true; }
  function statsActives() { return !!window.STATS_URL && prefs.stats && !pasDePistage(); }
  function sourceVisite() { return INTEGRE ? 'diaporama' : PROJECTION ? 'projection' : provenance; }
  var provenance = (function () {
    var m = /[?&]src=([a-z0-9-]{1,30})/.exec(location.search), s = m ? m[1] : '';
    try { if (s) sessionStorage.setItem('jp-src', s); else s = sessionStorage.getItem('jp-src') || ''; } catch (e) { /* rien */ }
    return s;
  })();
  var dejaEnvoye = {};
  function stat(type, question, resultat, valeur, max, uneFois) {
    if (!statsActives()) return;
    if (PROJECTION && !PROJ_STATS[type]) return;
    if (uneFois) { if (dejaEnvoye[uneFois]) return; dejaEnvoye[uneFois] = true; }
    var d = JSON.stringify({ jeu: JEU, type: type, question: question || '', resultat: resultat || '', valeur: valeur || 0, max: max || 0, source: sourceVisite() });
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
  // Chaque lecture a un numéro : une erreur venant d'une lecture déjà remplacée
  // (interruption normale) est ignorée, au lieu d'afficher un faux message d'échec.
  var jeton = 0;
  function arreter() {
    jeton++;
    file = []; enCours = false;
    try { lecteur.pause(); } catch (e) { /* rien */ }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    majBoutonVoix();
  }
  function suivant() {
    if (!enCours) return;
    if (!file.length) { enCours = false; majBoutonVoix(); return; }
    partEnCours = file.shift();
    var mon = ++jeton;
    var fichier = AUDIO[empreinte(cle(partEnCours))];
    if (fichier) {
      lecteur.src = 'audio/' + fichier;
      lecteur.playbackRate = prefs.vitesse;
      try { lecteur.preservesPitch = true; } catch (e) { /* rien */ }
      var p = lecteur.play();
      if (p && p.catch) p.catch(function (e) {
        if (mon !== jeton || !enCours) return;          // lecture remplacée entre-temps : normal
        if (e && e.name === 'AbortError') return;        // interruption : pas une erreur
        if (e && e.name === 'NotAllowedError') { arreter(); toast(T.toucherEncore); return; }
        synthese(partEnCours);
      });
    } else {
      window.__manquants.push(cle(partEnCours));
      synthese(partEnCours);
    }
  }
  lecteur.addEventListener('ended', function () { if (enCours) suivant(); });
  lecteur.addEventListener('error', function () {
    var err = lecteur.error;
    if (!enCours || !err || err.code === 1) return;     // 1 = MEDIA_ERR_ABORTED : interruption normale
    var mon = jeton;
    setTimeout(function () { if (mon === jeton && enCours) synthese(partEnCours); }, 0);
  });

  function synthese(t) {
    if (!('speechSynthesis' in window) || !chercherVoix()) {
      // Vraie panne : le fichier audio n'a pas pu être lu ET l'appareil n'a pas de voix.
      if (!prevenu) { prevenu = true; toast(T.pasDeVoix || 'Lecture impossible sur cet appareil.'); }
      suivant();
      return;
    }
    var u = new SpeechSynthesisUtterance(cle(t));
    u.voice = voixFr; u.lang = voixFr.lang; u.rate = 0.9 * prefs.vitesse;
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
    document.documentElement.classList.toggle('falc', prefs.falc);
    document.documentElement.classList.toggle('dys', prefs.dys);
    var v = VITESSES.filter(function (x) { return x[0] === prefs.vitesse; })[0] || VITESSES[0];
    var bb;
    if ((bb = document.getElementById('btn-vitesse'))) bb.textContent = '🗣️ Voix : ' + v[1];
    if ((bb = document.getElementById('btn-falc'))) { bb.textContent = '📖 Facile à lire : ' + (prefs.falc ? 'oui' : 'non'); bb.setAttribute('aria-pressed', String(prefs.falc)); }
    if ((bb = document.getElementById('btn-dys'))) { bb.textContent = '🔤 Police dyslexie : ' + (prefs.dys ? 'oui' : 'non'); bb.setAttribute('aria-pressed', String(prefs.dys)); }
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

  /* ---------- Envoyer à un proche (partage du jeu ou de la page) ---------- */
  var ADRESSE_SITE = 'https://uc95.github.io/jeux-prevention/';
  function lienPartage() {
    var page = location.pathname.split('/').pop() || 'index.html';
    return ADRESSE_SITE + (page === 'index.html' ? '' : page) + '?src=partage';
  }
  function blocPartage(titre) {
    var url = lienPartage();
    var message = T.partageMessage + ' « ' + titre + ' » : ' + url;
    var zone = el('section', { class: 'partage', 'aria-labelledby': 'partage-titre' });
    var h = el('h2', { id: 'partage-titre', text: T.partageTitre });
    var p = el('p', { text: T.partageIntro });
    var liens = el('div', { class: 'partage-liens', hidden: true });
    function noter(via) { stat('option', '', 'partage', 0, 0, 'partage-' + via); }
    var principal = el('button', { class: 'btn btn-principal', type: 'button', 'aria-expanded': 'false' }, [deco('span', { text: '📤 ' }), T.partageBouton]);
    principal.addEventListener('click', function () {
      if (navigator.share) {
        navigator.share({ title: titre, text: T.partageMessage + ' « ' + titre + ' »', url: url })
          .then(function () { noter('appli'); })
          .catch(function () { /* annulé : on propose les autres moyens */ ouvrir(); });
      } else ouvrir();
    });
    function ouvrir() {
      liens.hidden = false; principal.setAttribute('aria-expanded', 'true');
      focusSur(liens.querySelector('a, button'));
      aLire([T.partageChoisir, T.partageSms, T.partageWhatsapp, T.partageMail, T.partageCopier]);
    }
    var corps = encodeURIComponent(message);
    var sms = el('a', { class: 'btn', href: 'sms:?&body=' + corps }, [deco('span', { text: '💬 ' }), T.partageSms]);
    var wa = el('a', { class: 'btn', href: 'https://wa.me/?text=' + corps, target: '_blank', rel: 'noopener' }, [deco('span', { text: '🟢 ' }), T.partageWhatsapp]);
    var mail = el('a', { class: 'btn', href: 'mailto:?subject=' + encodeURIComponent(titre + ' – ' + T.partageSujet) + '&body=' + corps }, [deco('span', { text: '✉️ ' }), T.partageMail]);
    sms.addEventListener('click', function () { noter('sms'); });
    wa.addEventListener('click', function () { noter('whatsapp'); });
    mail.addEventListener('click', function () { noter('mail'); });
    var copier = el('button', { class: 'btn', type: 'button' }, [deco('span', { text: '🔗 ' }), T.partageCopier]);
    copier.addEventListener('click', function () {
      function ok() { toast(T.partageCopie); annoncer(T.partageCopie); aLire([T.partageCopie]); noter('lien'); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(ok, function () { window.prompt(T.partageCopier, url); });
      else window.prompt(T.partageCopier, url);
    });
    [sms, wa, mail, copier].forEach(function (b) { liens.appendChild(b); });
    zone.appendChild(h); zone.appendChild(p); zone.appendChild(principal); zone.appendChild(liens);
    return zone;
  }
  function ajouterPartage() {
    if (PROJECTION || !window.PARTAGE) return;
    var main = document.getElementById('contenu');
    if (main) main.appendChild(blocPartage(window.PARTAGE));
  }


  /* ---------- Reprendre là où on s’est arrêté (accueil) ---------- */
  function reprendre() {
    var zone = document.getElementById('reprendre'), infos = window.MODULES_INFOS;
    if (!zone || !infos) return;
    var p = lireProgres(), ids = Object.keys(p).filter(function (id) { return infos[id]; });
    if (!ids.length) return;
    ids.sort(function (a, b) { return (p[b].date || '').localeCompare(p[a].date || ''); });
    var theme = infos[ids[0]][2];
    var ordre = Object.keys(infos);
    var suivant = ordre.filter(function (id) { return infos[id][2] === theme && !(p[id] && p[id].valide); })[0]
      || ordre.filter(function (id) { return !(p[id] && p[id].valide); })[0];
    if (!suivant) return;
    var titre = infos[suivant][0];
    var a = el('a', { class: 'reprendre', href: 'm-' + suivant + '.html' }, [deco('span', { class: 'emoji', text: infos[suivant][1] }),
      el('span', null, ['▶ ' + T.continuerJeu, el('small', { text: titre })])]);
    zone.appendChild(a);
    if (window.LECTURE_PAGE) window.LECTURE_PAGE.splice(2, 0, T.continuerJeu + ' ' + titre);
  }

  /* ---------- La question du jour (page d'accueil) ---------- */
  function questionDuJour() {
    var zone = document.getElementById('question-du-jour');
    if (!zone) return;
    fetch('qdj.json').then(function (r) { return r.json(); }).then(function (Q) { if (Q && Q.length) dessinerQdj(Q, zone); }).catch(function () { /* hors ligne : pas de question */ });
  }
  function dessinerQdj(Q, zone) {
    var d = new Date(), jour = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    var q = Q[(jour * 7) % Q.length];
    var titre = el('h2', { id: 'qdj-h', text: T.qdjTitre });
    var texte = el('p', { class: 'qdj-texte', text: q.texte });
    var choix = el('div', { class: 'choix' });
    var retour = el('div', { class: 'qdj-retour' });
    var boutons = [['vrai', 'Vrai', '✔', 'btn-ok'], ['faux', 'Faux', '✖', 'btn-arnaque']].map(function (c) {
      var b = el('button', { class: 'btn ' + c[3], type: 'button' }, [deco('span', { class: 'gros', text: c[2] }), c[1]]);
      b.addEventListener('click', function () {
        var juste = c[0] === q.reponse;
        boutons.forEach(function (x, k) {
          x.disabled = true;
          if (['vrai', 'faux'][k] === q.reponse) { x.classList.add('bon'); x.appendChild(vh(' (bonne réponse)')); }
          else if (x === b) { x.classList.add('mauvais'); x.appendChild(vh(' (votre réponse)')); }
        });
        son(juste ? 'bon' : 'mauvais');
        stat('reponse', 'Question du jour : ' + q.stat, juste ? 'juste' : 'faux');
        var verdict = juste ? T.bravo : T.rate, ex = expl(q);
        retour.className = 'retour qdj-retour ' + (juste ? 'bon' : 'mauvais');
        retour.appendChild(el('p', { class: 'verdict', text: verdict }));
        retour.appendChild(paraExpl(ex));
        retour.appendChild(el('p', null, [el('a', { class: 'btn', href: 'm-' + q.module + '.html' }, [deco('span', { text: '▶ ' }), T.qdjJouer + ' « ' + q.titre + ' »'])]));
        retour.appendChild(el('p', { class: 'qdj-demain', text: T.qdjDemain }));
        focusSur(retour);
        aLire([verdict, ex, T.qdjDemain]);
      });
      choix.appendChild(b);
      return b;
    });
    zone.appendChild(titre); zone.appendChild(texte); zone.appendChild(choix); zone.appendChild(retour);
    zone.hidden = false;
    if (window.LECTURE_PAGE) window.LECTURE_PAGE = window.LECTURE_PAGE.concat([T.qdjTitre, q.texte, T.reponseNum.replace('{i}', '1'), 'Vrai', T.reponseNum.replace('{i}', '2'), 'Faux']);
  }

  document.addEventListener('DOMContentLoaded', function () {
    majBoutons();
    var b;
    if ((b = document.getElementById('btn-taille'))) b.addEventListener('click', function () { prefs.grand = !prefs.grand; ecrirePref('grand', prefs.grand); majBoutons(); if (prefs.grand) stat('option', '', 'agrandir', 0, 0, 'agrandir'); });
    if ((b = document.getElementById('btn-sons'))) b.addEventListener('click', function () { prefs.sons = !prefs.sons; ecrirePref('sons', prefs.sons); majBoutons(); son('neutre'); if (!prefs.sons) stat('option', '', 'sons-coupes', 0, 0, 'sons'); });
    if ((b = document.getElementById('btn-reglages'))) b.addEventListener('click', function () {
      var panneau = document.getElementById('reglages'), ouvert = this.getAttribute('aria-expanded') === 'true';
      this.setAttribute('aria-expanded', String(!ouvert));
      panneau.hidden = ouvert;
      if (!ouvert) focusSur(panneau.querySelector('button'));
    });
    if ((b = document.getElementById('btn-vitesse'))) b.addEventListener('click', function () {
      var i = VITESSES.map(function (x) { return x[0]; }).indexOf(prefs.vitesse);
      prefs.vitesse = VITESSES[(i + 1) % VITESSES.length][0];
      try { localStorage.setItem('jp-vitesse', String(prefs.vitesse)); } catch (e) { /* rien */ }
      lecteur.playbackRate = prefs.vitesse;
      majBoutons(); stat('option', '', 'vitesse-voix', 0, 0, 'vitesse');
    });
    if ((b = document.getElementById('btn-falc'))) b.addEventListener('click', function () { prefs.falc = !prefs.falc; ecrirePref('falc', prefs.falc); majBoutons(); if (prefs.falc) stat('option', '', 'facile-a-lire', 0, 0, 'falc'); });
    if ((b = document.getElementById('btn-dys'))) b.addEventListener('click', function () { prefs.dys = !prefs.dys; ecrirePref('dys', prefs.dys); majBoutons(); if (prefs.dys) stat('option', '', 'police-dyslexie', 0, 0, 'dys'); });
    if ((b = document.getElementById('btn-installer'))) b.addEventListener('click', installer);
    if ((b = document.getElementById('btn-effacer'))) b.addEventListener('click', function () {
      ecrireProgres({}); toast('Progression effacée sur cet appareil.'); afficherProgres();
    });
    if ((b = document.getElementById('btn-quitter-projection'))) b.addEventListener('click', function () { location.href = location.pathname; });
    if ((b = document.getElementById('btn-plein-ecran'))) b.addEventListener('click', function () {
      if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
    });
    afficherProgres();
    if (PROJECTION) {
      Array.prototype.forEach.call(document.querySelectorAll('a[href$=".html"]'), function (a) {
        if (/^m-/.test(a.getAttribute('href'))) a.setAttribute('href', a.getAttribute('href') + '?projection=1');
      });
    }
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
    reprendre();
    questionDuJour();
    ajouterPartage();
    if (!partiesCourantes.length && window.LECTURE_PAGE) aLire(window.LECTURE_PAGE, false);
    stat('visite');
    if (window.MODULE) { lancerModule(window.MODULE); stat('debut'); }
    else if (window.DIAPO) { lancerDiapo(window.DIAPO); stat('debut'); }
    else if (window.DEROULE) lancerDeroule();
    else if (window.DEMARRER) { window.DEMARRER(); stat('debut'); }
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

  maquettes.whatsapp = function (s, ctx) {
    var n = maquettes.sms(s, ctx);
    n.classList.add('whatsapp');
    n.setAttribute('aria-label', 'Message WhatsApp reçu');
    var nom = n.querySelector('.nom .vh'); if (nom) nom.textContent = 'Message WhatsApp de : ';
    return n;
  };
  maquettes.site = function (s, ctx) {
    return el('div', { class: 'navigateur', role: 'group', 'aria-label': 'Page internet' }, [
      el('div', { class: 'barre-nav' }, [deco('span', { class: 'points', html: '<i></i><i></i><i></i>' }),
        el('p', { class: 'adresse' }, [deco('span', { text: '🔒 ' }), vh('Adresse du site : '), segments(s.adresse, ctx)])]),
      el('div', { class: 'page-site' }, [
        s.drapeau ? deco('div', { class: 'drapeau' }, [el('i'), el('i'), el('i')]) : null,
        el('p', { class: 'titre-site' }, [segments(s.titre, ctx)]),
        el('p', null, [segments(s.texte, ctx)]),
        s.bouton ? el('div', { class: 'faux-bouton' }, [vh('Bouton : '), segments(s.bouton, ctx)]) : null
      ])
    ]);
  };
  // Petit QR code décoratif (motif fixe, il ne mène nulle part).
  function svgQR() {
    var n = 21, r = '', graine = 7;
    function oeil(x, y) { return '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="#111827"/><rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="#fff"/><rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="#111827"/>'; }
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      if ((x < 8 && y < 8) || (x > 12 && y < 8) || (x < 8 && y > 12)) continue;
      graine = (graine * 73 + 41) % 101;
      if (graine % 2) r += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="#111827"/>';
    }
    return '<svg viewBox="-1 -1 23 23" class="qr-dessin"><rect x="-1" y="-1" width="23" height="23" fill="#fff"/>' + oeil(0, 0) + oeil(14, 0) + oeil(0, 14) + r + '</svg>';
  }
  maquettes.qr = function (s, ctx) {
    return el('div', { class: 'affiche-qr', role: 'group', 'aria-label': 'Affiche avec un QR code' }, [
      el('p', { class: 'lieu-qr' }, [deco('span', { text: (s.emoji || '📍') + ' ' }), s.lieu || '']),
      el('div', { class: 'carte-qr' }, [
        deco('div', { class: 'qr-image', html: svgQR() }),
        el('div', null, [el('p', { class: 'titre-qr' }, [segments(s.titre, ctx)]), el('p', null, [segments(s.texte, ctx)])])
      ]),
      el('div', { class: 'ouvre-qr' }, [el('p', { class: 'qui', text: 'En scannant, votre téléphone ouvre :' }),
        el('p', { class: 'adresse' }, [deco('span', { text: '🌐 ' }), vh('Adresse : '), segments(s.adresse, ctx)])])
    ]);
  };
  maquettes.annonce = function (s, ctx) {
    return el('div', { class: 'annonce', role: 'group', 'aria-label': 'Petite annonce' }, [
      deco('div', { class: 'photo-annonce', text: s.photo || '📦' }),
      el('div', { class: 'infos-annonce' }, [
        el('p', { class: 'titre-annonce' }, [segments(s.titre, ctx)]),
        el('p', { class: 'prix-annonce' }, [vh('Prix : '), segments(s.prix, ctx)]),
        el('p', { class: 'lieu-annonce' }, [deco('span', { text: '📍 ' }), s.lieu || '', ' · ', segments(s.de, ctx)])
      ]),
      s.message ? el('div', { class: 'message-annonce' }, [el('p', { class: 'qui', text: 'Message du vendeur :' }), el('p', null, [segments(s.message, ctx)])]) : null
    ]);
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
     MODE GROUPE (projection et diaporama) : consignes pour la salle, réponse montrée
     par l'animateur, compteur de mains levées, écran de fin collectif
     ===================================================================== */
  var GROUPE = PROJECTION;
  var votesSeance = [];
  function ligneGroupe(txt) { return GROUPE ? el('p', { class: 'vote', text: txt }) : null; }
  function tailleGroupe() { try { var n = parseInt(sessionStorage.getItem('jp-groupe-taille'), 10); return n > 0 ? n : 10; } catch (e) { return 10; } }
  // Deux petits compteurs : mains levées pour la bonne réponse, et nombre de participants (gardé pour la séance).
  function compteurVotes(opts) {
    opts = opts || {};
    var mains = 0, taille = tailleGroupe(), touche = false;
    function pas(etiquette, moins, plus, lire, ecrire) {
      var sortie = el('output', { class: 'pas-valeur', 'aria-live': 'polite', text: String(lire()) });
      function maj(dt) { ecrire(dt); sortie.textContent = String(lire()); touche = true; }
      return el('span', { class: 'pas', role: 'group', 'aria-label': etiquette }, [
        el('button', { type: 'button', class: 'btn pas-btn', 'aria-label': moins, text: '−', onclick: function () { maj(-1); } }),
        sortie,
        el('button', { type: 'button', class: 'btn pas-btn', 'aria-label': plus, text: '+', onclick: function () { maj(1); } })]);
    }
    // replié par défaut : une seule ligne à l'écran tant que l'animateur ne s'en sert pas
    var zone = el('details', { class: 'votes', open: !!opts.ouvert }, [
      el('summary', { class: 'votes-titre', text: opts.titre || T.votesTitre }),
      el('div', { class: 'votes-ligne', role: 'group', 'aria-label': T.votesTitre }, [
        pas(T.votesMains, T.mainMoins, T.mainPlus, function () { return mains; }, function (d) { mains = Math.max(0, Math.min(taille, mains + d)); }),
        el('span', { text: T.votesSur }),
        pas(T.votesParticipants, T.participantMoins, T.participantPlus, function () { return taille; }, function (d) {
          taille = Math.max(1, Math.min(60, taille + d)); mains = Math.min(mains, taille);
          try { sessionStorage.setItem('jp-groupe-taille', String(taille)); } catch (e) { /* rien */ }
        }),
        el('span', { text: T.votesParticipantsMot })])
    ]);
    return { el: zone, lire: function () { return touche ? mains / taille : null; }, envoyer: function (question) {
      if (!touche) return;
      votesSeance.push(mains / taille);
      stat('vote', question || '', '', mains, taille);
    } };
  }
  // En groupe : toucher une réponse la sélectionne seulement ; « Montrer la réponse » la valide.
  // On laisse ainsi le temps de discuter, et l'animateur peut changer d'avis avant de montrer.
  function choixEnGroupe(boutons, apres, valider) {
    var choisi = null, montrer = null;
    boutons.forEach(function (b) {
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        if (b.disabled) return;
        choisi = b._id;
        boutons.forEach(function (x) { x.classList.toggle('choisi', x === b); x.setAttribute('aria-pressed', String(x === b)); });
        if (!montrer) {
          montrer = el('button', { type: 'button', class: 'btn btn-principal btn-montrer', text: T.montrerReponse, onclick: function () {
            montrer.remove();
            var sec = apres.closest('section');
            if (sec) Array.prototype.forEach.call(sec.querySelectorAll('.vote'), function (v) { v.remove(); });
            boutons.forEach(function (x) { x.classList.remove('choisi'); x.removeAttribute('aria-pressed'); });
            valider(choisi);
          } });
          apres.parentNode.insertBefore(montrer, apres.nextSibling);
        }
        annoncer(f(T.choixGroupe, { x: b.textContent }));
      });
    });
  }

  /* =====================================================================
     QUESTIONS DE DÉPART ET D'ARRIVÉE (diaporamas) : mêmes 3 questions au début et à la fin,
     mains levées comptées par l'animateur, puis comparaison avant / après (gardée sur cet appareil)
     ===================================================================== */
  function sondage(o) {
    var racine = document.getElementById(o.racine);
    var phase = /[?&]phase=apres/.test(location.search) ? 'apres' : 'avant';
    var cleSondage = 'jp-sondage-' + o.deck;
    var avant = null;
    if (phase === 'apres') {
      try { var x = JSON.parse(localStorage.getItem(cleSondage) || 'null'); if (x && Date.now() - x.t < 12 * 3600000) avant = x.v; } catch (e) { /* rien */ }
    }
    var etoiles = document.getElementById('etoiles'); if (etoiles) etoiles.hidden = true;
    var res = [], k = 0, n = o.questions.length, LET = 'ABCD';
    function pct(v) { return v === null || v === undefined ? null : Math.round(100 * v); }
    function moyenne(t) { var v = t.filter(function (x) { return x !== null && x !== undefined; }); return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null; }
    function afficher() {
      racine.innerHTML = '';
      var q = o.questions[k];
      var txtProg = f(T.question, { i: k + 1, n: n });
      progression(txtProg, k, n);
      var liste = el('ol', { class: 'sondage-choix' }, q.choix.map(function (c, j) {
        return el('li', null, [el('span', { class: 'sondage-lettre', 'aria-hidden': 'true', text: LET[j] }), el('span', { text: c })]);
      }));
      var compteur = compteurVotes({ ouvert: true, titre: T.sondageCompter });
      var retour = el('div', { class: 'sondage-retour', 'aria-live': 'polite' });
      var actions = el('div', { class: 'actions' });
      var dernier = k + 1 >= n;
      function suite() {
        res[k] = compteur.lire();
        compteur.envoyer((phase === 'avant' ? 'Avant : ' : 'Après : ') + q.stat);
        k++;
        if (dernier) terminer(); else afficher();
      }
      var bSuite = el('button', { class: 'btn btn-principal', type: 'button', text: dernier ? T.resultat : T.suivante, onclick: suite });
      if (phase === 'apres') {
        var bMontrer = el('button', { class: 'btn btn-principal btn-montrer', type: 'button', text: T.montrerReponse, onclick: function () {
          bMontrer.remove();
          var li = liste.children[q.bonne]; li.classList.add('bon'); li.appendChild(vh(' (bonne réponse)'));
          var lire = [T.laBonneReponse, LET[q.bonne], q.choix[q.bonne]];
          retour.appendChild(el('p', { class: 'verdict', text: T.laBonneReponse + ' ' + LET[q.bonne] + ' : ' + q.choix[q.bonne] }));
          var pa = avant ? pct(avant[k]) : null, pm = pct(compteur.lire());
          if (pa !== null && pm !== null) {
            retour.appendChild(el('p', { class: 'sondage-comparaison', text: T.sondageAvantPre + ' ' + pa + ' % · ' + T.sondageMaintenant + ' ' + pm + ' %' }));
            lire = lire.concat([T.sondageAvantPre, String(pa), T.pourCent, T.sondageMaintenant, String(pm), T.pourCent]);
          }
          actions.appendChild(bSuite);
          focusSur(retour);
          aLire(lire);
        } });
        actions.appendChild(bMontrer);
      } else {
        retour.appendChild(el('p', { class: 'petit', text: T.sondagePasDeReponse }));
        actions.appendChild(bSuite);
      }
      var bloc = el('section', { class: 'question sondage', 'aria-label': txtProg }, [
        el('h2', { class: 'consigne' }, [vh(txtProg + ' '), el('span', { class: 'sondage-phase', text: phase === 'avant' ? T.sondagePhaseAvant : T.sondagePhaseApres })]),
        el('p', { class: 'sondage-question', text: q.texte }), liste,
        ligneGroupe(T.sondageConsigne) || el('p', { class: 'vote', text: T.sondageConsigne }),
        compteur.el, retour, actions]);
      racine.appendChild(bloc);
      focusSur(bloc.querySelector('h2'));
      aLire([txtProg, q.texte].concat(q.choix.map(function (c, j) { return LET[j] + ' : ' + c; })));
    }
    function terminer() {
      racine.innerHTML = '';
      progression('', n, n);
      var corps = [];
      var lire = [];
      if (phase === 'avant') {
        try { localStorage.setItem(cleSondage, JSON.stringify({ t: Date.now(), v: res })); } catch (e) { /* rien */ }
        corps.push(el('h2', { text: T.sondageMerci }), el('p', { class: 'grand-texte', text: T.sondageFinAvant }));
        lire = [T.sondageMerci, T.sondageFinAvant];
      } else {
        var ma = avant ? pct(moyenne(avant)) : null, mm = pct(moyenne(res));
        corps.push(el('h2', { text: T.finGroupeTitre }));
        lire.push(T.finGroupeTitre);
        if (ma !== null && mm !== null) {
          var tab = el('table', { class: 'sondage-tableau' }, [
            el('caption', { text: T.sondageTableau }),
            el('thead', null, [el('tr', null, [el('th', { scope: 'col', text: T.sondageQuestion }), el('th', { scope: 'col', text: T.sondagePhaseAvant }), el('th', { scope: 'col', text: T.sondagePhaseApres })])]),
            el('tbody', null, o.questions.map(function (q, j) {
              var a = avant ? pct(avant[j]) : null, b = pct(res[j]);
              return el('tr', null, [el('th', { scope: 'row', text: (j + 1) + '. ' + q.stat }), el('td', { text: a === null ? '–' : a + ' %' }), el('td', { text: b === null ? '–' : b + ' %' })]);
            }))]);
          corps.push(el('p', { class: 'sondage-bilan', text: T.sondageBilanPre + ' ' + ma + ' % ' + T.sondageBilanMilieu + ' ' + mm + ' % ' + T.sondageBilanPost }), tab);
          lire = lire.concat([T.sondageBilanPre, String(ma), T.pourCent, T.sondageBilanMilieu, String(mm), T.pourCent, T.sondageBilanPost]);
          corps.push(el('p', { text: mm > ma ? T.sondageProgres : T.sondageBravo }));
          lire.push(mm > ma ? T.sondageProgres : T.sondageBravo);
        } else {
          corps.push(el('p', { class: 'grand-texte', text: T.sondageSansComparaison }));
          lire.push(T.sondageSansComparaison);
        }
      }
      var bouton = INTEGRE
        ? el('button', { class: 'btn btn-principal btn-grand', type: 'button', text: T.continuerDiapo, onclick: function () { arreter(); versDiaporama('diapo-suivante'); } })
        : el('a', { class: 'btn btn-principal btn-grand', href: window.THEME_PAGE || 'diaporamas.html', text: T.continuerDiapo });
      var bloc = el('section', { class: 'question resultat sondage-fin' }, corps.concat([el('div', { class: 'actions' }, [bouton])]));
      racine.appendChild(bloc);
      focusSur(bloc.querySelector('h2'));
      aLire(lire);
      stat('fin', '', '', n, n);
      if (INTEGRE) versDiaporama('exercice-fini');
    }
    afficher();
  }

  /* =====================================================================
     QUIZ : une question à la fois, explication, chasse aux indices, action
     ===================================================================== */
  function quiz(o) {
    var racine = document.getElementById(o.racine);
    var items = questionsChoisies(o.questions, o.tirage), i = 0, dejaJoue = !!o.focusDebut;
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
      if (GROUPE) bloc.appendChild(ligneGroupe(T.groupeQuiz));

      var choix = q.choix || o.choix;
      var zoneChoix = el('div', { class: 'choix' });
      var boutons = choix.map(function (c) {
        var b = el('button', { class: 'btn ' + (c.classe || ''), type: 'button' }, [c.icone ? deco('span', { class: 'gros', text: c.icone }) : null, c.label]);
        b._id = c.id;
        if (!GROUPE) b.addEventListener('click', function () { repondre(q, c.id, boutons, bloc, ctx, sup); });
        zoneChoix.appendChild(b);
        return b;
      });
      bloc.appendChild(zoneChoix);
      if (GROUPE) choixEnGroupe(boutons, zoneChoix, function (id) { repondre(q, id, boutons, bloc, ctx, sup); });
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
        else if (b._id === choisiId) { b.classList.add('mauvais'); b.appendChild(vh(GROUPE ? ' (réponse du groupe)' : ' (votre réponse)')); }
      });
    }

    function repondre(q, id, boutons, bloc, ctx, sup) {
      var juste = id === q.reponse;
      stat('reponse', q.stat, juste ? 'juste' : 'faux');
      marquer(boutons, q.reponse, id);
      if (juste) { gagner(); son('bon'); } else son('mauvais');
      var verdict = juste ? T.bravo : T.rate;
      var ex = expl(q);
      var retour = el('div', { class: 'retour ' + (juste ? 'bon' : 'mauvais') }, [
        el('p', { class: 'verdict', text: verdict }),
        paraExpl(ex)
      ]);
      var lire = [verdict, ex];
      if (q.rassurant) {
        retour.appendChild(el('p', { class: 'verdict', text: T.rassurant }));
        retour.appendChild(el('ul', { class: 'liste-ok' }, q.rassurant.map(function (r) { return el('li', { text: r }); })));
        lire.push(T.rassurant); lire = lire.concat(q.rassurant);
      }
      bloc.appendChild(retour);
      if (GROUPE) { voteCourant = compteurVotes(); voteQuestion = q.stat; bloc.appendChild(voteCourant.el); }
      var actions = el('div', { class: 'actions' });
      bloc.appendChild(actions);

      if (q.indices && ctx.indices.length) {
        lire.push((ctx.indices.length === 1 ? T.missionConsigne1 : f(T.missionConsigne, { n: ctx.indices.length })));
        chasse(q, bloc, ctx, sup, actions);
      } else {
        actions.appendChild(boutonSuite(q, bloc));
      }
      focusSur(retour);
      aLire(lire);
    }

    var voteCourant = null, voteQuestion = '';
    function envoyerVote() { if (voteCourant) { voteCourant.envoyer(voteQuestion); voteCourant = null; } }
    function boutonSuite(q, bloc) {
      var dernier = i + 1 >= items.length;
      var lbl = q.action ? T.continuer : (dernier ? T.resultat : T.suivante);
      return el('button', { class: 'btn btn-principal', type: 'button', text: lbl, onclick: function () {
        envoyerVote();
        if (q.action) { this.remove(); action(q, bloc); } else allerSuivant();
      } });
    }

    function chasse(q, bloc, ctx, sup, actions) {
      var total = ctx.indices.length, trouves = 0, parLeJoueur = 0;
      var compteur = el('p', { class: 'compteur', 'aria-live': 'polite', text: f(T.missionCompteur, { x: 0, n: total }) });
      var liste = el('ol', { class: 'liste-indices' });
      var mission = el('div', { class: 'mission' }, [
        el('h3', { class: 'titre-mission', text: T.missionTitre }),
        el('p', { text: (total === 1 ? T.missionConsigne1 : f(T.missionConsigne, { n: total })) }),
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
      var choixA = melanger(a.choix);
      var boutons = choixA.map(function (c) {
        var b = el('button', { class: 'btn proposition', type: 'button' }, [c.icone ? deco('span', { class: 'icone-prop', text: c.icone }) : null, c.label]);
        b._id = c.id;
        if (!GROUPE) b.addEventListener('click', function () { valider(c.id); });
        choixZone.appendChild(b);
        return b;
      });
      function valider(id) {
          var c = choixA.filter(function (x) { return x.id === id; })[0];
          var juste = c.id === a.reponse;
          stat('reponse', q.stat ? q.stat + ' : que faire' : '', juste ? 'juste' : 'faux');
          marquer(boutons, a.reponse, c.id);
          if (juste) { gagner(); son('bon'); } else son('mauvais');
          var verdict = juste ? T.bravo : T.rate;
          var exA = expl(a);
          var retour = el('div', { class: 'retour ' + (juste ? 'bon' : 'mauvais') }, [el('p', { class: 'verdict', text: verdict }), paraExpl(exA)]);
          zone.appendChild(retour);
          if (GROUPE) { voteCourant = compteurVotes(); voteQuestion = q.stat ? q.stat + ' : que faire' : ''; zone.appendChild(voteCourant.el); }
          var dernier = i + 1 >= items.length;
          zone.appendChild(el('div', { class: 'actions' }, [el('button', { class: 'btn btn-principal', type: 'button', text: dernier ? T.resultat : T.suivante, onclick: function () { envoyerVote(); allerSuivant(); } })]));
          focusSur(retour);
          aLire([verdict, exA]);
      }
      if (GROUPE) zone.appendChild(ligneGroupe(T.groupeQuiz));
      zone.appendChild(choixZone);
      if (GROUPE) choixEnGroupe(boutons, choixZone, valider);
      bloc.appendChild(zone);
      focusSur(titre);
      var lire = [a.question];
      choixA.forEach(function (c, k) { lire.push(f(T.reponseNum, { i: k + 1 })); lire.push(c.label); });
      aLire(lire);
    }

    function allerSuivant() {
      i++;
      if (i < items.length) afficher(); else fin(o);
    }
    afficher();
  }

  /* ---------- Écran de fin commun ---------- */
  function fin(o) {
    var racine = document.getElementById(o.racine || 'jeu');
    racine.innerHTML = '';
    progression(T.termine, 1, 1);
    var pct = score.max ? score.n / score.max : 0;
    var niv = (o.niveaux || window.NIVEAUX || []).filter(function (x) { return pct >= x.min; })[0] || { badge: '🎉', titre: '', message: '' };
    var M = window.MODULE || {};
    var valide = enregistrerModule(M.id, score.n, score.max);
    var txtScore = T.scorePre + ' ' + score.n + ' ' + T.sur + ' ' + score.max + '.';
    var moy = null;
    if (GROUPE) {
      niv = { badge: '👏', titre: T.finGroupeTitre, message: pct >= 0.8 ? T.finGroupeTop : (pct >= 0.5 ? T.finGroupeBien : T.finGroupeDur) };
      txtScore = T.groupeAGagne + ' ' + score.n + ' ' + T.etoilesSur + ' ' + score.max + '.';
      if (votesSeance.length) {
        moy = Math.round(100 * votesSeance.reduce(function (a, b) { return a + b; }, 0) / votesSeance.length);
        niv.votes = T.finGroupeVotesPre + ' ' + moy + ' ' + T.finGroupeVotesPost;
      }
    }
    var titre = el('h2', { text: niv.titre || T.termine });
    var etat = PROJECTION ? null : el('p', { class: 'etat-module ' + (valide ? 'valide' : ''), text: valide ? T.moduleValide : T.moduleAretenter });
    var bloc = el('section', { class: 'question resultat' }, [
      deco('span', { class: 'badge-niveau', text: niv.badge }),
      titre,
      el('p', { class: 'score' }, [deco('span', { text: '⭐ ' }), txtScore]),
      niv.votes ? el('p', { class: 'votes-moyenne', text: niv.votes }) : null,
      el('p', { text: niv.message }),
      etat,
      (valide && !INTEGRE && window.DIPLOME) ? el('p', { class: 'lien-diplome' }, [deco('span', { text: '🎓 ' }), el('a', { href: 'diplomes.html#' + window.DIPLOME, text: T.monDiplome })]) : null,
      o.reflexes ? el('div', { class: 'reflexes' }, [el('h3', { text: T.reflexesTitre }), el('ul', null, o.reflexes.map(function (r) { return el('li', { text: r }); }))]) : null,
      INTEGRE ? el('div', { class: 'choix' }, [
        el('button', { class: 'btn btn-principal', type: 'button', text: T.continuerDiapo, onclick: function () { arreter(); versDiaporama('diapo-suivante'); } }),
        el('button', { class: 'btn', type: 'button', text: T.rejouerNouveau, onclick: function () { arreter(); window.location.reload(); } })
      ]) : el('div', { class: 'choix' }, [
        window.SUIVANT ? el('a', { class: 'btn btn-principal', href: window.SUIVANT.href + (PROJECTION ? '?projection=1' : ''), text: T.moduleSuivant + ' ' + window.SUIVANT.titre }) : null,
        el('button', { class: 'btn' + (window.SUIVANT ? '' : ' btn-principal'), type: 'button', text: T.rejouerNouveau, onclick: function () { arreter(); window.location.reload(); } }),
        el('a', { class: 'btn', href: (PROJECTION ? 'atelier.html' : (window.THEME_PAGE || 'index.html')), text: PROJECTION ? '← Choisir un autre module' : T.retourTheme })
      ])
    ]);
    stat('fin', '', '', score.n, score.max);
    if (INTEGRE) versDiaporama('exercice-fini');
    var lireAtelier = [];
    var dejaRepondu = false;
    try { dejaRepondu = sessionStorage.getItem('jp-atelier') === '1'; } catch (e) { /* rien */ }
    if (statsActives() && !PROJECTION && !dejaRepondu) {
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
    var lire = GROUPE ? [niv.titre, T.groupeAGagne, String(score.n), T.etoilesSur, String(score.max)]
      .concat(moy !== null ? [T.finGroupeVotesPre, String(moy), T.finGroupeVotesPost] : []).concat([niv.message])
      : [niv.titre, T.scorePre, String(score.n), T.sur, String(score.max), niv.message];
    if (etat) lire.push(valide ? T.moduleValide : T.moduleAretenter);
    if (o.reflexes) { lire.push(T.reflexesTitre); lire = lire.concat(o.reflexes); }
    aLire(lire.concat(lireAtelier));
  }

  /* =====================================================================
     SIMULATION : s'entraîner aux bons gestes sur un faux téléphone
     ===================================================================== */
  function simulation(o) {
    var racine = document.getElementById(o.racine || 'jeu');
    var s = o.simu, etapes = s.etapes, n = etapes.length, k = 0, dejaJoue = false;
    score.max += n;
    majEtoiles();
    afficher();

    function afficher() {
      racine.innerHTML = '';
      var e = etapes[k], ec = e.ecran, rate = false;
      var txtProg = f(T.etape, { i: k + 1, n: n });
      progression(txtProg, k, n);
      var titre = el('h2', { class: 'consigne' }, [vh(txtProg + ' '), e.consigne]);
      var corps = el('div', { class: 'simu-corps simu-' + ec.type });
      var lire = [txtProg, e.consigne];
      if (ec.requete) { corps.appendChild(el('p', { class: 'simu-requete' }, [deco('span', { text: '🔍 ' }), vh('Recherche : '), ec.requete])); lire.push('Recherche : ' + ec.requete); }
      if (ec.texte) { corps.appendChild(el('p', { class: 'simu-texte', text: ec.texte })); lire.push(ec.texte); }
      (ec.bulles || []).forEach(function (b) {
        corps.appendChild(el('p', { class: b.de === 'moi' ? 'bulle-moi' : 'sms-bulle' }, [vh(b.de === 'moi' ? 'Vous : ' : 'Message reçu : '), b.texte]));
        lire.push(b.texte);
      });
      var zone = el('div', { class: 'simu-options', role: 'group', 'aria-label': e.consigne });
      var boutons = e.options.map(function (op, idx) {
        var style = op.style || (ec.type === 'menu' ? 'menu' : (ec.type === 'recherche' ? 'resultat' : 'ligne'));
        var contenu = style === 'resultat'
          ? [op.tag ? el('span', { class: 'simu-tag', text: op.tag }) : null, el('span', { class: 'simu-url', text: op.sous }), el('span', { class: 'simu-titre', text: op.label })]
          : [el('span', { class: 'simu-label', text: op.label }), op.sous ? el('span', { class: 'simu-sous', text: op.sous }) : null];
        var b = el('button', { type: 'button', class: 'simu-opt simu-' + style }, contenu);
        b.addEventListener('click', function () { choisir(op, b); });
        zone.appendChild(b);
        lire.push(f(T.reponseNum, { i: idx + 1 }));
        lire.push(op.label + (op.sous ? ', ' + op.sous : '') + (op.tag ? ', ' + op.tag : ''));
        return b;
      });
      corps.appendChild(zone);
      var tel = el('div', { class: 'telephone simu', role: 'group', 'aria-label': 'Téléphone d’entraînement : ' + ec.app }, [
        barreEtat(),
        el('div', { class: 'simu-tete' }, [deco('span', { class: 'retour-fleche', text: '‹' }), el('span', { class: 'nom', text: ec.app })]),
        corps
      ]);
      var retour = el('div', { class: 'retour cache', role: 'status' });
      var bloc = el('section', { class: 'question', 'aria-label': txtProg }, [titre, el('div', { class: 'maquette' }, [tel]), ligneGroupe(T.groupeSimu), retour]);
      racine.appendChild(bloc);
      if (dejaJoue) focusSur(titre);
      dejaJoue = true;
      if (k === 0 && o.lectureAvant) lire = o.lectureAvant.concat(lire);
      aLire(lire, k > 0);

      function choisir(op, b) {
        if (op.id === e.bonne) {
          if (!rate) gagner();
          stat('reponse', (o.titreStat || 'Geste') + ' : étape ' + (k + 1), rate ? 'faux' : 'juste');
          son('bon');
          boutons.forEach(function (x) { x.disabled = true; });
          b.classList.add('bon');
          k++;
          if (GROUPE) {
            // en groupe : on laisse le temps de commenter avant de passer à l'étape suivante
            retour.className = 'retour bon';
            retour.innerHTML = '';
            retour.appendChild(el('p', { class: 'verdict', text: T.simuBravo }));
            var suiteSimu = el('button', { class: 'btn btn-principal', type: 'button', text: k < n ? T.etapeSuivante : T.resultat, onclick: function () { if (k < n) afficher(); else terminer(); } });
            retour.appendChild(el('div', { class: 'actions' }, [suiteSimu]));
            focusSur(retour);
            aLire([T.simuBravo]);
          } else if (k < n) { annoncer(T.simuBravo); setTimeout(afficher, attendre(700)); }
          else terminer();
        } else {
          rate = true;
          son('mauvais');
          b.classList.remove('secoue'); void b.offsetWidth; b.classList.add('secoue');
          retour.className = 'retour mauvais';
          retour.innerHTML = '';
          retour.appendChild(el('p', { class: 'verdict', text: T.simuPasCa }));
          retour.appendChild(paraExpl(e.aide));
          aLire([T.simuPasCa, e.aide]);
          annoncer(T.simuPasCa + ' ' + e.aide);
        }
      }
    }
    function terminer() {
      progression(f(T.etape, { i: n, n: n }), n, n);
      racine.innerHTML = '';
      son('fin');
      var retour = el('div', { class: 'retour bon' }, [el('p', { class: 'verdict', text: s.fin.titre }), paraExpl(s.fin.texte)]);
      racine.appendChild(el('section', { class: 'question' }, [retour,
        el('div', { class: 'actions' }, [el('button', { class: 'btn btn-principal', type: 'button', text: T.resultat, onclick: function () { fin(o); } })])]));
      focusSur(retour);
      aLire([s.fin.titre, s.fin.texte]);
    }
  }

  /* ---------- Lancer le module de la page ---------- */

  /* =====================================================================
     DIAPORAMA : les diapos de l'atelier, avec les exercices glissés entre elles.
     Trois façons de l'afficher :
     - normale : la diapo, les boutons, le texte et les notes ;
     - plein écran (ou fenêtre projetée ?public=1) : seulement la diapo, comme Google Slides ;
     - mode présentateur : minuteur, diapo en cours, précédente et suivante, notes de l'animateur.
       Il ouvre une 2e fenêtre (à mettre sur le vidéoprojecteur) qui suit la même diapo.
     ===================================================================== */
  var LARG_EXO = 1024, HAUT_EXO = 576;   // taille d'un exercice « à l'échelle d'une diapo » (16:9)

  // Exercice à l'échelle : la page de l'exercice est dessinée sur 1024 px de large, puis agrandie
  // ou réduite pour tenir en entier dans la diapo, comme une vraie diapo (pas de défilement à l'écran projeté).
  // Sur un petit écran (téléphone), il reste à taille normale, avec défilement.
  function cadreExercice(d, auto) {
    var boite = el('div', { class: 'cadre-echelle' });
    var f = el('iframe', { class: 'diapo-cadre', src: 'm-' + d.module + '.html?diapo=1' + (d.questions ? '&q=' + d.questions.join(',') : '') + (d.params || ''), title: T.exercice + ' : ' + d.titre });
    boite.appendChild(f);
    var hMax = HAUT_EXO;
    function ajuster() {
      var w = boite.clientWidth, h = boite.clientHeight;
      if (w < 640) { boite.classList.add('naturel'); f.style.transform = ''; f.style.height = ''; f.style.width = ''; return; }
      boite.classList.remove('naturel');
      var doc = null;
      try { doc = f.contentDocument; } catch (e) { /* rien */ }
      if (doc && doc.body) {
        var hc = Math.max(doc.documentElement.scrollHeight, doc.body.scrollHeight);
        // on garde la plus grande hauteur vue, pour que l'échelle ne saute pas d'une question à l'autre
        if (hc > hMax) hMax = hc;
      }
      // on ne descend pas sous 75 % de l'échelle de base : au-delà, l'exercice défile dans son cadre
      var eBase = Math.min(w / LARG_EXO, h / HAUT_EXO);
      var hl = Math.max(HAUT_EXO, Math.min(hMax, Math.round(h / (eBase * 0.75))), Math.round(LARG_EXO * h / w));
      var e = Math.min(w / LARG_EXO, h / hl);
      f.style.width = LARG_EXO + 'px'; f.style.height = hl + 'px';
      f.style.transform = 'translate(' + Math.round((w - LARG_EXO * e) / 2) + 'px,' + Math.round((h - hl * e) / 2) + 'px) scale(' + e + ')';
    }
    if ('ResizeObserver' in window) new ResizeObserver(ajuster).observe(boite);
    window.addEventListener('resize', ajuster);
    f.addEventListener('load', function () {
      ajuster();
      try {
        var corps = f.contentDocument.body;
        if ('ResizeObserver' in window) new ResizeObserver(ajuster).observe(corps);
        new MutationObserver(function () { setTimeout(ajuster, 50); }).observe(corps, { childList: true, subtree: true });
      } catch (e) { /* rien */ }
      if (auto) try { f.contentWindow.focus(); } catch (e) { /* rien */ }
    });
    setTimeout(ajuster, 0);
    return boite;
  }

  function lancerDiapo(D) {
    var L = D.diapos, N = L.length, i = 0, finEnvoyee = false;
    var PUBLIC = /[?&]public=1/.test(location.search);
    var presentateur = false;
    var scene = document.getElementById('diapo-scene');
    var compteur = document.getElementById('diapo-compteur');
    var bPrec = document.getElementById('diapo-prec'), bSuiv = document.getElementById('diapo-suiv');
    var pTexte = document.getElementById('diapo-texte'), pNotes = document.getElementById('diapo-notes');
    var bTexte = document.getElementById('diapo-texte-btn'), bNotes = document.getElementById('diapo-notes-btn');
    var bSom = document.getElementById('diapo-sommaire-btn'), som = document.getElementById('diapo-sommaire');
    var vis = document.getElementById('visionneuse');
    var cle_pos = 'jp-diapo-' + D.id;
    var canal = null;
    try { canal = new BroadcastChannel('jp-diapo-' + D.id); } catch (e) { /* navigateur trop ancien */ }
    function envoyer(m) { if (canal) try { canal.postMessage(m); } catch (e) { /* rien */ } }

    function nomDiapo(k) { return T.diapoNum.replace('{n}', k + 1).replace('{total}', N); }
    function carte(classe, enfants) { return el('div', { class: 'diapo-carte ' + classe }, enfants); }

    // Ce que montre une diapo. apercu = petite vignette (mode présentateur) : rien d'interactif.
    function contenu(d, apercu) {
      if (d.type === 'image') return el('img', { src: d.src, alt: '', width: '1600', height: '900', class: 'diapo-img', draggable: 'false' });
      if (d.type === 'film') return apercu ? el('img', { src: d.poster, alt: '', width: '1024', height: '576', class: 'diapo-img', draggable: 'false' }) : zoneFilm(d);
      if (d.type === 'video') {
        var zone = carte('carte-video', [deco('p', { class: 'diapo-emoji', text: '🎬' }), el('h2', { text: d.titre }), apercu ? null : el('p', { text: d.texte })]);
        if (!apercu && d.youtube) {
          zone.appendChild(el('button', { class: 'btn btn-principal btn-grand', type: 'button', text: T.lancerVideo, onclick: function () { lancerVideo(d); envoyer({ jp: 'video' }); } }));
          zone.appendChild(el('p', { class: 'petit', text: T.videoYoutube }));
        }
        if (!apercu && d.lien) zone.appendChild(el('p', null, [el('a', { href: d.lien, target: '_blank', rel: 'noopener', text: d.lienTexte })]));
        return zone;
      }
      var enfants = [el('p', { class: 'diapo-jouer', text: T.aVousDeJouer }), deco('p', { class: 'diapo-emoji', text: d.emoji }), el('h2', { text: d.titre })];
      if (!apercu) {
        enfants.push(el('p', { text: d.intro }), el('p', { class: 'petit', text: '⏱ ' + d.duree }),
          el('button', { class: 'btn btn-principal btn-grand', type: 'button', text: T.commencerExercice, onclick: function () { lancerExercice(d); envoyer({ jp: 'exercice' }); } }));
      }
      return carte('carte-exercice', enfants);
    }
    // Vidéo du site (fichier .mp4 sans son) : chargée en entier puis lue sur place, pour marcher aussi hors ligne.
    // Elle s'arrête toute seule sur la question (d.pause, en secondes) : le groupe cherche, puis « Voir les réponses ».
    function zoneFilm(d) {
      var v = el('video', { class: 'diapo-film', poster: d.poster, preload: 'none', controls: true, 'aria-label': d.titre });
      v.muted = true; v.playsInline = true; v.setAttribute('playsinline', '');
      var b = el('button', { class: 'btn btn-principal btn-grand film-bouton', type: 'button', text: T.lancerVideo });
      var zone = el('div', { class: 'diapo-film-zone' }, [v, b]), pret = null, arrete = false;
      function charger() {
        if (!pret) pret = fetch(d.src).then(function (r) { if (!r.ok) throw r; return r.blob(); }).then(function (bl) { v.src = URL.createObjectURL(bl); });
        return pret;
      }
      function lire() {
        b.hidden = true;
        if (v.ended) { v.currentTime = 0; arrete = false; }
        charger().then(function () { return v.play(); }).catch(function () { pret = null; b.textContent = T.videoErreur; b.hidden = false; });
      }
      v.addEventListener('timeupdate', function () {
        if (d.pause && !arrete && v.currentTime >= d.pause) { arrete = true; v.pause(); b.textContent = T.voirReponses; b.hidden = false; }
      });
      v.addEventListener('play', function () { b.hidden = true; });
      v.addEventListener('ended', function () { b.textContent = T.revoirVideo; b.hidden = false; });
      b.addEventListener('click', function () { lire(); envoyer({ jp: 'film', lancer: true }); });
      // Touche « suivante » : lance ou relance la vidéo si elle est arrêtée ; sinon (en cours ou finie), on passe à la suite.
      scene.filmSuivant = function () { if (v.paused && !v.ended) { lire(); return true; } return false; };
      scene.filmLancer = function () { if (v.paused) lire(); };
      return zone;
    }
    function lancerVideo(d) {
      var f = el('iframe', { class: 'diapo-video', src: 'https://www.youtube-nocookie.com/embed/' + d.youtube + '?autoplay=1&rel=0&cc_load_policy=1&cc_lang_pref=fr&hl=fr',
        title: d.titre, allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true });
      // le focus reste sur la page : sinon la télécommande et le clavier parlent à YouTube et plus au diaporama
      scene.innerHTML = ''; scene.appendChild(f); scene.setAttribute('tabindex', '-1'); scene.focus({ preventScroll: true });
    }
    function lancerExercice(d) {
      scene.innerHTML = ''; scene.classList.add('ouvert');
      scene.appendChild(cadreExercice(d, true));
    }

    function rendre(d, k) {
      scene.innerHTML = ''; scene.filmSuivant = scene.filmLancer = null;
      scene.className = 'diapo-scene type-' + d.type;
      scene.setAttribute('aria-label', nomDiapo(k) + ' : ' + d.titre);
      scene.appendChild(contenu(d, false));
      if (d.type === 'image') scene.appendChild(el('div', { class: 'vh' }, d.parties.map(function (p) { return el('p', { text: p }); })));
      pTexte.innerHTML = '';
      pTexte.appendChild(el('h2', { text: T.texteDiapo }));
      pTexte.appendChild(el('ul', null, d.parties.map(function (p) { return el('li', { text: p }); })));
      pNotes.innerHTML = '';
      pNotes.appendChild(el('h2', { text: T.notesAnimateur }));
      pNotes.appendChild(el('p', { class: 'texte-notes', text: d.notes || T.pasDeNotes }));
    }

    var exFini = false, distant = { lance: false, fini: false };
    function aller(k, opts) {
      opts = opts || {};
      k = Math.max(0, Math.min(N - 1, k));
      arreter();
      if (k !== i) { exFini = false; distant = { lance: false, fini: false }; }
      basculerNoir(false, true);
      i = k;
      var d = L[i];
      rendre(d, i);
      compteur.textContent = nomDiapo(i);
      bPrec.disabled = i === 0; bSuiv.disabled = i === N - 1; bSuiv.classList.remove('attire');
      try { history.replaceState(null, '', location.pathname + location.search + '#' + (i + 1)); sessionStorage.setItem(cle_pos, String(i)); } catch (e) { /* rien */ }
      Array.prototype.forEach.call(som.querySelectorAll('button'), function (b, j) { if (j === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      annoncer(nomDiapo(i) + ' : ' + d.titre);
      if (!presentateur) aLire(d.parties);
      if (L[i + 1] && L[i + 1].type === 'image') { var pre = new Image(); pre.src = L[i + 1].src; }
      if (i === N - 1 && !finEnvoyee && !PUBLIC) { finEnvoyee = true; stat('fin', '', '', N, N); }
      if (opts.focus) focusSur(scene);
      if (presentateur) majPresentateur();
      if (!opts.distant) envoyer({ jp: 'aller', i: i });
    }

    // ---------------- Sommaire, texte, notes
    var ol = el('ol');
    L.forEach(function (d, k) {
      ol.appendChild(el('li', null, [el('button', { type: 'button', class: 'lien-sommaire', text: (d.type === 'exercice' ? '🎮 ' : d.type === 'video' || d.type === 'film' ? '🎬 ' : '') + d.titre, onclick: function () {
        basculerSommaire(false); aller(k, { focus: true });
      } })]));
    });
    som.appendChild(ol);
    function basculerSommaire(ouvrir) {
      som.hidden = !ouvrir; bSom.setAttribute('aria-expanded', String(ouvrir));
      if (ouvrir) { var cur = som.querySelector('[aria-current]') || som.querySelector('button'); if (cur) cur.focus(); }
    }
    function basculer(btn, panneau) { var ouvert = panneau.hidden; panneau.hidden = !ouvert; btn.setAttribute('aria-pressed', String(ouvert)); }
    bPrec.addEventListener('click', function () { aller(i - 1); });
    bSuiv.addEventListener('click', function () { aller(i + 1); });
    bTexte.addEventListener('click', function () { basculer(bTexte, pTexte); });
    bNotes.addEventListener('click', function () { basculer(bNotes, pNotes); });
    bSom.addEventListener('click', function () { basculerSommaire(som.hidden); });

    // ---------------- Plein écran : seulement la diapo (les boutons apparaissent quand on bouge la souris)
    function pleinEcran() {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (vis.requestFullscreen) vis.requestFullscreen().catch(function () { /* rien */ });
    }
    document.getElementById('diapo-plein').addEventListener('click', pleinEcran);
    var sortie = el('button', { type: 'button', class: 'btn diapo-sortie', text: T.quitterPleinEcran, onclick: function () { if (document.fullscreenElement) document.exitFullscreen(); } });
    document.querySelector('.diapo-commandes').appendChild(sortie);
    document.addEventListener('fullscreenchange', function () {
      var plein = document.fullscreenElement === vis;
      vis.classList.toggle('plein', plein || PUBLIC);
      var invite = document.getElementById('invite-plein');
      if (invite) invite.hidden = plein;
    });
    var minuteSouris = null;
    vis.addEventListener('mousemove', function (e) {
      if (!vis.classList.contains('plein')) return;
      // pendant un exercice, les boutons n'apparaissent qu'en bas de l'écran, pour ne pas cacher l'exercice
      if (scene.classList.contains('ouvert') && e.clientY < window.innerHeight - 120) { vis.classList.remove('souris'); return; }
      vis.classList.add('souris');
      clearTimeout(minuteSouris);
      minuteSouris = setTimeout(function () { vis.classList.remove('souris'); }, 2500);
    });

    // ---------------- Clavier (et télécommandes de présentation, qui envoient Page suivante / précédente)
    document.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target, tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!som.hidden && e.key === 'Escape') { basculerSommaire(false); bSom.focus(); return; }
      var surBouton = tag === 'BUTTON' || tag === 'A';
      if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !surBouton)) { e.preventDefault(); suivantTelecommande(); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); aller(i - 1); }
      else if (e.key === 'Home' && !surBouton) { e.preventDefault(); aller(0); }
      else if (e.key === 'End' && !surBouton) { e.preventDefault(); aller(N - 1); }
      else if ((e.key === 'f' || e.key === 'F') && !presentateur) { e.preventDefault(); pleinEcran(); }
      // F5 / Maj+F5 (bouton « lancer » des télécommandes) : plein écran au lieu de recharger la page
      else if (e.key === 'F5') { e.preventDefault(); if (!presentateur) pleinEcran(); }
      // B ou point (bouton « écran noir » des télécommandes) : écran noir, comme PowerPoint
      else if (e.key === 'b' || e.key === 'B' || e.key === '.') { e.preventDefault(); basculerNoir(); }
    });
    // Touche « suivante » : sur un exercice ou une vidéo, elle le lance d'abord ; pendant l'exercice, elle appuie
    // sur le bouton principal (Montrer la réponse, Suivante…) ; une fois l'exercice fini, elle passe à la diapo suivante.
    function exerciceOuvert() { return scene.classList.contains('ouvert') || !!scene.querySelector('iframe.diapo-video'); }
    function pousserExercice() {
      var f = scene.querySelector('iframe:not(.diapo-video)');
      if (f && f.contentWindow) f.contentWindow.postMessage({ jp: 'touche-suivant' }, location.origin);
    }
    function suivantTelecommande() {
      if (L[i].type === 'film') {
        if (presentateur) { envoyer({ jp: 'film' }); return; }
        if (scene.filmSuivant && scene.filmSuivant()) { envoyer({ jp: 'film', lancer: true }); return; }
      }
      var d = L[i], media = d.type === 'exercice' || (d.type === 'video' && d.youtube);
      if (media && presentateur) {
        if (!distant.lance) { distant.lance = true; envoyer({ jp: d.type === 'exercice' ? 'exercice' : 'video' }); return; }
        if (d.type === 'exercice' && !distant.fini) { envoyer({ jp: 'touche-suivant' }); return; }
      } else if (media) {
        if (!exerciceOuvert()) { if (d.type === 'exercice') lancerExercice(d); else lancerVideo(d); envoyer({ jp: d.type === 'exercice' ? 'exercice' : 'video' }); return; }
        if (d.type === 'exercice' && !exFini) { pousserExercice(); return; }
      }
      aller(i + 1);
    }
    // Écran noir
    var noir = el('div', { class: 'diapo-noir', hidden: true, 'aria-hidden': 'true' });
    vis.appendChild(noir);
    function basculerNoir(v, local) {
      if (v === undefined) v = noir.hidden;
      if (noir.hidden === !v) return;
      noir.hidden = !v;
      var bN = document.getElementById('pres-noir'); if (bN) bN.setAttribute('aria-pressed', String(v));
      if (!local) envoyer({ jp: 'noir', v: v });
    }
    // Glisser du doigt sur la diapo (tablette, téléphone)
    var x0 = null;
    scene.addEventListener('pointerdown', function (e) { if (scene.classList.contains('type-image')) x0 = e.clientX; });
    scene.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 60) aller(i + (dx < 0 ? 1 : -1));
    });
    // Fin d'un exercice dans la diapo : « Continuer le diaporama »
    window.addEventListener('message', function (e) {
      if (e.origin !== location.origin || !e.data) return;
      if (e.data.jp === 'diapo-suivante') { aller(i + 1); if (!PUBLIC) bSuiv.focus(); }
      else if (e.data.jp === 'exercice-fini') { exFini = true; bSuiv.classList.add('attire'); envoyer({ jp: 'exercice-fini' }); }
      else if (e.data.jp === 'touche') {
        if (e.data.touche === 'precedente') aller(i - 1);
        else if (e.data.touche === 'noir') basculerNoir();
        else if (e.data.touche === 'plein') pleinEcran();
      }
    });
    window.addEventListener('hashchange', function () {
      var n = parseInt((location.hash || '').slice(1), 10);
      if (n >= 1 && n - 1 !== i) aller(n - 1, { focus: true });
    });

    // ---------------- Les deux fenêtres restent sur la même diapo
    if (canal) canal.onmessage = function (e) {
      var m = e.data || {};
      if (m.jp === 'aller' && m.i !== i) aller(m.i, { distant: true });
      else if (m.jp === 'exercice' && !presentateur && L[i].type === 'exercice' && !scene.classList.contains('ouvert')) lancerExercice(L[i]);
      else if (m.jp === 'exercice' && presentateur) distant.lance = true;
      else if (m.jp === 'video' && !presentateur && L[i].type === 'video' && L[i].youtube && !exerciceOuvert()) lancerVideo(L[i]);
      else if (m.jp === 'video' && presentateur) distant.lance = true;
      else if (m.jp === 'film' && !presentateur && L[i].type === 'film') { if (m.lancer) { if (scene.filmLancer) scene.filmLancer(); } else if (!(scene.filmSuivant && scene.filmSuivant())) aller(i + 1); }
      else if (m.jp === 'touche-suivant' && !presentateur) { if (L[i].type === 'exercice' && !scene.classList.contains('ouvert')) lancerExercice(L[i]); else pousserExercice(); }
      else if (m.jp === 'noir') basculerNoir(!!m.v, true);
      else if (m.jp === 'ou-en-est-on' && !PUBLIC) envoyer({ jp: 'aller', i: i });
      else if (m.jp === 'exercice-fini' && presentateur) { distant.fini = true; var s = document.getElementById('pres-suiv'); if (s) s.classList.add('attire'); }
    };

    // ---------------- Fenêtre projetée (?public=1) : seulement la diapo
    if (PUBLIC) {
      document.documentElement.classList.add('diapo-public');
      vis.classList.add('plein');
      var invite = el('div', { class: 'invite-plein', id: 'invite-plein' }, [
        el('p', { text: T.inviteProjection }),
        el('button', { type: 'button', class: 'btn btn-principal btn-grand', text: '⛶ ' + T.pleinEcran, onclick: pleinEcran })
      ]);
      vis.appendChild(invite);
      envoyer({ jp: 'ou-en-est-on' });
    }

    // ---------------- Mode présentateur (comme Google Slides)
    var pres = null, minuteur = { debut: 0, cumul: 0, marche: false, id: null }, taillesNotes = [1, 1.2, 1.45, 1.75, 2.1], tailleNotes = 1;
    function hms(ms) { var s = Math.floor(ms / 1000); function d2(x) { return (x < 10 ? '0' : '') + x; } return d2(Math.floor(s / 3600)) + ':' + d2(Math.floor(s / 60) % 60) + ':' + d2(s % 60); }
    function tempsEcoule() { return minuteur.cumul + (minuteur.marche ? Date.now() - minuteur.debut : 0); }
    // Temps prévu : la somme des durées des diapos d'avant, comparée au minuteur
    var prevuAvant = [], prevuTotal = 0;
    L.forEach(function (d, k) { prevuAvant[k] = prevuTotal; prevuTotal += d.minutes || 2; });
    function hm(mn) { mn = Math.round(mn); return Math.floor(mn / 60) + ':' + (mn % 60 < 10 ? '0' : '') + (mn % 60); }
    function majPrevu() {
      var aff = pres && pres.querySelector('.pres-prevu'); if (!aff) return;
      var ecart = Math.round(tempsEcoule() / 60000 - prevuAvant[i]);
      var etat = Math.abs(ecart) <= 2 ? T.dansLesTemps : (ecart < 0 ? f(T.enAvance, { n: -ecart }) : f(T.enRetard, { n: ecart }));
      aff.textContent = f(T.prevuIci, { h: hm(prevuAvant[i]), total: hm(prevuTotal) }) + ' · ' + etat;
      aff.className = 'pres-prevu ' + (Math.abs(ecart) <= 2 ? 'ok' : ecart < 0 ? 'avance' : 'retard');
    }
    function vignette(k, legende) {
      var b = el('button', { type: 'button', class: 'pres-vignette', 'aria-label': legende + (k >= 0 && k < N ? ' : ' + L[k].titre : ''), disabled: k < 0 || k >= N });
      var cadre = el('div', { class: 'pres-mini' });
      if (k >= 0 && k < N) { cadre.appendChild(contenu(L[k], true)); b.addEventListener('click', function () { aller(k); }); }
      b.appendChild(cadre); b.appendChild(el('span', { class: 'pres-legende', text: legende }));
      return b;
    }
    function majPresentateur() {
      if (!pres) return;
      var d = L[i];
      var cur = pres.querySelector('.pres-courante'); cur.innerHTML = '';
      cur.appendChild(contenu(d, true));
      if (d.type === 'film') cur.appendChild(el('div', { class: 'pres-action' }, [el('button', { type: 'button', class: 'btn btn-principal', text: T.lancerVideoProjetee, onclick: function () { envoyer({ jp: 'film', lancer: true }); } })]));
      if (d.type === 'exercice' || (d.type === 'video' && d.youtube)) {
        cur.appendChild(el('div', { class: 'pres-action' }, [
          el('button', { type: 'button', class: 'btn btn-principal', text: d.type === 'exercice' ? T.lancerExerciceProjete : T.lancerVideoProjetee,
            onclick: function () { distant.lance = true; envoyer({ jp: d.type === 'exercice' ? 'exercice' : 'video' }); } }),
          d.type === 'exercice' ? el('p', { class: 'petit', text: T.aideExerciceProjete }) : null
        ]));
      }
      var vig = pres.querySelector('.pres-vignettes'); vig.innerHTML = '';
      vig.appendChild(vignette(i - 1, T.precedente)); vig.appendChild(vignette(i + 1, T.suivante));
      pres.querySelector('.pres-select').value = String(i);
      pres.querySelector('.pres-num').textContent = T.diapositive.replace('{n}', i + 1).replace('{total}', N);
      var notes = pres.querySelector('.pres-notes-texte');
      notes.textContent = d.notes || T.pasDeNotes;
      pres.querySelector('#pres-prec').disabled = i === 0;
      var s = pres.querySelector('#pres-suiv'); s.disabled = i === N - 1; s.classList.remove('attire');
      majPrevu();
    }
    function ouvrirPresentateur() {
      presentateur = true;
      arreter();
      document.documentElement.classList.add('diapo-presentateur');
      var fen = null;
      try { fen = window.open(location.pathname + '?public=1#' + (i + 1), 'jp-projection-' + D.id, 'popup,width=1280,height=760'); } catch (e) { /* rien */ }
      var select = el('select', { class: 'pres-select', 'aria-label': T.allerDiapo });
      L.forEach(function (d, k) { select.appendChild(el('option', { value: String(k), text: T.diapositive.replace('{n}', k + 1).replace('{total}', N) + ' – ' + d.titre })); });
      select.addEventListener('change', function () { aller(parseInt(select.value, 10)); });
      var affTemps = el('span', { class: 'pres-temps', role: 'timer', 'aria-label': T.tempsEcoule, text: '00:00:00' });
      var bPause = el('button', { type: 'button', class: 'btn', text: T.pause });
      bPause.addEventListener('click', function () {
        if (minuteur.marche) { minuteur.cumul = tempsEcoule(); minuteur.marche = false; bPause.textContent = T.reprendre; }
        else { minuteur.debut = Date.now(); minuteur.marche = true; bPause.textContent = T.pause; }
      });
      var bZero = el('button', { type: 'button', class: 'btn', text: T.reinitialiser, onclick: function () { minuteur.cumul = 0; minuteur.debut = Date.now(); affTemps.textContent = hms(tempsEcoule()); } });
      minuteur.debut = Date.now(); minuteur.cumul = 0; minuteur.marche = true;
      minuteur.id = setInterval(function () { affTemps.textContent = hms(tempsEcoule()); majPrevu(); }, 500);
      var notesTexte = el('div', { class: 'pres-notes-texte', 'aria-live': 'polite' });
      function taille(dt) { tailleNotes = Math.max(0, Math.min(taillesNotes.length - 1, tailleNotes + dt)); notesTexte.style.fontSize = taillesNotes[tailleNotes] + 'rem'; }
      pres = el('section', { class: 'presentateur', 'aria-label': T.modePresentateur }, [
        el('div', { class: 'pres-gauche' }, [
          el('div', { class: 'pres-barre' }, [affTemps, bPause, bZero,
            el('button', { type: 'button', class: 'btn', id: 'pres-noir', 'aria-pressed': 'false', text: '⬛ ' + T.ecranNoir, onclick: function () { basculerNoir(); } }),
            el('button', { type: 'button', class: 'btn', text: T.rouvrirProjection, onclick: function () { window.open(location.pathname + '?public=1#' + (i + 1), 'jp-projection-' + D.id, 'popup,width=1280,height=760'); } }),
            el('button', { type: 'button', class: 'btn', text: T.quitterPresentateur, onclick: fermerPresentateur })]),
          el('p', { class: 'pres-prevu', role: 'status' }),
          select,
          el('div', { class: 'pres-courante' }),
          el('div', { class: 'pres-nav' }, [
            el('button', { type: 'button', class: 'btn', id: 'pres-prec', text: '◀ ' + T.precedente, onclick: function () { aller(i - 1); } }),
            el('button', { type: 'button', class: 'btn btn-principal', id: 'pres-suiv', text: T.suivante + ' ▶', onclick: function () { aller(i + 1); } })]),
          el('div', { class: 'pres-vignettes' })
        ]),
        el('div', { class: 'pres-droite' }, [
          el('div', { class: 'pres-entete-notes' }, [el('h2', { class: 'pres-num' }),
            el('div', { class: 'pres-taille', role: 'group', 'aria-label': T.tailleNotes }, [
              el('button', { type: 'button', class: 'btn', 'aria-label': T.reduireNotes, text: '−', onclick: function () { taille(-1); } }),
              el('button', { type: 'button', class: 'btn', 'aria-label': T.agrandirNotes, text: '+', onclick: function () { taille(1); } })])]),
          el('h3', { class: 'vh', text: T.notesAnimateur }), notesTexte
        ])
      ]);
      vis.parentNode.insertBefore(pres, vis);
      taille(0);
      majPresentateur();
      if (!fen) toast(T.fenetreBloquee);
      envoyer({ jp: 'aller', i: i });
      focusSur(pres.querySelector('#pres-suiv'));
    }
    function fermerPresentateur() {
      presentateur = false;
      clearInterval(minuteur.id);
      if (pres) pres.remove(); pres = null;
      document.documentElement.classList.remove('diapo-presentateur');
      aller(i, { focus: true });
    }
    if (!PUBLIC) {
      var bPres = el('button', { type: 'button', class: 'btn-outil', id: 'diapo-presentateur', text: '🎤 ' + T.modePresentateur, onclick: ouvrirPresentateur });
      var outils = document.querySelector('.diapo-outils');
      outils.insertBefore(bPres, document.getElementById('diapo-plein'));
      if (D.deroule) outils.appendChild(el('a', { class: 'btn-outil', href: D.deroule, text: '🖨️ ' + T.derouleImprimer }));
      if (D.horsLigne && 'caches' in window) {
        var statutHL = el('p', { class: 'petit hors-ligne-statut', role: 'status' });
        var bHL = el('button', { type: 'button', class: 'btn-outil', text: '📥 ' + T.horsLigneBouton, onclick: function () { preparerHorsLigne(bHL, statutHL); } });
        outils.appendChild(bHL);
        outils.parentNode.insertBefore(statutHL, outils.nextSibling);
      }
    }

    var depart = parseInt((location.hash || '').slice(1), 10);
    if (!(depart >= 1)) { try { depart = parseInt(sessionStorage.getItem(cle_pos), 10) + 1; } catch (e) { depart = 1; } }
    aller((depart >= 1 ? depart : 1) - 1, { distant: PUBLIC });
  }

  /* ---------- Préparer un atelier sans internet : tout le diaporama, ses exercices et ses voix vont dans le cache ---------- */
  function preparerHorsLigne(btn, statut) {
    btn.disabled = true;
    fetch(window.DIAPO.horsLigne).then(function (r) { return r.json(); }).then(function (l) { preparerListe(l, btn, statut); })
      .catch(function () { btn.disabled = false; statut.textContent = T.horsLigneRate.replace('{n}', '…'); });
  }
  function preparerListe(l, btn, statut) {
    var liste = (l || []).slice();
    Object.keys(AUDIO).forEach(function (k) { liste.push('audio/' + AUDIO[k]); });
    liste = liste.filter(function (u, j) { return liste.indexOf(u) === j; });
    var n = liste.length, fait = 0, rate = 0;
    btn.disabled = true;
    statut.textContent = f(T.horsLigneEnCours, { n: 0, total: n });
    Promise.all([caches.open('jp-atelier'), caches.open('jp-audio')]).then(function (cs) {
      function suivant() {
        var u = liste.shift(); if (!u) return Promise.resolve();
        var c = u.indexOf('audio/') === 0 ? cs[1] : cs[0];
        return fetch(u, { cache: 'no-cache' }).then(function (res) { if (!res.ok) throw new Error(String(res.status)); return c.put(u, res); })
          .catch(function () { rate++; })
          .then(function () { fait++; if (fait % 10 === 0 || fait === n) statut.textContent = f(T.horsLigneEnCours, { n: fait, total: n }); return suivant(); });
      }
      var t = []; for (var j = 0; j < 6; j++) t.push(suivant());
      return Promise.all(t);
    }).then(function () {
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* rien */ }
      statut.textContent = rate ? f(T.horsLigneRate, { n: rate }) : T.horsLignePret;
      btn.disabled = false; btn.textContent = '✅ ' + T.horsLigneBouton;
      if (!rate) stat('option', '', 'hors-connexion', 0, 0);
    }).catch(function () { btn.disabled = false; statut.textContent = T.horsLigneImpossible; });
  }

  /* ---------- Déroulé de l'animateur : heures recalculées selon l'heure de début ---------- */
  function lancerDeroule() {
    var champ = document.getElementById('deroule-debut'); if (!champ) return;
    try { var memo = localStorage.getItem('jp-deroule-debut'); if (memo) champ.value = memo; } catch (e) { /* rien */ }
    function maj() {
      var p = (champ.value || '14:00').split(':'), base = parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
      Array.prototype.forEach.call(document.querySelectorAll('.deroule-heure'), function (td) {
        var t = Math.round(base + parseFloat(td.getAttribute('data-debut'))) % 1440;
        td.textContent = Math.floor(t / 60) + ' h ' + (t % 60 < 10 ? '0' : '') + (t % 60);
      });
      try { localStorage.setItem('jp-deroule-debut', champ.value); } catch (e) { /* rien */ }
    }
    champ.addEventListener('input', maj); champ.addEventListener('change', maj);
    maj();
  }

  function lancerModule(M) {
    var o = {}; Object.keys(M).forEach(function (k) { o[k] = M[k]; });
    o.racine = 'jeu';
    o.lectureAvant = window.LECTURE_PAGE;
    o.titreStat = M.titre;
    if (M.type === 'quiz') quiz(o);
    else if (M.type === 'sondage') sondage(o);
    else if (M.type === 'chat') { o.ensuite = function () { fin(o); }; chat(o); }
    else if (M.type === 'salon') { o.ensuite = function () { fin(o); }; salon(o); }
    else if (M.type === 'ordre') { o.ensuite = function () { fin(o); }; ordre(o); }
    else if (M.type === 'simulation') simulation(o);
  }

  /* ---------- Afficher la progression sur l'accueil et les pages thème ---------- */
  function afficherProgres() {
    var p = lireProgres();
    Array.prototype.forEach.call(document.querySelectorAll('[data-module]'), function (n) {
      var r = p[n.getAttribute('data-module')], badge = n.querySelector('.etat');
      if (!badge) return;
      badge.textContent = r ? (r.valide ? '✔ Validé' : '↺ À retenter') : 'À faire';
      badge.className = 'etat ' + (r ? (r.valide ? 'valide' : 'retenter') : '');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-theme-modules]'), function (n) {
      var ids = n.getAttribute('data-theme-modules').split(','), faits = ids.filter(function (id) { return p[id] && p[id].valide; }).length;
      n.style.setProperty('--avance', Math.round(100 * faits / ids.length) + '%');   // barre de progression de la carte
      var badge = n.querySelector('.etat');
      if (badge) { badge.textContent = (faits === ids.length ? '✔ ' : '') + 'Jeux réussis : ' + faits + ' / ' + ids.length; badge.className = 'etat ' + (faits === ids.length ? 'valide' : ''); }
    });
  }

  /* ---------- Installer l'application (PWA) ---------- */
  var invitation = null;
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); invitation = e;
    Array.prototype.forEach.call(document.querySelectorAll('.si-installable'), function (n) { n.hidden = false; });
  });
  function installer() {
    if (invitation) {
      invitation.prompt();
      invitation.userChoice.then(function (r) { if (r.outcome === 'accepted') stat('option', '', 'installation', 0, 0, 'install'); invitation = null; });
    } else location.href = 'accessibilite.html#installer';
  }
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* rien */ }); });
  }

  /* =====================================================================
     DISCUSSION SIMULÉE AVEC UNE IA
     ===================================================================== */
  function chat(o) {
    var racine = document.getElementById(o.racine);
    var tours = questionsChoisies(o.tours, o.tirage), i = 0, dejaJoue = !!o.focusDebut;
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
      var bloc = el('section', { class: 'question', 'aria-label': txtProg }, [titre, chatBox, el('p', { class: 'consigne', style: 'margin-top:16px', text: question }), ligneGroupe(T.groupeChat), zone]);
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
          var coach = expl(p, 'coach');
          var retour = el('div', { class: 'retour ' + cls }, [el('p', { class: 'verdict', text: verdict }), paraExpl(coach)]);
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
          lire.push(verdict); lire.push(coach);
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
      ligneGroupe(T.groupeSalon),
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
      retour.appendChild(paraExpl(texte));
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
        var tz = expl(z, 'texte');
        montrer('bon', z.annonce, tz);
        var lire = [z.annonce, tz];
        if (trouves.length === total) {
          son('fin'); suite.classList.remove('cache');
          retour.appendChild(el('p', { class: 'verdict', text: T.salonFini }));
          lire.push(T.salonFini);
          aLire(lire);
          focusSur(retour);
          return;
        }
        annoncer(z.annonce + ' ' + tz);
        aLire(lire);
      } else {
        b.classList.add('sans-danger');
        b.setAttribute('aria-label', z.nom + ' : pas de danger');
        son('neutre');
        var ts = expl(z, 'texte');
        montrer('info', z.annonce, ts);
        annoncer(z.annonce + ' ' + ts);
        aLire([z.annonce, ts]);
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
    var bloc = el('section', { class: 'question' }, [titre, el('p', { class: 'intro', text: o.aide }), fait, question, ligneGroupe(T.groupeOrdre), zone]);
    racine.appendChild(bloc);
    var restants = melanger(etapes);
    if (restants[0] === etapes[0]) restants.push(restants.shift());
    if (o.focusDebut) focusSur(titre);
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
        stat('reponse', (o.titreStat || 'Ordre') + ' : étape ' + (k + 1), rate ? 'faux' : 'juste');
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
    quiz: quiz, chat: chat, salon: salon, ordre: ordre, partie: partie, fin: fin, simulation: simulation,
    dire: dire, aLire: aLire, arreter: arreter, score: score, cle: cle, voix: function (t) { return AUDIO[empreinte(cle(t))] || null; },
    etat: function () { return { parties: partiesCourantes.slice(), enCours: enCours, src: lecteur.currentSrc }; }
  };
})();
