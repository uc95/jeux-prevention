/* © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE).
   Agenda des ateliers (pages publiques) : créneaux, demande d’atelier, chiffres, suivi et avis des partenaires.
   L’espace volontaires est dans volontaires.js. */
(function () {
  'use strict';
  var URL_AGENDA = window.AGENDA_URL || '';
  var THEMES = window.AGENDA_THEMES || {};
  var DUREES = window.AGENDA_DUREES || {};
  var OUVERTURE = '10:00', FERMETURE = '17:00';
  var STATUTS_P = ['À contacter', 'Contacté', 'Intéressé', 'Atelier demandé', 'Pas intéressé', 'Sans réponse'];   // prospection (espace volontaires)
  function enMinutes(hm) { var p = String(hm || '').split(':'); return Number(p[0]) * 60 + Number(p[1] || 0); }
  function versHeure(m) { return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2); }
  function hLisible(m) { var h = Math.floor(m / 60), r = m % 60; return h + ' h' + (r ? ' ' + ('0' + r).slice(-2) : ''); }
  // Message d’erreur si l’horaire sort de 10 h – 17 h (ou rien si c’est bon).
  function horairesInvalides(deb, fin, theme) {
    var a = enMinutes(deb), b = enMinutes(fin);
    if (!(b > a)) return 'L’heure de fin doit être après l’heure de début.';
    if (a < enMinutes(OUVERTURE) || b > enMinutes(FERMETURE)) {
      var d = DUREES[theme];
      return 'Les volontaires sont disponibles entre 10 h et 17 h.' + (d ? ' L’atelier « ' + THEMES[theme] + ' » dure environ ' + hLisible(d) + ' : il doit commencer au plus tard à ' + hLisible(enMinutes(FERMETURE) - d) + '.' : '');
    }
    if (theme && DUREES[theme] && b - a < DUREES[theme]) return 'L’atelier « ' + THEMES[theme] + ' » dure environ ' + hLisible(DUREES[theme]) + ' : prévoyez un créneau assez long.';
    return '';
  }
  var jourF = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/Paris' });
  var heureF = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
  var moisF = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
  var cleF = new Intl.DateTimeFormat('fr-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Europe/Paris' });

  function el(tag, attrs, enfants) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
    (enfants || []).forEach(function (c) { if (c !== null && c !== undefined && c !== false) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function maj(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function heure(d) { return heureF.format(d).replace(':', ' h ').replace(/ h 00$/, ' h'); }
  function plage(o) { var a = new Date(o.debut), b = new Date(o.fin); return maj(jourF.format(a)) + ', de ' + heure(a) + ' à ' + heure(b); }
  function cleJour(d) { return cleF.format(d); }
  function lire(t) { if (window.Jeu && window.Jeu.aLire) window.Jeu.aLire(t); }
  function annonce(t) { var a = document.getElementById('annonce'); if (a) { a.textContent = ''; setTimeout(function () { a.textContent = t; }, 50); } }
  function focus(n) { if (!n) return; if (!n.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(n.tagName)) n.setAttribute('tabindex', '-1'); n.focus(); }
  function normaliser(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'-]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().replace(/^(st|ste) /, function (m) { return m === 'st ' ? 'saint ' : 'sainte '; }); }
  function communeValide(t) { var n = normaliser(t).replace(/ \d{5}$/, '').replace(/^\d{5} /, ''); return (window.COMMUNES_95 || []).some(function (c) { return normaliser(c) === n; }); }
  // Ajouter un atelier à n’importe quel agenda : liens Google et Outlook, et fichier .ics
  // (Proton Calendar, Apple Calendrier, Thunderbird, Outlook de bureau, téléphones…).
  var DESCRIPTION = 'Atelier de prévention seniors – Unis-Cité Val-d’Oise. https://uc95.github.io/jeux-prevention/';
  function lienGoogle(o, titre, lieu) {
    function z(d) { return new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(titre) + '&dates=' + z(o.debut) + '/' + z(o.fin) +
      '&ctz=Europe/Paris' + (lieu ? '&location=' + encodeURIComponent(lieu) : '') + '&details=' + encodeURIComponent(DESCRIPTION);
  }
  function lienOutlook(o, titre, lieu) {
    return 'https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&subject=' + encodeURIComponent(titre) +
      '&startdt=' + encodeURIComponent(new Date(o.debut).toISOString()) + '&enddt=' + encodeURIComponent(new Date(o.fin).toISOString()) +
      (lieu ? '&location=' + encodeURIComponent(lieu) : '') + '&body=' + encodeURIComponent(DESCRIPTION);
  }
  function texteIcs(o, titre, lieu) {
    function u(d) { return new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
    function e(t) { return String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
    function plier(l) {   // lignes de 75 octets au plus (norme iCalendar), sans couper un caractère
      var out = [], cur = '', n = 0;
      Array.from(l).forEach(function (c) { var b = unescape(encodeURIComponent(c)).length; if (n + b > 74) { out.push(cur); cur = ' '; n = 1; } cur += c; n += b; });
      out.push(cur); return out.join('\r\n');
    }
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Unis-Cite Val-d-Oise//Ateliers de prevention//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT', 'UID:atelier-' + u(o.debut) + '-' + titre.length + '@uc95.github.io', 'DTSTAMP:' + u(new Date()),
      'DTSTART:' + u(o.debut), 'DTEND:' + u(o.fin), 'SUMMARY:' + e(titre), 'LOCATION:' + e(lieu), 'DESCRIPTION:' + e(DESCRIPTION),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(titre), 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(plier).join('\r\n') + '\r\n';
  }
  function ajouterAgenda(o, titre, lieu) {
    var ics = el('a', { class: 'btn', download: 'atelier-unis-cite.ics', href: '#', text: '📄 Proton, Apple, Thunderbird… (fichier .ics)' });
    ics.addEventListener('click', function () {   // fichier créé au clic : aucune donnée envoyée
      ics.href = URL.createObjectURL(new Blob([texteIcs(o, titre, lieu)], { type: 'text/calendar;charset=utf-8' }));
      setTimeout(function () { URL.revokeObjectURL(ics.href); }, 60000);
    });
    return el('details', { class: 'ajout-agenda' }, [el('summary', { text: '➕ Ajouter à mon agenda' }),
      el('p', { class: 'choix' }, [
        el('a', { class: 'btn', href: lienGoogle(o, titre, lieu), target: '_blank', rel: 'noopener', text: 'Google Agenda' }), ' ',
        el('a', { class: 'btn', href: lienOutlook(o, titre, lieu), target: '_blank', rel: 'noopener', text: 'Outlook' }), ' ', ics]),
      el('p', { class: 'petit', text: 'Proton Calendar : enregistrez le fichier .ics, puis dans Proton Calendar, Paramètres, « Importer ». Sur téléphone, ouvrez le fichier avec votre application d’agenda.' })]);
  }
  function appeler(donnees) {
    return fetch(URL_AGENDA, { method: 'POST', body: JSON.stringify(donnees), headers: { 'Content-Type': 'text/plain;charset=utf-8' } })
      .then(function (r) { return r.json(); });
  }
  function charger() {
    return fetch(URL_AGENDA + (URL_AGENDA.indexOf('?') < 0 ? '?' : '&') + 'v=' + Date.now()).then(function (r) { return r.json(); });
  }
  function horsService(zone) {
    zone.appendChild(el('p', { class: 'retour info', text: 'L’agenda en ligne n’est pas encore ouvert. En attendant, vous pouvez nous écrire : nos coordonnées sont sur la page « Organiser un atelier ».' }));
  }

  /* =========================================================== Page publique */
  function pagePublique() {
    var zoneCal = document.getElementById('agenda-calendrier');
    var zoneAteliers = document.getElementById('agenda-ateliers');
    var form = document.getElementById('form-demande');
    if (!zoneCal || !form) return;
    var debutForm = Date.now();
    var zoneChoix = form.querySelector('#d-creneaux');
    var choisis = [], MAX_CHOIX = 6;
    var dispos = [];
    var parId = {};
    if (!URL_AGENDA) { horsService(zoneCal); form.querySelector('fieldset').disabled = true; return; }
    zoneCal.setAttribute('aria-busy', 'true');
    zoneCal.appendChild(el('p', { class: 'chargement', text: 'Chargement de l’agenda…' }));
    charger().then(function (d) {
      zoneCal.innerHTML = ''; zoneCal.removeAttribute('aria-busy');
      dispos = (d.dispos || []).filter(function (x) { return x.statut === 'libre'; });
      dispos.forEach(function (x) { parId[x.id] = x; });
      majChoix();
      calendrier(zoneCal, d.dispos || []);
      ateliersPublics(zoneAteliers, d.ateliers || []);
      var h = location.hash.match(/creneau=([^&]+)/);
      if (h) choisir(decodeURIComponent(h[1]));
    }).catch(function () {
      zoneCal.innerHTML = ''; zoneCal.removeAttribute('aria-busy');
      zoneCal.appendChild(el('p', { class: 'retour mauvais', text: 'L’agenda n’a pas pu être chargé. Vérifiez la connexion internet, puis rechargez la page. Vous pouvez quand même envoyer une demande avec les dates qui vous conviennent.' }));
    });

    // Les créneaux choisis (plusieurs possibles : un cycle d’ateliers, ou plusieurs dates au choix).
    function estChoisi(id) { return choisis.indexOf(id) >= 0; }
    function majChoix() {
      zoneChoix.innerHTML = '';
      if (!choisis.length) {
        zoneChoix.appendChild(el('p', { class: 'petit', text: dispos.length ? 'Aucun créneau choisi pour l’instant : touchez « Choisir » dans l’agenda ci-dessus (jusqu’à ' + MAX_CHOIX + ' créneaux), ou proposez vos dates ci-dessous.' : 'Pas de créneau libre affiché pour l’instant : proposez vos dates ci-dessous.' }));
      } else {
        var ul = el('ul', { class: 'liste-creneaux choisis' });
        choisis.forEach(function (id) {
          var x = parId[id]; if (!x) return;
          ul.appendChild(el('li', null, ['✔ ' + plage(x) + ' ', el('button', { class: 'btn', type: 'button', text: 'Retirer', 'aria-label': 'Retirer le créneau du ' + plage(x), onclick: function () { basculer(id); } })]));
        });
        zoneChoix.appendChild(ul);
      }
      Array.prototype.forEach.call(document.querySelectorAll('[data-creneau]'), function (b) {
        var on = estChoisi(b.getAttribute('data-creneau'));
        b.textContent = on ? '✔ Choisi (retirer)' : 'Choisir ce créneau';
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        b.className = 'btn ' + (on ? 'btn-choisi' : 'btn-principal');
      });
      var compte = document.getElementById('compte-choix');
      if (compte) compte.textContent = choisis.length ? choisis.length + (choisis.length > 1 ? ' créneaux choisis' : ' créneau choisi') + ' – aller au formulaire' : '';
      if (compte) compte.parentNode.hidden = !choisis.length;
    }
    function basculer(id) {
      var x = parId[id]; if (!x) return;
      if (estChoisi(id)) { choisis.splice(choisis.indexOf(id), 1); annonce('Créneau retiré : ' + plage(x) + '.'); }
      else {
        if (choisis.length >= MAX_CHOIX) { annonce('Vous avez déjà choisi ' + MAX_CHOIX + ' créneaux : retirez-en un pour en choisir un autre.'); return; }
        choisis.push(id);
        choisis.sort(function (a, b) { return new Date(parId[a].debut) - new Date(parId[b].debut); });
        annonce('Créneau choisi : ' + plage(x) + '. ' + choisis.length + (choisis.length > 1 ? ' créneaux choisis.' : ' créneau choisi.'));
      }
      majChoix();
    }
    function choisir(id) {
      if (!estChoisi(id)) basculer(id);
      document.getElementById('form-demande-titre').scrollIntoView({ behavior: 'smooth', block: 'start' });
      focus(zoneChoix);
    }
    function boutonChoix(x, court) {
      return el('button', { class: 'btn btn-principal', type: 'button', 'data-creneau': x.id, 'aria-pressed': 'false', 'aria-label': (court ? 'Choisir le créneau du ' : 'Choisir le créneau de ') + plage(x), text: 'Choisir ce créneau', onclick: function () { basculer(x.id); } });
    }

    function calendrier(zone, tous) {
      var parJour = {};
      tous.forEach(function (x) { var k = cleJour(new Date(x.debut)); (parJour[k] = parJour[k] || []).push(x); });
      var auj = new Date(), mois = new Date(auj.getFullYear(), auj.getMonth(), 1);
      if (dispos.length) { var p = new Date(dispos[0].debut); mois = new Date(p.getFullYear(), p.getMonth(), 1); }
      var titre = el('h3', { class: 'cal-titre', 'aria-live': 'polite' });
      var prec = el('button', { class: 'btn btn-outil', type: 'button', 'aria-label': 'Mois précédent', text: '◀' });
      var suiv = el('button', { class: 'btn btn-outil', type: 'button', 'aria-label': 'Mois suivant', text: '▶' });
      var grille = el('div', { class: 'cal-grille', role: 'grid', 'aria-labelledby': 'cal-titre-id' });
      titre.id = 'cal-titre-id';
      var detail = el('div', { class: 'cal-detail', 'aria-live': 'polite' });
      zone.appendChild(el('div', { class: 'cal-entete' }, [prec, titre, suiv]));
      zone.appendChild(grille);
      zone.appendChild(el('p', { class: 'cal-legende' }, [el('span', { class: 'pastille libre' }), ' Créneau libre ', el('span', { class: 'pastille demande' }), ' Déjà demandé (en attente)']));
      zone.appendChild(detail);
      if (!dispos.length) zone.appendChild(el('p', { class: 'retour info', text: 'Aucun créneau libre n’est affiché pour le moment. Proposez vos dates dans le formulaire : nous vous répondons rapidement.' }));
      prec.addEventListener('click', function () { mois = new Date(mois.getFullYear(), mois.getMonth() - 1, 1); dessiner(); });
      suiv.addEventListener('click', function () { mois = new Date(mois.getFullYear(), mois.getMonth() + 1, 1); dessiner(); });
      function dessiner() {
        titre.textContent = maj(moisF.format(new Date(mois.getFullYear(), mois.getMonth(), 15)));
        grille.innerHTML = '';
        var ligne = el('div', { class: 'cal-ligne', role: 'row' });
        ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'].forEach(function (j, i) {
          ligne.appendChild(el('div', { class: 'cal-jour-nom', role: 'columnheader', 'aria-label': ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'][i], text: j }));
        });
        grille.appendChild(ligne);
        var premier = (mois.getDay() + 6) % 7, nb = new Date(mois.getFullYear(), mois.getMonth() + 1, 0).getDate();
        ligne = el('div', { class: 'cal-ligne', role: 'row' });
        for (var v = 0; v < premier; v++) ligne.appendChild(el('div', { class: 'cal-case vide', role: 'gridcell' }));
        for (var j = 1; j <= nb; j++) {
          var d = new Date(mois.getFullYear(), mois.getMonth(), j, 12);
          var k = cleJour(d), l = parJour[k] || [];
          var libres = l.filter(function (x) { return x.statut === 'libre'; }).length;
          var cellule = el('div', { class: 'cal-case' + (l.length ? ' occupe' : ''), role: 'gridcell' });
          if (l.length) {
            var b = el('button', { type: 'button', class: 'cal-bouton' + (libres ? ' libre' : ' demande'),
              'aria-label': maj(jourF.format(d)) + ' : ' + (libres ? libres + (libres > 1 ? ' créneaux libres' : ' créneau libre') : 'créneau déjà demandé') }, [
              el('span', { class: 'cal-num', text: String(j) }), el('span', { class: 'cal-info', 'aria-hidden': 'true', text: libres ? '● ' + libres : '◌' })]);
            b.addEventListener('click', montrer.bind(null, d, l));
            cellule.appendChild(b);
          } else cellule.appendChild(el('span', { class: 'cal-num', text: String(j) }));
          ligne.appendChild(cellule);
          if ((premier + j) % 7 === 0) { grille.appendChild(ligne); ligne = el('div', { class: 'cal-ligne', role: 'row' }); }
        }
        if (ligne.children.length) { while (ligne.children.length < 7) ligne.appendChild(el('div', { class: 'cal-case vide', role: 'gridcell' })); grille.appendChild(ligne); }
      }
      function montrer(d, l) {
        detail.innerHTML = '';
        var h = el('h3', { text: maj(jourF.format(d)) });
        detail.appendChild(h);
        var ul = el('ul', { class: 'liste-creneaux' });
        l.forEach(function (x) {
          var a = new Date(x.debut), b = new Date(x.fin);
          var txt = 'De ' + heure(a) + ' à ' + heure(b) + (x.secteur ? ' (' + x.secteur + ')' : '');
          ul.appendChild(el('li', null, x.statut === 'libre' ? [txt + ' ', boutonChoix(x)]
            : [txt + ' : déjà demandé par une autre structure (en attente).']));
        });
        detail.appendChild(ul);
        majChoix();
        focus(h);
      }
      dessiner();
      // Liste simple de tous les créneaux libres (plus facile à lire qu’un calendrier).
      if (dispos.length) {
        var det = el('details', { class: 'tous-creneaux' }, [el('summary', { text: 'Voir la liste de tous les créneaux libres (' + dispos.length + ')' })]);
        var ul = el('ul', { class: 'liste-creneaux' });
        dispos.forEach(function (x) { ul.appendChild(el('li', null, [plage(x) + (x.secteur ? ' (' + x.secteur + ') ' : ' '), boutonChoix(x, true)])); });
        det.appendChild(ul); zone.appendChild(det);
      }
      // Rappel collant : combien de créneaux sont choisis, avec un lien vers le formulaire.
      var barre = el('p', { class: 'barre-choix', hidden: true }, [el('a', { href: '#form-demande-titre', id: 'compte-choix' })]);
      zone.appendChild(barre);
    }

    function ateliersPublics(zone, l) {
      if (!zone) return;
      zone.innerHTML = '';
      if (!l.length) { zone.appendChild(el('p', { text: 'Aucun atelier ouvert au public n’est annoncé pour le moment. Revenez bientôt, ou demandez à votre mairie ou à votre CCAS.' })); return; }
      var ul = el('ul', { class: 'liste-ateliers' });
      l.forEach(function (x) {
        ul.appendChild(el('li', { class: 'carte-atelier' }, [
          el('p', { class: 'quand', text: plage(x) }),
          el('p', { class: 'quoi', text: x.titre }),
          x.lieu || x.commune ? el('p', { class: 'ou', text: '📍 ' + (x.lieu || x.commune) }) : null,
          ajouterAgenda(x, 'Atelier Unis-Cité : ' + x.titre, x.lieu || x.commune)
        ]));
      });
      zone.appendChild(ul);
    }

    // « Redemander un atelier » (lien du bilan ou de la page de suivi) : coordonnées reprises, thème suivant proposé.
    var h = {};
    location.hash.replace(/^#/, '').split('&').forEach(function (p) { var kv = p.split('='); if (kv[0]) { try { h[kv[0]] = decodeURIComponent(kv[1] || ''); } catch (e) { /* lien abîmé */ } } });
    if (h.reprise && h.k && URL_AGENDA) {
      appeler({ action: 'p-reprise', ref: h.reprise, k: h.k }).then(function (r) {
        if (!r.ok) return;
        var champs = { 'd-structure': r.structure, 'd-type': r.type, 'd-commune': r.commune, 'd-contact': r.contact, 'd-email': r.email, 'd-tel': r.telephone, 'd-lieu': r.lieu, 'd-participants': r.participants };
        Object.keys(champs).forEach(function (id) { var n = form.querySelector('#' + id); if (n && champs[id] && !n.value) n.value = champs[id]; });
        String(r.equipement || '').split(', ').forEach(function (e) { Array.prototype.forEach.call(form.querySelectorAll('input[name=equipement]'), function (c) { if (c.value === e) c.checked = true; }); });
        var suivant = ['arnaques', 'chutes', 'ia'].filter(function (t) { return (r.faits || []).indexOf(t) < 0; })[0];
        if (suivant && form.querySelector('#t-' + suivant)) form.querySelector('#t-' + suivant).checked = true;
        var info = el('p', { class: 'retour info', role: 'status', text: '👋 Bon retour ! Vos coordonnées sont déjà remplies' + (suivant ? ', et nous vous proposons l’atelier que vous n’avez pas encore fait' : '') + '. Il ne reste qu’à choisir une date.' });
        form.insertBefore(info, form.firstChild);
      }).catch(function () { /* le formulaire reste vide : rien de grave */ });
    }

    var caseCycle = form.querySelector('#d-cycle');
    if (caseCycle) caseCycle.addEventListener('change', function () {
      ['arnaques', 'chutes', 'ia'].forEach(function (t) { var c = form.querySelector('#t-' + t); if (c) { if (caseCycle.checked) c.checked = true; c.disabled = caseCycle.checked; } });
      annonce(caseCycle.checked ? 'Cycle de 3 ateliers : choisissez 3 créneaux dans l’agenda, ou proposez vos dates.' : 'Cycle retiré.');
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var erreurs = [], resume = document.getElementById('form-erreurs');
      resume.innerHTML = ''; resume.hidden = true;
      Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid]'), function (n) { n.removeAttribute('aria-invalid'); });
      function verifier(id, ok, message) { var n = form.querySelector('#' + id); if (!ok) { erreurs.push([n, message]); n.setAttribute('aria-invalid', 'true'); } }
      var v = function (id) { return (form.querySelector('#' + id).value || '').trim(); };
      var themes = Array.prototype.map.call(form.querySelectorAll('input[name=theme]:checked'), function (n) { return n.value; });
      if (form.querySelector('#d-cycle') && form.querySelector('#d-cycle').checked) themes = ['arnaques', 'chutes', 'ia'];
      verifier('d-structure', v('d-structure'), 'Indiquez le nom de votre structure.');
      verifier('d-type', v('d-type'), 'Choisissez le type de structure.');
      verifier('d-contact', v('d-contact'), 'Indiquez le nom de la personne à contacter.');
      verifier('d-email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('d-email')), 'Indiquez une adresse e-mail valide, par exemple nom@mairie.fr.');
      if (!themes.length) { var t0 = form.querySelector('input[name=theme]'); erreurs.push([t0, 'Choisissez au moins un atelier.']); }
      var cycle = form.querySelector('#d-cycle') && form.querySelector('#d-cycle').checked;
      if (!communeValide(v('d-commune'))) verifier('d-commune', false, v('d-commune') ? 'Nous intervenons seulement dans le Val-d’Oise (95) : choisissez votre commune dans la liste.' : 'Indiquez la commune.');
      var cpLieu = (v('d-lieu').match(/\b(\d{5})\b/) || [])[1];
      if (cpLieu && cpLieu.slice(0, 2) !== '95') verifier('d-lieu', false, 'Cette adresse est hors du Val-d’Oise (' + cpLieu + ') : indiquez l’adresse où aura lieu l’atelier, dans votre établissement. Votre navigateur a peut-être rempli une autre adresse tout seul.');
      if (!choisis.length && !v('d-dates')) verifier('d-dates', false, 'Choisissez un ou plusieurs créneaux dans l’agenda, ou proposez des dates.');
      else if (cycle && choisis.length && choisis.length < 3 && !v('d-dates')) verifier('d-dates', false, 'Pour un cycle de 3 ateliers, choisissez 3 créneaux, ou proposez d’autres dates.');
      verifier('d-accord', form.querySelector('#d-accord').checked, 'Cochez la case pour accepter que nous gardions vos coordonnées pour organiser l’atelier.');
      if (erreurs.length) {
        resume.hidden = false;
        resume.appendChild(el('p', { class: 'verdict', text: erreurs.length > 1 ? 'Il manque ' + erreurs.length + ' informations :' : 'Il manque une information :' }));
        var ul = el('ul');
        erreurs.forEach(function (e) { ul.appendChild(el('li', null, [el('a', { href: '#' + e[0].id, text: e[1], onclick: function (x) { x.preventDefault(); focus(e[0]); } })])); });
        resume.appendChild(ul); focus(resume);
        lire([erreurs.length > 1 ? 'Il manque des informations.' : 'Il manque une information.'].concat(erreurs.map(function (e) { return e[1]; })));
        return;
      }
      var bouton = form.querySelector('button[type=submit]');
      bouton.disabled = true; bouton.textContent = 'Envoi en cours…';
      appeler({ action: 'demande', structure: v('d-structure'), type: v('d-type'), commune: v('d-commune'), contact: v('d-contact'), email: v('d-email'),
        telephone: v('d-tel'), themes: themes, cycle: cycle, creneaux: choisis.slice(), dates: v('d-dates'), participants: v('d-participants'), lieu: v('d-lieu'),
        equipement: Array.prototype.map.call(form.querySelectorAll('input[name=equipement]:checked'), function (n) { return n.value; }).join(', '),
        message: v('d-message'), accord: true, site: v('d-site'), t: Date.now() - debutForm })
        .then(function (r) {
          if (!r.ok) throw r;
          var ok = el('div', { class: 'retour bon', tabindex: '-1' }, [
            el('p', { class: 'verdict', text: '✔ Merci, votre demande est bien envoyée !' }),
            el('p', { text: 'Votre numéro de demande : ' + r.ref + '. Vous allez recevoir un e-mail de confirmation. Un volontaire vous recontacte au plus vite, par e-mail ou par téléphone.' }),
            el('p', { text: 'Pour préparer l’atelier, vous pouvez déjà regarder les diaporamas et les jeux avec vos participants.' }),
            el('p', null, [el('a', { class: 'btn', href: 'diaporamas.html', text: 'Voir les diaporamas' }), ' ', el('a', { class: 'btn', href: 'index.html', text: 'Voir les jeux' })])
          ]);
          form.replaceWith(ok); focus(ok);
          lire(['Merci, votre demande est bien envoyée !', 'Vous allez recevoir un e-mail de confirmation. Un volontaire vous recontacte au plus vite, par e-mail ou par téléphone.']);
        })
        .catch(function (r) {
          bouton.disabled = false; bouton.textContent = 'Envoyer ma demande';
          var msg = r && r.erreur === 'zone' ? 'Nous intervenons seulement dans le Val-d’Oise (95) : choisissez votre commune dans la liste.' : r && r.erreur === 'trop' ? 'Beaucoup de demandes ont été envoyées : réessayez un peu plus tard.'
            : r && r.erreur === 'champs' ? 'Certaines informations manquent. Vérifiez le formulaire.'
            : 'La demande n’a pas pu être envoyée. Vérifiez la connexion internet et réessayez.';
          resume.hidden = false; resume.innerHTML = ''; resume.appendChild(el('p', { class: 'verdict', text: msg })); focus(resume);
          lire([msg]);
        });
    });
  }

  /* =========================================================== Prochains ateliers (accueil) */
  function prochainsAccueil() {
    var zone = document.getElementById('prochains-ateliers');
    if (!zone || !URL_AGENDA) return;
    charger().then(function (d) {
      var l = (d.ateliers || []).slice(0, 3);
      if (!l.length) return;
      zone.appendChild(el('h2', { text: '📅 Prochains ateliers ouverts à tous' }));
      var ul = el('ul', { class: 'liste-ateliers' });
      l.forEach(function (x) { ul.appendChild(el('li', { class: 'carte-atelier' }, [el('p', { class: 'quand', text: plage(x) }), el('p', { class: 'quoi', text: x.titre }), x.lieu || x.commune ? el('p', { class: 'ou', text: '📍 ' + (x.lieu || x.commune) }) : null])); });
      zone.appendChild(ul);
      zone.appendChild(el('p', null, [el('a', { href: 'agenda.html', text: 'Voir tout l’agenda' })]));
      zone.hidden = false;
    }).catch(function () { /* rien : l’accueil reste utilisable */ });
  }

  /* =========================================================== « Prévenez-moi des nouvelles dates » */
  function formAlerte() {
    var f = document.getElementById('form-alerte');
    if (!f) return;
    if (!URL_AGENDA) { f.hidden = true; return; }
    var debut = Date.now();
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = f.querySelector('#al-email'), commune = f.querySelector('#al-commune'), accord = f.querySelector('#al-accord'), retour = f.querySelector('.retour');
      retour.hidden = false; retour.className = 'retour mauvais';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) { retour.textContent = 'Indiquez une adresse e-mail valide.'; focus(email); return; }
      if (commune.value.trim() && !communeValide(commune.value)) { retour.textContent = 'Nous intervenons seulement dans le Val-d’Oise : choisissez la commune dans la liste, ou laissez vide.'; focus(commune); return; }
      if (!accord.checked) { retour.textContent = 'Cochez la case pour que nous puissions vous écrire.'; focus(accord); return; }
      var b = f.querySelector('button[type=submit]'); b.disabled = true;
      appeler({ action: 'alerte', email: email.value.trim(), commune: commune.value.trim(), accord: true, site: f.querySelector('#al-site').value, t: Date.now() - debut })
        .then(function (r) {
          if (!r.ok) throw r;
          var ok = el('p', { class: 'retour bon', tabindex: '-1', text: '✔ C’est noté : nous vous écrirons une seule fois, dès que de nouvelles dates seront ouvertes.' });
          f.replaceWith(ok); focus(ok);
        })
        .catch(function (r) { b.disabled = false; retour.textContent = r && r.erreur === 'zone' ? 'Nous intervenons seulement dans le Val-d’Oise.' : 'L’inscription n’a pas pu être enregistrée. Réessayez plus tard.'; focus(retour); });
    });
  }

  /* =========================================================== Chiffres en direct (page « Organiser un atelier ») */
  function chiffresOrganiser() {
    var zone = document.getElementById('chiffres-direct');
    if (!zone || !URL_AGENDA) return;
    charger().then(function (d) {
      var c = d.chiffres || {}, libres = (d.dispos || []).filter(function (x) { return x.statut === 'libre'; }).length, tuiles = [];
      function n(x) { return new Intl.NumberFormat('fr-FR').format(x); }
      // Chaque chiffre n’apparaît que s’il est parlant : pas de « 0 atelier ».
      if (c.ateliers > 0) tuiles.push([n(c.ateliers), c.ateliers > 1 ? 'ateliers animés' : 'atelier animé']);
      if (c.participants > 0) tuiles.push([n(c.participants), c.participants > 1 ? 'participants' : 'participant']);
      if (c.communes > 1) tuiles.push([n(c.communes), 'communes du Val-d’Oise']);
      if (c.note) tuiles.push([String(c.note).replace('.', ',') + '/5', 'note des partenaires (' + c.avis + ' avis)']);
      if (c.aVenir > 0) tuiles.push([n(c.aVenir), c.aVenir > 1 ? 'ateliers déjà prévus' : 'atelier déjà prévu']);
      if (libres > 0) tuiles.push([n(libres), libres > 1 ? 'créneaux encore libres' : 'créneau encore libre']);
      var tem = document.getElementById('temoignages');
      if (tem && c.temoignages && c.temoignages.length) {
        tem.appendChild(el('h2', { id: 'temoignages-titre', text: '💬 Ils nous ont accueillis' }));
        c.temoignages.forEach(function (t) {
          tem.appendChild(el('figure', { class: 'temoignage' }, [el('blockquote', null, [el('p', { text: '« ' + t.texte + ' »' })]),
            el('figcaption', { text: t.structure + (t.commune && t.structure.indexOf(t.commune) < 0 ? ' (' + t.commune + ')' : '') })]));
        });
        tem.hidden = false;
      }
      if (!tuiles.length) return;
      zone.appendChild(el('h2', { id: 'chiffres-titre', text: '📈 En direct' }));
      zone.appendChild(el('ul', { class: 'chiffres' }, tuiles.map(function (t) { return el('li', null, [el('strong', { text: t[0] }), el('span', { text: t[1] })]); })));
      zone.appendChild(el('p', { class: 'petit', text: 'Chiffres mis à jour automatiquement depuis notre agenda, depuis le début de la mission (octobre 2026).' }));
      zone.hidden = false;
    }).catch(function () { /* rien : la page reste utilisable */ });
  }

  /* =========================================================== Lien personnel du partenaire */
  // Le lien personnel est « page.html#d=<référence>&k=<jeton> » (les bloqueurs de pub retirent parfois « ?ref= »).
  // Les anciens liens « ?ref=…&k=… » marchent encore.
  function parametres() {
    var q = {};
    (location.search.replace(/^\?/, '') + '&' + location.hash.replace(/^#/, '')).split('&').forEach(function (p) {
      var kv = p.split('=');
      if (kv[0]) { try { q[decodeURIComponent(kv[0])] = decodeURIComponent((kv[1] || '').replace(/\+/g, ' ')); } catch (e) { /* lien abîmé */ } }
    });
    q.ref = q.d || q.ref || '';
    return q;
  }
  function liensTelephones(t) {
    var p = el('p', { class: 'choix' });
    String(t || '').replace(/(0\d(?: ?\d\d){4}) \(([^)]+)\)/g, function (m, num, nom) {
      p.appendChild(el('a', { class: 'btn btn-principal', href: 'tel:' + num.replace(/\s/g, ''), text: '📞 ' + nom + ' : ' + num })); p.appendChild(document.createTextNode(' '));
    });
    return p;
  }
  function erreurLien(zone, r) {
    zone.innerHTML = '';
    var m = r && r.erreur === 'incomplet' ? 'Ce lien est incomplet : une partie a été retirée, souvent par un bloqueur de publicité. Rouvrez le lien depuis l’e-mail, ou écrivez-nous à prevuc95@gmail.com.'
      : r && r.erreur === 'lien' ? 'Ce lien n’est pas valide. Utilisez le lien reçu par e-mail (en entier), ou écrivez-nous à prevuc95@gmail.com.'
      : r && r.erreur === 'introuvable' ? 'Cette demande est introuvable : elle a peut-être été effacée. Écrivez-nous à prevuc95@gmail.com.'
      : r && r.erreur === 'trop' ? 'Trop d’essais : réessayez dans une heure.' : 'Impossible de charger votre demande. Vérifiez la connexion internet, puis rechargez la page.';
    var b = el('p', { class: 'retour mauvais', role: 'alert', text: m }); zone.appendChild(b); focus(b);
  }

  function pageGerer() {
    var zone = document.getElementById('gerer');
    if (!zone) return;
    var q = parametres();
    if (!URL_AGENDA) { horsService(zone); return; }
    if (!q.ref || !q.k) { erreurLien(zone, { erreur: q.k ? 'incomplet' : 'lien' }); return; }
    function envoyer(d) { d.ref = q.ref; d.k = q.k; return appeler(d).then(function (r) { if (!r.ok) throw r; return r; }); }
    function charge(message) {
      zone.innerHTML = ''; zone.appendChild(el('p', { class: 'chargement', text: 'Chargement de votre demande…' }));
      envoyer({ action: 'p-etat' }).then(function (d) { dessiner(d, message); }).catch(function (r) { erreurLien(zone, r); });
    }
    function dessiner(d, message) {
      zone.innerHTML = '';
      if (message) { var ok = el('p', { class: 'retour bon', role: 'status', text: '✔ ' + message }); zone.appendChild(ok); }
      zone.appendChild(el('h2', { text: d.structure + ' – demande ' + d.ref }));
      if (['Annulée', 'Refusée'].indexOf(d.statut) >= 0) {
        zone.appendChild(el('p', { text: d.statut === 'Annulée' ? 'Cette demande est annulée.' : 'Nous n’avons pas pu donner suite à cette demande.' }));
        zone.appendChild(el('p', null, [el('a', { class: 'btn btn-principal', href: 'agenda.html', text: '📅 Faire une nouvelle demande' })]));
        if (message) focus(zone.firstChild); return;
      }
      if (!d.ateliers.length) {
        zone.appendChild(el('p', { text: 'Votre demande est bien reçue (' + (d.souhaits || 'atelier') + '). Un volontaire vous recontacte au plus vite pour caler la date.' }));
        if (d.creneaux.length) { zone.appendChild(el('p', { text: 'Les créneaux que vous avez choisis sont réservés pour vous en attendant :' })); zone.appendChild(el('ul', null, d.creneaux.map(function (c) { return el('li', { text: plage(c) }); }))); }
        zone.appendChild(formAnnuler(null, 'Annuler ma demande'));
        if (message) focus(zone.firstChild); return;
      }
      var ul = el('ul', { class: 'liste-ateliers' });
      d.ateliers.forEach(function (a) {
        var li = el('li', { class: 'carte-atelier' }, [el('p', { class: 'quand', text: plage(a) }), el('p', { class: 'quoi', text: a.titre }), a.lieu ? el('p', { class: 'ou', text: '📍 ' + a.lieu }) : null]);
        if (a.passe) li.appendChild(el('p', { text: '✔ Atelier passé. Merci pour votre accueil !' }));
        else if (a.modifiable) {
          li.appendChild(el('p', { class: 'petit', text: 'Modifiable en ligne jusqu’au ' + a.limite + '.' }));
          var actions = el('p', { class: 'choix' });
          if (a.reportable) actions.appendChild(el('button', { class: 'btn btn-principal', type: 'button', text: '📅 Changer de date', onclick: function () { actions.replaceWith(formReporter(a, d)); } }));
          else li.appendChild(el('p', { class: 'petit', text: 'Cet atelier a déjà été reporté une fois : pour une autre date, appelez-nous.' }));
          actions.appendChild(document.createTextNode(' '));
          actions.appendChild(el('button', { class: 'btn', type: 'button', text: 'Annuler cet atelier', onclick: function () { actions.replaceWith(formAnnuler(a, 'Annuler cet atelier')); } }));
          li.appendChild(actions);
        } else {
          li.appendChild(el('p', { class: 'retour info', text: 'L’atelier est dans moins de ' + d.delaiModif + ' jours : les participants sont déjà invités. Pour tout changement, appelez-nous :' }));
          li.appendChild(liensTelephones(d.telephones));
        }
        if (!a.passe) li.appendChild(ajouterAgenda(a, 'Atelier Unis-Cité : ' + a.titre, a.lieu));
        ul.appendChild(li);
      });
      zone.appendChild(ul);
      if (d.ateliers.some(function (a) { return a.passe; }))
        zone.appendChild(el('p', null, [el('a', { class: 'btn btn-principal', href: 'agenda.html#reprise=' + encodeURIComponent(q.ref) + '&k=' + encodeURIComponent(q.k), text: '📅 Redemander un atelier (coordonnées déjà remplies)' })]));
      zone.appendChild(el('h2', { text: 'Une question ?' }));
      zone.appendChild(el('p', { text: 'Répondez à notre e-mail, écrivez à prevuc95@gmail.com, ou appelez-nous :' }));
      zone.appendChild(liensTelephones(d.telephones));
      if (message) focus(zone.firstChild);
    }
    function formAnnuler(a, titre) {
      var f = el('form', { class: 'form-agenda', novalidate: true });
      var id = 'an-' + (a ? a.id.replace(/[^\w]/g, '') : 'demande');
      f.appendChild(el('h3', { text: titre + (a ? ' du ' + plage(a) : '') }));
      var sMotif = el('select', null, ['', 'Empêchement de notre structure', 'Pas assez de participants', 'Salle indisponible', 'Nous avons trouvé une autre solution', 'Autre'].map(function (t) { return el('option', { value: t, text: t || 'Choisir…' }); }));
      var tMotif = el('textarea', { rows: '2', maxlength: '400' });
      var cOk = el('input', { type: 'checkbox', id: id + '-ok' });
      f.appendChild(el('p', { class: 'champ' }, [el('label', { for: id + '-m', text: 'Pourquoi ? (facultatif)' }), Object.assign(sMotif, { id: id + '-m' })]));
      f.appendChild(el('p', { class: 'champ' }, [el('label', { for: id + '-t', text: 'Un mot pour nous (facultatif)' }), Object.assign(tMotif, { id: id + '-t' })]));
      f.appendChild(el('p', { class: 'case' }, [cOk, el('label', { for: cOk.id, text: a ? 'Je confirme l’annulation de cet atelier.' : 'Je confirme l’annulation de ma demande.' })]));
      var err = el('p', { class: 'retour mauvais', role: 'alert', hidden: true });
      f.appendChild(err);
      var b = el('button', { class: 'btn btn-principal', type: 'submit', text: 'Confirmer l’annulation' });
      f.appendChild(el('p', { class: 'choix' }, [b, ' ', el('button', { class: 'btn', type: 'button', text: 'Garder ' + (a ? 'l’atelier' : 'ma demande'), onclick: function () { charge(); } })]));
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!cOk.checked) { err.hidden = false; err.textContent = 'Cochez la case pour confirmer.'; focus(cOk); return; }
        b.disabled = true; b.textContent = 'Annulation…';
        envoyer({ action: 'p-annuler', id: a ? a.id : '', motif: [sMotif.value, tMotif.value].filter(String).join(' – ') })
          .then(function () { charge(a ? 'L’atelier est annulé. Vous allez recevoir un e-mail de confirmation.' : 'Votre demande est annulée. Vous allez recevoir un e-mail de confirmation.'); })
          .catch(function (r) {
            b.disabled = false; b.textContent = 'Confirmer l’annulation'; err.hidden = false;
            err.textContent = r && r.erreur === 'tard' ? 'L’atelier est dans moins de 7 jours : appelez-nous pour l’annuler.' : 'L’annulation n’a pas pu être enregistrée. Réessayez, ou appelez-nous.';
            focus(err);
          });
      });
      setTimeout(function () { focus(f.querySelector('h3')); }, 0);
      return f;
    }
    function formReporter(a, d) {
      var f = el('form', { class: 'form-agenda', novalidate: true });
      f.appendChild(el('h3', { text: 'Changer la date de l’atelier du ' + plage(a) }));
      var duree = new Date(a.fin) - new Date(a.debut);
      var libres = (d.libres || []).filter(function (x) { return new Date(x.fin) - new Date(x.debut) >= duree; });
      if (!libres.length) {
        f.appendChild(el('p', { text: 'Il n’y a pas de créneau libre dans l’agenda pour le moment. Appelez-nous : nous trouverons une date ensemble.' }));
        f.appendChild(liensTelephones(d.telephones));
        f.appendChild(el('button', { class: 'btn', type: 'button', text: 'Retour', onclick: function () { charge(); } }));
        return f;
      }
      f.appendChild(el('p', { class: 'petit', text: 'Les dates proposées commencent au moins ' + d.delaiResa + ' jours après aujourd’hui, pour vous laisser le temps d’inviter les participants. Un seul report est possible en ligne.' }));
      var fs = el('fieldset', { class: 'groupe-cases' }, [el('legend', { text: 'Nouvelle date' })]);
      libres.forEach(function (x, i) {
        var r = el('input', { type: 'radio', name: 'nouveau', id: 'nv-' + i, value: x.id });
        fs.appendChild(el('p', { class: 'case' }, [r, el('label', { for: r.id, text: plage({ debut: x.debut, fin: new Date(new Date(x.debut).getTime() + duree).toISOString() }) + (x.secteur ? ' (' + x.secteur + ')' : '') })]));
      });
      f.appendChild(fs);
      var tMotif = el('textarea', { rows: '2', maxlength: '400', id: 'nv-motif' });
      f.appendChild(el('p', { class: 'champ' }, [el('label', { for: 'nv-motif', text: 'Pourquoi ce changement ? (facultatif)' }), tMotif]));
      var err = el('p', { class: 'retour mauvais', role: 'alert', hidden: true });
      f.appendChild(err);
      var b = el('button', { class: 'btn btn-principal', type: 'submit', text: 'Confirmer la nouvelle date' });
      f.appendChild(el('p', { class: 'choix' }, [b, ' ', el('button', { class: 'btn', type: 'button', text: 'Garder la date actuelle', onclick: function () { charge(); } })]));
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var choix = f.querySelector('input[name=nouveau]:checked');
        if (!choix) { err.hidden = false; err.textContent = 'Choisissez une nouvelle date.'; focus(fs.querySelector('input')); return; }
        b.disabled = true; b.textContent = 'Enregistrement…';
        envoyer({ action: 'p-reporter', id: a.id, creneau: choix.value, motif: tMotif.value })
          .then(function () { charge('C’est noté : nouvelle date enregistrée. Vous allez recevoir un e-mail avec la nouvelle affiche.'); })
          .catch(function (r) {
            b.disabled = false; b.textContent = 'Confirmer la nouvelle date'; err.hidden = false;
            err.textContent = r && r.erreur === 'pris' ? 'Ce créneau vient d’être pris : choisissez-en un autre.' : r && r.erreur === 'tard' ? 'L’atelier est dans moins de 7 jours : appelez-nous.'
              : r && r.erreur === 'reports' ? 'Cet atelier a déjà été reporté : appelez-nous.' : 'Le changement n’a pas pu être enregistré. Réessayez, ou appelez-nous.';
            focus(err);
          });
      });
      setTimeout(function () { focus(f.querySelector('h3')); }, 0);
      return f;
    }
    charge();
  }

  function pageAvis() {
    var zone = document.getElementById('avis');
    if (!zone) return;
    var q = parametres();
    if (!URL_AGENDA) { horsService(zone); return; }
    if (!q.ref || !q.k) { erreurLien(zone, { erreur: q.k ? 'incomplet' : 'lien' }); return; }
    appeler({ action: 'avis', lire: true, ref: q.ref, k: q.k }).then(function (r) {
      if (!r.ok) throw r;
      zone.innerHTML = '';
      var f = el('form', { class: 'question form-agenda', novalidate: true });
      f.appendChild(el('p', { text: 'Atelier accueilli par : ' + r.structure + '. Merci de prendre une minute pour nous répondre.' }));
      function groupe(nom, legende, options) {
        var fs = el('fieldset', { class: 'groupe-cases groupe-avis' }, [el('legend', { text: legende })]);
        options.forEach(function (o, i) {
          var r2 = el('input', { type: 'radio', name: nom, id: nom + '-' + i, value: o[0] });
          fs.appendChild(el('p', { class: 'case' }, [r2, el('label', { for: r2.id, text: o[1] })]));
        });
        return fs;
      }
      f.appendChild(groupe('note', 'Dans l’ensemble, l’atelier vous a plu ? *', [['5', '😀 5 – Très bien'], ['4', '🙂 4 – Bien'], ['3', '😐 3 – Moyen'], ['2', '🙁 2 – Pas très bien'], ['1', '😞 1 – Pas du tout']]));
      f.appendChild(groupe('aime', 'Les participants ont-ils aimé ?', [['Beaucoup', 'Beaucoup'], ['Un peu', 'Un peu'], ['Pas vraiment', 'Pas vraiment']]));
      f.appendChild(groupe('revenir', 'Souhaitez-vous un autre atelier ?', [['Oui', 'Oui'], ['Peut-être', 'Peut-être'], ['Non', 'Non']]));
      var t = el('textarea', { id: 'av-com', rows: '4', maxlength: '1000', placeholder: 'Ce qui a plu, ce qui pourrait être mieux…' });
      f.appendChild(el('p', { class: 'champ' }, [el('label', { for: 'av-com', text: 'Un commentaire ? (facultatif)' }), t]));
      var c = el('input', { type: 'checkbox', id: 'av-citer' });
      f.appendChild(el('p', { class: 'case' }, [c, el('label', { for: 'av-citer', text: 'Vous acceptez que nous citions votre commentaire, avec le nom de votre structure, pour présenter nos ateliers.' })]));
      var err = el('p', { class: 'retour mauvais', role: 'alert', hidden: true });
      f.appendChild(err);
      var b = el('button', { class: 'btn btn-principal', type: 'submit', text: 'Envoyer mon avis' });
      f.appendChild(b);
      function val(n) { var x = f.querySelector('input[name=' + n + ']:checked'); return x ? x.value : ''; }
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!val('note')) { err.hidden = false; err.textContent = 'Choisissez une réponse à la première question.'; focus(f.querySelector('input[name=note]')); return; }
        b.disabled = true; b.textContent = 'Envoi…';
        appeler({ action: 'avis', ref: q.ref, k: q.k, note: val('note'), aime: val('aime'), revenir: val('revenir'), commentaire: t.value, citer: c.checked })
          .then(function (r2) {
            if (!r2.ok) throw r2;
            var ok = el('div', { class: 'retour bon', tabindex: '-1' }, [el('p', { class: 'verdict', text: '✔ Merci pour votre avis !' }),
              el('p', { text: val('revenir') === 'Oui' ? 'Vous souhaitez un autre atelier : nous vous recontactons très vite. Vous pouvez aussi choisir une date dans notre agenda.' : 'Il nous aide à améliorer les ateliers.' }),
              el('p', null, [el('a', { class: 'btn', href: 'agenda.html', text: '📅 Voir l’agenda' })])]);
            f.replaceWith(ok); focus(ok); lire(['Merci pour votre avis !']);
          })
          .catch(function () { b.disabled = false; b.textContent = 'Envoyer mon avis'; err.hidden = false; err.textContent = 'L’envoi a échoué. Vérifiez la connexion internet et réessayez.'; focus(err); });
      });
      zone.appendChild(f);
    }).catch(function (r) { erreurLien(zone, r); });
  }

  // Outils partagés avec l’espace volontaires (volontaires.js, chargé seulement sur sa page).
  window.Agenda = { el: el, appeler: appeler, plage: plage, cleJour: cleJour, annonce: annonce, normaliser: normaliser, horsService: horsService,
    enMinutes: enMinutes, versHeure: versHeure, hLisible: hLisible, horairesInvalides: horairesInvalides, ajouterAgenda: ajouterAgenda,
    URL_AGENDA: URL_AGENDA, THEMES: THEMES, DUREES: DUREES, OUVERTURE: OUVERTURE, FERMETURE: FERMETURE, STATUTS_P: STATUTS_P };

  document.addEventListener('DOMContentLoaded', function () {
    pagePublique();
    formAlerte();
    prochainsAccueil();
    chiffresOrganiser();
    pageGerer();
    pageAvis();
  });
})();
