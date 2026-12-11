/* © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE).
   Agenda des ateliers : créneaux disponibles, demande d’atelier (page publique) et espace volontaires. */
(function () {
  'use strict';
  var URL_AGENDA = window.AGENDA_URL || '';
  var THEMES = window.AGENDA_THEMES || {};
  var DUREES = window.AGENDA_DUREES || {};
  var OUVERTURE = '10:00', FERMETURE = '17:00';
  var STATUTS_P = ['À contacter', 'Contacté', 'Intéressé', 'Atelier demandé', 'Pas intéressé', 'Sans réponse'];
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
  function normaliser(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'\-]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase().replace(/^(st|ste) /, function (m) { return m === 'st ' ? 'saint ' : 'sainte '; }); }
  function communeValide(t) { var n = normaliser(t).replace(/ \d{5}$/, '').replace(/^\d{5} /, ''); return (window.COMMUNES_95 || []).some(function (c) { return normaliser(c) === n; }); }
  function lienGoogle(o, titre, lieu) {
    function z(d) { return new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''); }
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(titre) + '&dates=' + z(o.debut) + '/' + z(o.fin) +
      '&ctz=Europe/Paris' + (lieu ? '&location=' + encodeURIComponent(lieu) : '') + '&details=' + encodeURIComponent('Atelier de prévention seniors – Unis-Cité Val-d’Oise. https://uc95.github.io/jeux-prevention/');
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
          el('a', { class: 'btn', href: lienGoogle(x, 'Atelier Unis-Cité : ' + x.titre, x.lieu || x.commune), target: '_blank', rel: 'noopener', text: '➕ Ajouter à mon agenda Google' })
        ]));
      });
      zone.appendChild(ul);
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
      var futurs = d.ateliers.filter(function (a) { return !a.passe; });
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
        ul.appendChild(li);
      });
      zone.appendChild(ul);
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

  /* =========================================================== Espace volontaires */
  function espaceVolontaires() {
    var racine = document.getElementById('espace-volontaires');
    if (!racine) return;
    if (!URL_AGENDA) { horsService(racine); return; }
    var code = '', par = '';
    try { code = sessionStorage.getItem('jp-code-vol') || ''; par = localStorage.getItem('jp-prenom-vol') || ''; } catch (e) { /* rien */ }
    if (code) ouvrir(); else connexion();

    function connexion(message) {
      racine.innerHTML = '';
      var f = el('form', { class: 'question form-agenda', novalidate: true });
      var h = el('h2', { text: '🔒 Entrer dans l’espace volontaires' });
      f.appendChild(h);
      if (message) f.appendChild(el('p', { class: 'retour mauvais', role: 'alert', text: message }));
      f.appendChild(el('p', { text: 'Le code est donné par l’équipe Unis-Cité Val-d’Oise. Il est gardé seulement le temps de cette visite.' }));
      var ic = el('input', { id: 'v-code', type: 'password', autocomplete: 'off', required: true });
      var ip = el('input', { id: 'v-par', type: 'text', autocomplete: 'given-name', value: par });
      f.appendChild(el('p', { class: 'champ' }, [el('label', { for: 'v-code', text: 'Code de l’espace volontaires' }), ic]));
      f.appendChild(el('p', { class: 'champ' }, [el('label', { for: 'v-par', text: 'Votre prénom (facultatif, pour le journal des actions)' }), ip]));
      f.appendChild(el('button', { class: 'btn btn-principal', type: 'submit', text: 'Entrer' }));
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        code = ic.value.trim(); par = ip.value.trim();
        if (!code) { focus(ic); return; }
        try { sessionStorage.setItem('jp-code-vol', code); localStorage.setItem('jp-prenom-vol', par); } catch (x) { /* rien */ }
        ouvrir();
      });
      racine.appendChild(f);
      focus(message ? f.querySelector('[role=alert]') : ic);
    }
    function sortir() { try { sessionStorage.removeItem('jp-code-vol'); } catch (e) { /* rien */ } code = ''; connexion(); }
    function action(d) {
      d.code = code; d.par = par;
      return appeler(d).then(function (r) {
        if (!r.ok && (r.erreur === 'code' || r.erreur === 'bloque')) {
          try { sessionStorage.removeItem('jp-code-vol'); } catch (e) { /* rien */ }
          connexion(r.erreur === 'bloque' ? 'Trop d’essais : l’espace est bloqué pendant 15 minutes.' : 'Code incorrect. Vérifiez-le et réessayez.');
          throw r;
        }
        return r;
      });
    }
    function toast(t) { annonce(t); var z = document.getElementById('v-message'); if (z) { z.textContent = t; z.hidden = false; } }

    function ouvrir(apres) {
      racine.innerHTML = '';
      racine.appendChild(el('p', { class: 'chargement', text: 'Chargement…' }));
      action({ action: 'v-etat' }).then(function (d) {
        if (!d.ok) throw d;
        // Les ateliers proposés viennent du site (window.AGENDA_THEMES) : un atelier retiré du site n’apparaît plus ici.
        tableau(d);
        if (apres) toast(apres);
      }).catch(function (r) { if (!r || (r.erreur !== 'code' && r.erreur !== 'bloque')) { racine.innerHTML = ''; racine.appendChild(el('p', { class: 'retour mauvais', text: 'Impossible de charger l’agenda. Vérifiez la connexion, puis rechargez la page.' })); } });
    }

    function tableau(d) {
      racine.innerHTML = '';
      var barre = el('div', { class: 'v-barre' }, [
        el('a', { class: 'btn', href: d.liens.agenda, target: '_blank', rel: 'noopener', text: '📅 Ouvrir dans Google Agenda' }),
        el('a', { class: 'btn', href: d.liens.feuille, target: '_blank', rel: 'noopener', text: '📊 Fichier des demandes' }),
        el('button', { class: 'btn', type: 'button', text: '↻ Actualiser', onclick: function () { ouvrir(); } }),
        el('button', { class: 'btn', type: 'button', text: '🚪 Se déconnecter', onclick: sortir })
      ]);
      racine.appendChild(barre);
      racine.appendChild(el('p', { id: 'v-message', class: 'retour bon', role: 'status', hidden: true }));
      var nouvelles = d.demandes.filter(function (x) { return x.Statut === 'Nouvelle' || x.Statut === 'En discussion'; });
      var onglets = [['demandes', '📨 Demandes (' + nouvelles.length + ')'], ['dispos', '🟢 Mes disponibilités'], ['ateliers', '🎤 Ateliers'], ['prospection', '📣 Prospection'], ['outils', '🧰 Outils']];
      var liste = el('div', { class: 'v-onglets', role: 'tablist', 'aria-label': 'Espace volontaires' });
      var panneaux = {};
      onglets.forEach(function (o, i) {
        var b = el('button', { class: 'v-onglet', type: 'button', role: 'tab', id: 'tab-' + o[0], 'aria-controls': 'pan-' + o[0], 'aria-selected': i === 0 ? 'true' : 'false', tabindex: i === 0 ? '0' : '-1', text: o[1] });
        b.addEventListener('click', function () { choisir(o[0]); });
        b.addEventListener('keydown', function (e) {
          var k = onglets.map(function (x) { return x[0]; }).indexOf(o[0]);
          if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var n = onglets[(k + (e.key === 'ArrowRight' ? 1 : onglets.length - 1)) % onglets.length][0]; choisir(n); document.getElementById('tab-' + n).focus(); }
        });
        liste.appendChild(b);
        panneaux[o[0]] = el('section', { class: 'v-panneau form-agenda', role: 'tabpanel', id: 'pan-' + o[0], 'aria-labelledby': 'tab-' + o[0], hidden: i !== 0 });
      });
      racine.appendChild(liste);
      Object.keys(panneaux).forEach(function (k) { racine.appendChild(panneaux[k]); });
      var prospectionChargee = false;
      function choisir(n) {
        if (n === 'prospection' && !prospectionChargee) { prospectionChargee = true; panneauProspection(panneaux.prospection); }
        onglets.forEach(function (o) {
          var b = document.getElementById('tab-' + o[0]), on = o[0] === n;
          b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; panneaux[o[0]].hidden = !on;
        });
      }
      panneauDemandes(panneaux.demandes, d);
      panneauDispos(panneaux.dispos, d);
      panneauAteliers(panneaux.ateliers, d);
      panneauOutils(panneaux.outils, d);

    }

    function champ(id, label, input) { input.id = id; return el('p', { class: 'champ' }, [el('label', { for: id, text: label }), input]); }
    function selectThemes(id, val) {
      var s = el('select', { id: id });
      Object.keys(THEMES).forEach(function (k) { s.appendChild(el('option', { value: k, text: THEMES[k] + (DUREES[k] ? ' (environ ' + hLisible(DUREES[k]) + ')' : ''), selected: k === val })); });
      return s;
    }
    function themeDepuisTexte(t) { var k = Object.keys(THEMES).filter(function (x) { return t && t.indexOf(THEMES[x]) >= 0; }); return k[0] || 'arnaques'; }

    function panneauDemandes(p, d) {
      p.appendChild(el('h2', { text: 'Demandes des partenaires' }));
      if (!d.demandes.length) { p.appendChild(el('p', { text: 'Aucune demande pour le moment.' })); return; }
      var filtre = el('select', { id: 'v-filtre' }, [['actives', 'Nouvelles et en discussion'], ['toutes', 'Toutes']].map(function (x) { return el('option', { value: x[0], text: x[1] }); }));
      p.appendChild(champ('v-filtre', 'Afficher', filtre));
      var zone = el('div'); p.appendChild(zone);
      function afficher() {
        zone.innerHTML = '';
        d.demandes.filter(function (x) { return filtre.value === 'toutes' || x.Statut === 'Nouvelle' || x.Statut === 'En discussion'; }).forEach(function (x) { zone.appendChild(carteDemande(x, d)); });
        if (!zone.children.length) zone.appendChild(el('p', { text: 'Aucune demande à traiter. 🎉' }));
      }
      filtre.addEventListener('change', afficher);
      afficher();
    }

    function carteDemande(x, d) {
      var c = el('article', { class: 'question v-demande statut-' + x.Statut.toLowerCase().replace(/\s/g, '-') });
      c.appendChild(el('h3', { text: x.Structure + ' – ' + x.Commune }));
      var dl = el('dl', { class: 'v-infos' });
      [['Référence', x['Référence'] + ' (reçue le ' + x['Reçue le'] + ')'], ['Statut', x.Statut], ['Type', x.Type], ['Contact', x.Contact],
       ['E-mail', x['E-mail']], ['Téléphone', x['Téléphone']], ['Ateliers', x['Ateliers souhaités']], ['Créneau demandé', x['Créneau demandé']],
       ['Autres dates', x['Autres dates']], ['Participants', x.Participants], ['Lieu', x.Lieu], ['Équipement', x['Équipement']], ['Message', x.Message],
       ['Atelier prévu le', x['Atelier prévu le']], ['Suivi', x.Suivi]].forEach(function (k) {
        if (!k[1]) return;
        var dd = el('dd');
        if (k[0] === 'E-mail') dd.appendChild(el('a', { href: 'mailto:' + k[1], text: k[1] }));
        else if (k[0] === 'Téléphone') dd.appendChild(el('a', { href: 'tel:' + k[1].replace(/[^\d+]/g, ''), text: k[1] }));
        else dd.textContent = k[1];
        dl.appendChild(el('dt', { text: k[0] })); dl.appendChild(dd);
      });
      c.appendChild(dl);
      if (x.Statut === 'Nouvelle' || x.Statut === 'En discussion') {
        var actions = el('div', { class: 'choix' });
        var bAcc = el('button', { class: 'btn btn-principal', type: 'button', text: '✔ Accepter et mettre à l’agenda' });
        var bDisc = el('button', { class: 'btn', type: 'button', text: '💬 Marquer « en discussion »' });
        var bRef = el('button', { class: 'btn', type: 'button', text: '✖ Refuser' });
        actions.appendChild(bAcc); if (x.Statut === 'Nouvelle') actions.appendChild(bDisc); actions.appendChild(bRef);
        c.appendChild(actions);
        bDisc.addEventListener('click', function () { action({ action: 'v-statut', ref: x['Référence'], statut: 'En discussion' }).then(function () { ouvrir('Demande marquée « en discussion ».'); }); });
        bRef.addEventListener('click', function () {
          if (!window.confirm('Refuser la demande de ' + x.Structure + ' ? Pensez à prévenir le contact par e-mail ou par téléphone.')) return;
          action({ action: 'v-statut', ref: x['Référence'], statut: 'Refusée' }).then(function () { ouvrir('Demande refusée. Le créneau est de nouveau libre.'); });
        });
        bAcc.addEventListener('click', function () { actions.replaceWith(formAccepter(x, d)); });
      }
      return c;
    }

    function formAccepter(x, d) {
      var R = x['Référence'];
      var f = el('form', { class: 'form-agenda v-accepter', novalidate: true });
      var demandes = d.dispos.filter(function (o) { return o.demande === R; });
      var cycle = /^Cycle/.test(x['Ateliers souhaités'] || '');
      var themesDemandes = Object.keys(THEMES).filter(function (k) { return (x['Ateliers souhaités'] || '').indexOf(THEMES[k]) >= 0; });
      if (!themesDemandes.length) themesDemandes = ['arnaques'];
      f.appendChild(el('h4', { text: 'Mettre à l’agenda' }));
      f.appendChild(el('p', { class: 'petit', text: 'Cochez les séances à garder, choisissez l’atelier de chacune. Les créneaux non gardés redeviennent libres.' }));
      var lignes = [];
      function ligneSeance(dispo, k) {
        var id = R + '-' + k;
        var cGarde = el('input', { type: 'checkbox', id: 's-g-' + id, checked: true });
        var sTheme = selectThemes('s-t-' + id, themesDemandes[k % themesDemandes.length]);
        var iDate = el('input', { type: 'date' }), iDeb = el('input', { type: 'time', value: '14:00', min: OUVERTURE, max: FERMETURE }), iFin = el('input', { type: 'time', value: '16:00', min: OUVERTURE, max: FERMETURE });
        function caler() { var dd = DUREES[sTheme.value] || 90; iFin.value = versHeure(Math.min(enMinutes(iDeb.value) + dd, 24 * 60 - 1)); }
        sTheme.addEventListener('change', caler); iDeb.addEventListener('change', caler); caler();
        var bloc = el('fieldset', { class: 'seance' }, [el('legend', { text: dispo ? 'Séance ' + (k + 1) + ' : ' + plage(dispo) : 'Séance ' + (k + 1) + ' (autre date)' })]);
        if (dispo) bloc.appendChild(el('p', { class: 'case' }, [cGarde, el('label', { for: cGarde.id, text: 'Garder ce créneau' })]));
        bloc.appendChild(champ('s-t-' + id, 'Atelier', sTheme));
        if (!dispo) {
          bloc.appendChild(champ('s-d-' + id, 'Date', iDate));
          bloc.appendChild(el('div', { class: 'champs-ligne' }, [champ('s-a-' + id, 'Début', iDeb), champ('s-b-' + id, 'Fin', iFin)]));
          bloc.appendChild(el('button', { class: 'btn', type: 'button', text: 'Retirer cette séance', onclick: function () { bloc.remove(); lignes = lignes.filter(function (l) { return l.bloc !== bloc; }); } }));
        }
        lignes.push({ bloc: bloc, dispo: dispo, garde: cGarde, theme: sTheme, date: iDate, deb: iDeb, fin: iFin });
        return bloc;
      }
      var zoneSeances = el('div');
      demandes.forEach(function (o, k) { zoneSeances.appendChild(ligneSeance(o, k)); });
      if (!demandes.length) zoneSeances.appendChild(ligneSeance(null, 0));
      f.appendChild(zoneSeances);
      f.appendChild(el('p', null, [el('button', { class: 'btn', type: 'button', text: '➕ Ajouter une séance à une autre date', onclick: function () { var b = ligneSeance(null, lignes.length); zoneSeances.appendChild(b); focus(b.querySelector('select')); } })]));
      if (cycle) f.insertBefore(el('p', { class: 'retour info', text: 'Demande de cycle (arnaques, chutes, IA) : une séance par atelier.' }), zoneSeances);
      var iLieu = el('input', { type: 'text', value: x.Lieu || '' });
      f.appendChild(champ('a-lieu-' + R, 'Lieu (adresse)', iLieu));
      var cKit = el('input', { type: 'checkbox', id: 'a-kit-' + R, checked: true });
      var cPub = el('input', { type: 'checkbox', id: 'a-pub-' + R });
      var cInv = el('input', { type: 'checkbox', id: 'a-inv-' + R });
      f.appendChild(el('p', { class: 'case' }, [cKit, el('label', { for: cKit.id, text: 'Envoyer la confirmation à ' + x['E-mail'] + ', avec l’affiche personnalisée, le texte d’invitation et la liste du matériel (conseillé)' })]));
      f.appendChild(el('p', { class: 'case' }, [cInv, el('label', { for: cInv.id, text: 'Envoyer aussi une invitation Google Agenda' })]));
      f.appendChild(el('p', { class: 'case' }, [cPub, el('label', { for: cPub.id, text: 'Atelier ouvert à tous : l’annoncer sur la page publique « Agenda » (date, commune et lieu)' })]));
      f.appendChild(el('div', { class: 'choix' }, [el('button', { class: 'btn btn-principal', type: 'submit', text: 'Confirmer' }), el('button', { class: 'btn', type: 'button', text: 'Annuler', onclick: function () { ouvrir(); } })]));
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var seances = [];
        for (var i = 0; i < lignes.length; i++) {
          var l = lignes[i];
          if (l.dispo) {
            if (!l.garde.checked) continue;
            var dur = (new Date(l.dispo.fin) - new Date(l.dispo.debut)) / 60000;
            if (DUREES[l.theme.value] && dur < DUREES[l.theme.value]) { toast('Le créneau du ' + plage(l.dispo) + ' est plus court que l’atelier « ' + THEMES[l.theme.value] + ' » (environ ' + hLisible(DUREES[l.theme.value]) + ').'); focus(l.theme); return; }
            seances.push({ creneau: l.dispo.id, theme: l.theme.value });
          } else {
            if (!l.date.value) { l.date.setAttribute('aria-invalid', 'true'); toast('Indiquez la date de la séance.'); focus(l.date); return; }
            var pb = horairesInvalides(l.deb.value, l.fin.value, l.theme.value);
            if (pb) { toast(pb); focus(l.deb); return; }
            seances.push({ date: l.date.value, debut: l.deb.value, fin: l.fin.value, theme: l.theme.value });
          }
        }
        if (!seances.length) { toast('Gardez au moins une séance, ou ajoutez une date.'); return; }
        var b = f.querySelector('button[type=submit]'); b.disabled = true; b.textContent = 'Enregistrement…';
        action({ action: 'v-accepter', ref: R, seances: seances, lieu: iLieu.value, commune: x.Commune, public: cPub.checked, inviter: cInv.checked, kit: cKit.checked })
          .then(function (r) { if (!r.ok) throw r; ouvrir((seances.length > 1 ? seances.length + ' ateliers ajoutés' : 'Atelier ajouté') + ' à l’agenda Google.' + (r.kit ? ' Confirmation et affiche envoyées au partenaire.' : '')); })
          .catch(function (r) { b.disabled = false; b.textContent = 'Confirmer'; toast(r && r.erreur === 'horaires' ? 'Une séance sort de 10 h – 17 h.' : 'L’enregistrement a échoué. Vérifiez les dates et les heures.'); });
      });
      setTimeout(function () { focus(f.querySelector('h4')); }, 0);
      return f;
    }

    function panneauDispos(p, d) {
      p.appendChild(el('h2', { text: 'Créneaux où l’équipe peut animer' }));
      p.appendChild(el('p', { text: 'Ces créneaux apparaissent sur la page publique « Agenda » : les partenaires peuvent les demander. Vous pouvez aussi créer dans Google Agenda un événement dont le titre commence par « Disponible ».' }));
      var f = el('form', { class: 'form-agenda', novalidate: true });
      var iDate = el('input', { type: 'date', required: true }), iDeb = el('input', { type: 'time', value: '10:30', min: OUVERTURE, max: FERMETURE }), iFin = el('input', { type: 'time', value: '12:30', min: OUVERTURE, max: FERMETURE });
      var PRESETS = { matin: [['10:30', '12:30']], aprem: [['14:00', '16:00']], journee: [['10:30', '12:30'], ['14:00', '16:00']], autre: null };
      var iPreset = el('select', null, [['journee', 'Matin et après-midi (10 h 30 – 12 h 30 et 14 h – 16 h)'], ['matin', 'Matin (10 h 30 – 12 h 30)'], ['aprem', 'Après-midi (14 h – 16 h)'], ['autre', 'Autre horaire']].map(function (o) { return el('option', { value: o[0], text: o[1] }); }));
      var ligneHeures;
      iPreset.addEventListener('change', function () { ligneHeures.hidden = iPreset.value !== 'autre'; });
      var iRep = el('select', null, [0, 1, 2, 3, 5, 7, 11].map(function (n) { return el('option', { value: String(n), text: n ? 'Pendant ' + (n + 1) + ' semaines (même jour, même heure)' : 'Une seule fois' }); }));
      var iSect = el('input', { type: 'text', placeholder: 'Par exemple : Argenteuil et alentours' });
      f.appendChild(el('h3', { text: 'Ajouter une disponibilité' }));
      f.appendChild(champ('n-date', 'Date', iDate));
      f.appendChild(champ('n-preset', 'Horaires', iPreset));
      ligneHeures = el('div', { class: 'champs-ligne', hidden: true }, [champ('n-deb', 'De', iDeb), champ('n-fin', 'À', iFin)]);
      f.appendChild(ligneHeures);
      f.appendChild(el('p', { class: 'petit', text: 'Les ateliers durent de ' + hLisible(Math.min.apply(null, Object.keys(DUREES).map(function (k) { return DUREES[k]; }).concat([90]))) + ' à ' + hLisible(Math.max.apply(null, Object.keys(DUREES).map(function (k) { return DUREES[k]; }).concat([90]))) + ', jeux compris, et doivent finir avant 17 h. Un créneau de 2 h convient à tous les ateliers.' }));
      f.appendChild(champ('n-rep', 'Répéter', iRep));
      f.appendChild(champ('n-sect', 'Secteur (facultatif, affiché aux partenaires)', iSect));
      f.appendChild(el('button', { class: 'btn btn-principal', type: 'submit', text: 'Ajouter' }));
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!iDate.value) { iDate.setAttribute('aria-invalid', 'true'); focus(iDate); return; }
        var plages = PRESETS[iPreset.value] || [[iDeb.value, iFin.value]];
        for (var k = 0; k < plages.length; k++) { var pb = horairesInvalides(plages[k][0], plages[k][1]); if (pb) { toast(pb); focus(iDeb); return; } }
        var n = Number(iRep.value), creneaux = [];
        for (var w = 0; w <= n; w++) plages.forEach(function (pl) {
          var d0 = new Date(iDate.value + 'T12:00:00Z'); d0.setUTCDate(d0.getUTCDate() + 7 * w);
          creneaux.push({ date: d0.toISOString().slice(0, 10), debut: pl[0], fin: pl[1] });
        });
        action({ action: 'v-dispo', creneaux: creneaux, secteur: iSect.value })
          .then(function (r) { if (!r.ok) throw r; ouvrir((r.crees > 1 ? r.crees + ' créneaux ajoutés.' : r.crees ? 'Créneau ajouté.' : 'Aucun créneau ajouté.') + (r.deja ? ' ' + r.deja + ' existaient déjà.' : '')); })
          .catch(function (r) { toast(r && r.erreur === 'horaires' ? 'Les créneaux doivent être entre 10 h et 17 h.' : 'L’ajout a échoué. Vérifiez la date et les heures.'); });
      });
      p.appendChild(f);
      var futurs = d.dispos.filter(function (x) { return new Date(x.fin) > new Date(); });
      p.appendChild(el('h3', { text: 'Créneaux à venir (' + futurs.length + ')' }));
      var ul = el('ul', { class: 'liste-creneaux' });
      futurs.forEach(function (x) {
        ul.appendChild(el('li', null, [plage(x) + (x.secteur ? ' (' + x.secteur + ')' : '') + (x.statut === 'demande' ? ' – demandé (' + x.demande + ')' : ' – libre') + ' ',
          el('button', { class: 'btn', type: 'button', text: 'Supprimer', 'aria-label': 'Supprimer le créneau du ' + plage(x), onclick: function () {
            if (!window.confirm('Supprimer le créneau du ' + plage(x) + ' ?')) return;
            action({ action: 'v-supprimer', id: x.id }).then(function () { ouvrir('Créneau supprimé.'); });
          } })]));
      });
      if (!futurs.length) ul.appendChild(el('li', { text: 'Aucun créneau à venir.' }));
      p.appendChild(ul);
    }

    function panneauAteliers(p, d) {
      var passes = d.ateliers.filter(function (x) { return new Date(x.fin) <= new Date(); }).reverse();
      if (passes.length) {
        p.appendChild(el('h2', { text: 'Ateliers passés : envoyer le bilan' }));
        p.appendChild(el('p', { class: 'petit', text: 'Le bilan reprend les questions de départ et d’arrivée du diaporama (votes à main levée), le nombre de participants et votre mot. Il part en PDF au partenaire, depuis prevuc95.' }));
        var ulp = el('ul', { class: 'liste-ateliers' });
        passes.forEach(function (x) {
          var li = el('li', { class: 'carte-atelier' }, [el('p', { class: 'quand', text: plage(x) }), el('p', { class: 'quoi', text: x.titre })]);
          if (x.bilan) li.appendChild(el('p', { text: '✔ Bilan envoyé' }));
          else li.appendChild(el('button', { class: 'btn btn-principal', type: 'button', text: '📊 Préparer le bilan', onclick: function (e) { preparerBilan(x, li, e.target); } }));
          ulp.appendChild(li);
        });
        p.appendChild(ulp);
      }
      p.appendChild(el('h2', { text: 'Ateliers prévus' }));
      var futurs = d.ateliers.filter(function (x) { return new Date(x.fin) > new Date(); });
      var ul = el('ul', { class: 'liste-ateliers' });
      futurs.forEach(function (x) {
        var cb = el('input', { type: 'checkbox', id: 'pub-' + x.id.replace(/[^\w]/g, ''), checked: x.public });
        cb.addEventListener('change', function () { action({ action: 'v-public', id: x.id, public: cb.checked }).then(function () { toast(cb.checked ? 'Atelier annoncé sur la page publique.' : 'Atelier retiré de la page publique.'); }); });
        ul.appendChild(el('li', { class: 'carte-atelier' }, [
          el('p', { class: 'quand', text: plage(x) }), el('p', { class: 'quoi', text: x.titre }), x.lieu ? el('p', { class: 'ou', text: '📍 ' + x.lieu }) : null,
          el('p', { class: 'case' }, [cb, el('label', { for: cb.id, text: 'Annoncé sur la page publique' })]),
          el('p', { class: 'choix' }, [
            el('a', { class: 'btn', href: lienGoogle(x, x.titre, x.lieu), target: '_blank', rel: 'noopener', text: '➕ Dans mon agenda Google' }),
            x.theme && x.theme !== 'autre' && x.theme !== 'numerique' ? el('a', { class: 'btn', href: 'deroule-' + x.theme + '.html', text: '🖨️ Déroulé' }) : null,
            el('button', { class: 'btn', type: 'button', text: 'Annuler l’atelier', onclick: function () {
              if (!window.confirm('Annuler l’atelier du ' + plage(x) + ' ? Il sera supprimé de l’agenda. Pensez à prévenir le partenaire.')) return;
              action({ action: 'v-supprimer', id: x.id, annuler: true }).then(function () { ouvrir('Atelier annulé.'); });
            } })
          ])
        ]));
      });
      if (!futurs.length) ul.appendChild(el('li', { text: 'Aucun atelier prévu pour le moment.' }));
      p.appendChild(ul);
      // Ajouter un atelier sans demande (par exemple, organisé par téléphone).
      var f = el('form', { class: 'form-agenda', novalidate: true });
      f.appendChild(el('h3', { text: 'Ajouter un atelier (sans demande en ligne)' }));
      var iDate = el('input', { type: 'date', required: true }), iDeb = el('input', { type: 'time', value: '14:00', min: OUVERTURE, max: FERMETURE }), iFin = el('input', { type: 'time', value: '16:00', min: OUVERTURE, max: FERMETURE });
      var iStruct = el('input', { type: 'text' }), iCom = el('input', { type: 'text' }), iLieu = el('input', { type: 'text' });
      var sT = selectThemes('w-theme', 'arnaques'); var cPub = el('input', { type: 'checkbox', id: 'w-pub' });
      function caler2() { var dd = DUREES[sT.value] || 90; iFin.value = versHeure(Math.min(enMinutes(iDeb.value) + dd, 24 * 60 - 1)); }
      sT.addEventListener('change', caler2); iDeb.addEventListener('change', caler2); caler2();
      f.appendChild(champ('w-date', 'Date', iDate));
      f.appendChild(el('div', { class: 'champs-ligne' }, [champ('w-deb', 'Début', iDeb), champ('w-fin', 'Fin', iFin)]));
      f.appendChild(champ('w-theme', 'Atelier', sT));
      f.appendChild(champ('w-struct', 'Structure partenaire', iStruct));
      f.appendChild(champ('w-com', 'Commune', iCom));
      f.appendChild(champ('w-lieu', 'Lieu (adresse)', iLieu));
      f.appendChild(el('p', { class: 'case' }, [cPub, el('label', { for: 'w-pub', text: 'Atelier ouvert à tous : l’annoncer sur la page publique' })]));
      f.appendChild(el('button', { class: 'btn btn-principal', type: 'submit', text: 'Ajouter à l’agenda' }));
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!iDate.value) { iDate.setAttribute('aria-invalid', 'true'); focus(iDate); return; }
        var pb2 = horairesInvalides(iDeb.value, iFin.value, sT.value); if (pb2) { toast(pb2); focus(iDeb); return; }
        action({ action: 'v-atelier', date: iDate.value, debut: iDeb.value, fin: iFin.value, theme: sT.value, structure: iStruct.value, commune: iCom.value, lieu: iLieu.value, public: cPub.checked })
          .then(function (r) { if (!r.ok) throw r; ouvrir('Atelier ajouté à l’agenda Google.'); })
          .catch(function () { toast('L’ajout a échoué. Vérifiez la date et les heures.'); });
      });
      p.appendChild(f);
    }

    function preparerBilan(x, li, bouton) {
      bouton.disabled = true; bouton.textContent = 'Lecture des résultats…';
      action({ action: 'v-bilan', id: x.id }).then(function (r) {
        if (!r.ok) throw r;
        bouton.remove();
        var res = r.resultats, pc = function (a) { return a[1] ? Math.round(100 * a[0] / a[1]) + ' %' : '—'; };
        var f = el('form', { class: 'form-agenda', novalidate: true });
        f.appendChild(el('p', { text: 'Questions de départ et d’arrivée : ' + pc(res.avant) + ' de bonnes réponses au début, ' + pc(res.apres) + ' à la fin.' + (res.avant[1] || res.apres[1] ? '' : ' (Pas de votes trouvés pour cet atelier : le bilan sera envoyé sans ces chiffres.)') }));
        var id = 'b-' + x.id.replace(/[^\w]/g, '');
        var iPart = el('input', { type: 'text', inputmode: 'numeric', value: res.participants ? String(res.participants) : '' });
        var iCom = el('textarea', { rows: '3', maxlength: '1200', placeholder: 'Par exemple : groupe très participatif, beaucoup de questions sur les faux conseillers bancaires.' });
        f.appendChild(champ(id + '-p', 'Nombre de participants', iPart));
        var iAv = el('input', { type: 'number', min: '0', max: '100', inputmode: 'numeric' }), iAp = el('input', { type: 'number', min: '0', max: '100', inputmode: 'numeric' });
        if (!res.avant[1] || !res.apres[1]) {   // atelier fait avec la version sans écran : votes comptés sur la feuille de comptage
          f.appendChild(el('p', { class: 'petit', text: 'Version sans écran ? Reportez les pourcentages de la feuille de comptage (bonnes réponses sur le total des mains levées) :' }));
          f.appendChild(el('div', { class: 'champs-ligne' }, [res.avant[1] ? null : champ(id + '-av', 'Bonnes réponses au début (%)', iAv), res.apres[1] ? null : champ(id + '-ap', 'Bonnes réponses à la fin (%)', iAp)]));
        }
        f.appendChild(champ(id + '-c', 'Le mot des volontaires (facultatif)', iCom));
        var b = el('button', { class: 'btn btn-principal', type: 'submit', text: r.contact ? 'Envoyer le bilan à ' + r.contact : 'Envoyer le bilan (à l’équipe : pas de contact partenaire)' });
        f.appendChild(b);
        f.addEventListener('submit', function (e) {
          e.preventDefault(); b.disabled = true; b.textContent = 'Envoi…';
          action({ action: 'v-bilan', id: x.id, envoyer: true, participants: iPart.value, commentaire: iCom.value, avantPct: iAv.value, apresPct: iAp.value })
            .then(function (r2) { if (!r2.ok) throw r2; ouvrir('Bilan envoyé (' + r2.envoye + ').'); })
            .catch(function () { b.disabled = false; b.textContent = 'Réessayer l’envoi'; toast('L’envoi du bilan a échoué.'); });
        });
        li.appendChild(f); focus(f.querySelector('p'));
      }).catch(function () { bouton.disabled = false; bouton.textContent = '📊 Préparer le bilan'; toast('Impossible de lire les résultats.'); });
    }

    // Modèle de premier message aux CCAS et mairies (envoyé un par un, par la personne).
    function mailProspection(x) {
      var sujet = 'Ateliers de prévention gratuits pour vos seniors : arnaques, IA et chutes (Unis-Cité Val-d’Oise)';
      var corps = 'Madame, Monsieur,\n\n' +
        'Nous sommes un groupe de volontaires en service civique, engagés au sein de l’association Unis-Cité Val-d’Oise, à Argenteuil. ' +
        'Nous proposons aux structures du Val-d’Oise des ateliers de prévention et de sensibilisation pour les seniors, gratuits et animés directement dans vos locaux' + (x.Commune ? ', à ' + x.Commune : '') + '.\n\n' +
        'Nos ateliers portent sur trois thèmes essentiels pour leur autonomie et leur sécurité au quotidien :\n' +
        '1. La prévention des arnaques (démarchage abusif, fraudes par téléphone ou sur internet) : repérer les situations à risque et adopter les bons réflexes.\n' +
        '2. L’initiation à l’intelligence artificielle : découvrir ces nouveaux outils de façon ludique, comprendre leur fonctionnement, leur utilité et leurs limites.\n' +
        '3. La prévention des chutes : conseils pratiques, gestes du quotidien et aménagements simples pour préserver l’équilibre et sécuriser son logement.\n\n' +
        'En pratique :\n' +
        '- c’est 100 % gratuit ;\n' +
        '- chaque atelier dure de 1 h 30 à 2 h, pour un groupe de 6 à 15 personnes ;\n' +
        '- des jeux en groupe sur grand écran et des échanges : aucune connaissance en informatique n’est nécessaire ;\n' +
        '- les trois thèmes peuvent aussi former un cycle de 3 ateliers ;\n' +
        '- après l’atelier, nous vous envoyons un bilan (participants, ce que le groupe a retenu).\n\n' +
        'Notre brochure de présentation : https://uc95.github.io/jeux-prevention/diplomes/Brochure-ateliers-Unis-Cite-95.pdf\n' +
        'Nos disponibilités, et la demande d’atelier en 2 minutes : https://uc95.github.io/jeux-prevention/organiser.html\n\n' +
        'Nous serions ravis d’échanger avec vous pour vous présenter le format des séances et envisager leur mise en place dans votre établissement. ' +
        'Vous pouvez nous joindre au 06 12 28 93 14 (Nina), au 06 63 98 62 25 (Virasay), ou en répondant à ce message.\n\n' +
        'Bien cordialement,\n' + (par ? par + '\n' : '') + 'Volontaire en service civique – Unis-Cité Val-d’Oise\n22 rue de la Voie des Bans, 95100 Argenteuil\nprevuc95@gmail.com';
      return { sujet: sujet, corps: corps,
        gmail: 'https://mail.google.com/mail/?authuser=prevuc95@gmail.com&view=cm&fs=1&to=' + encodeURIComponent(x['E-mail']) + '&su=' + encodeURIComponent(sujet) + '&body=' + encodeURIComponent(corps),
        mailto: 'mailto:' + encodeURIComponent(x['E-mail']) + '?subject=' + encodeURIComponent(sujet) + '&body=' + encodeURIComponent(corps) };
    }

    // Relance (une seule) d’une structure contactée sans réponse.
    function mailRelance(x) {
      var sujet = 'Relance : ateliers de prévention gratuits pour vos seniors (Unis-Cité Val-d’Oise)';
      var corps = 'Madame, Monsieur,\n\n' +
        'Je me permets de revenir vers vous au sujet de notre message du ' + (x['Contacté le'] || '').slice(0, 10) + ' : les volontaires en service civique d’Unis-Cité Val-d’Oise proposent des ateliers de prévention gratuits pour les seniors' + (x.Commune ? ' de ' + x.Commune : '') + ', dans vos locaux : arnaques, intelligence artificielle, prévention des chutes.\n\n' +
        'Si le sujet vous intéresse, il suffit de choisir une date dans notre agenda (2 minutes) : https://uc95.github.io/jeux-prevention/agenda.html\n' +
        'Notre brochure : https://uc95.github.io/jeux-prevention/diplomes/Brochure-ateliers-Unis-Cite-95.pdf\n\n' +
        'Vous pouvez aussi nous joindre au 06 12 28 93 14 (Nina) ou au 06 63 98 62 25 (Virasay). Si ce n’est pas le bon moment, pas de souci : nous ne vous relancerons pas.\n\n' +
        'Bien cordialement,\n' + (par ? par + '\n' : '') + 'Volontaire en service civique – Unis-Cité Val-d’Oise\n22 rue de la Voie des Bans, 95100 Argenteuil\nprevuc95@gmail.com';
      return { sujet: sujet, corps: corps,
        gmail: 'https://mail.google.com/mail/?authuser=prevuc95@gmail.com&view=cm&fs=1&to=' + encodeURIComponent(x['E-mail']) + '&su=' + encodeURIComponent(sujet) + '&body=' + encodeURIComponent(corps) };
    }
    function dateFr(t) { var m = String(t || '').match(/^(\d{2})\/(\d{2})\/(\d{4})/); return m ? new Date(m[3] + '-' + m[2] + '-' + m[1] + 'T12:00:00') : null; }
    function etatRelance(x) {   // même règle que le suivi du lundi (agenda.gs) : relancer après 14 jours, une seule fois
      var c = dateFr(x['Contacté le']), r = dateFr(x['Relancé le']);
      if (x.Statut !== 'Contacté' || !c) return '';
      if (!r && (Date.now() - c) / 86400000 >= 14) return 'relancer';
      if (r && (Date.now() - r) / 86400000 >= 21) return 'sans-reponse';
      return '';
    }

    function panneauProspection(p) {
      p.appendChild(el('h2', { text: 'CCAS et mairies du Val-d’Oise' }));
      p.appendChild(el('p', { text: 'Coordonnées publiques (annuaire de Service-public.fr). « Écrire » ouvre un e-mail déjà rédigé dans votre messagerie, avec le lien vers la brochure : relisez-le, adaptez-le, puis envoyez-le vous-même depuis prevuc95. Notez ensuite le statut.' }));
      var zone = el('div', null, [el('p', { class: 'chargement', text: 'Chargement…' })]);
      p.appendChild(zone);
      action({ action: 'v-prospects' }).then(function (r) {
        zone.innerHTML = '';
        var tous = r.prospects || [];
        if (!tous.length) { zone.appendChild(el('p', { text: 'La liste est vide pour le moment.' })); return; }
        var iCherche = el('input', { type: 'search', placeholder: 'Commune ou nom' });
        var nRel = tous.filter(function (x) { return etatRelance(x) === 'relancer'; }).length;
        var sStatut = el('select', null, [['Tous', 'Tous'], ['relancer', '⏰ À relancer (' + nRel + ')']].concat(STATUTS_P.map(function (t) { return [t, t]; })).map(function (t) { return el('option', { value: t[0], text: t[1] }); }));
        var sType = el('select', null, ['Tous', 'CCAS', 'Mairie'].map(function (t) { return el('option', { value: t, text: t }); }));
        zone.appendChild(el('div', { class: 'champs-ligne' }, [champ('pr-q', 'Chercher', iCherche), champ('pr-s', 'Statut', sStatut), champ('pr-t', 'Type', sType)]));
        var compte = el('p', { class: 'petit', 'aria-live': 'polite' });
        var ul = el('ul', { class: 'liste-ateliers' });
        zone.appendChild(compte); zone.appendChild(ul);
        function afficher() {
          var q = normaliser(iCherche.value);
          var l = tous.filter(function (x) {
            return (!q || normaliser(x.Commune + ' ' + x.Nom).indexOf(q) >= 0) && (sStatut.value === 'Tous' || x.Statut === sStatut.value || (sStatut.value === 'relancer' && etatRelance(x) === 'relancer')) && (sType.value === 'Tous' || x.Type === sType.value);
          });
          compte.textContent = l.length + ' structure' + (l.length > 1 ? 's' : '') + (l.length > 60 ? ' (60 premières affichées : affinez la recherche)' : '');
          ul.innerHTML = '';
          l.slice(0, 60).forEach(function (x) {
            var sel = el('select', { 'aria-label': 'Statut de ' + x.Nom }, STATUTS_P.map(function (t) { return el('option', { value: t, text: t, selected: t === x.Statut }); }));
            var er = etatRelance(x);
            sel.addEventListener('change', function () { action({ action: 'v-prospect-maj', ligne: x.ligne, statut: sel.value }).then(function () { x.Statut = sel.value; toast('Statut enregistré : ' + sel.value + '.'); }); });
            ul.appendChild(el('li', { class: 'carte-atelier' }, [
              el('p', { class: 'quoi', text: x.Nom }), el('p', { class: 'petit', text: x.Type + ' – ' + x.Commune + (x.Adresse ? ' – ' + x.Adresse : '') + (x['Contacté le'] ? ' – contacté le ' + x['Contacté le'].slice(0, 10) : '') + (x['Relancé le'] ? ' – relancé le ' + x['Relancé le'].slice(0, 10) : '') }),
              er === 'relancer' ? el('p', { class: 'retour info', text: '⏰ Contacté il y a plus de 14 jours, sans réponse : une relance, une seule.' }) : null,
              er === 'sans-reponse' ? el('p', { class: 'retour info', text: 'Relancé il y a plus de 3 semaines : passez-le en « Sans réponse » (pas de troisième message).' }) : null,
              er === 'relancer' ? el('p', { class: 'choix' }, [
                x['E-mail'] ? el('a', { class: 'btn btn-principal', href: mailRelance(x).gmail, target: '_blank', rel: 'noopener', text: '✉️ Écrire la relance avec Gmail' }) : null, ' ',
                el('button', { class: 'btn', type: 'button', text: x['E-mail'] ? '✔ Relance envoyée' : '✔ Relancé par téléphone', onclick: function () {
                  action({ action: 'v-prospect-maj', ligne: x.ligne, statut: 'Contacté', relance: true }).then(function () { x['Relancé le'] = new Date().toLocaleDateString('fr-FR'); toast('Relance notée pour ' + x.Nom + '.'); afficher(); });
                } })]) : null,
              el('p', { class: 'choix' }, [
                x['E-mail'] && x.Statut === 'À contacter' ? el('a', { class: 'btn btn-principal', href: mailProspection(x).gmail, target: '_blank', rel: 'noopener', text: '✉️ Écrire avec Gmail (prevuc95)' }) : null,
                x['E-mail'] && x.Statut !== 'À contacter' ? el('a', { class: 'btn', href: mailProspection(x).gmail, target: '_blank', rel: 'noopener', text: '✉️ Premier message (Gmail)' }) : null,
                x['E-mail'] ? el('a', { class: 'btn', href: mailProspection(x).mailto, text: 'Autre messagerie' }) : null,
                el('button', { class: 'btn', type: 'button', text: '📋 Copier le message', onclick: function () {
                  var m = mailProspection(x), t = 'Objet : ' + m.sujet + '\n\n' + m.corps;
                  if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { toast('Message copié : collez-le dans votre messagerie.'); }); else window.prompt('Copiez le message :', t);
                } }),
                x['Téléphone'] ? el('a', { class: 'btn', href: 'tel:' + x['Téléphone'].replace(/[^\d+]/g, ''), text: '📞 ' + x['Téléphone'] }) : null,
                x.Site ? el('a', { class: 'btn', href: x.Site, target: '_blank', rel: 'noopener', text: '🌐 Site' }) : null]),
              el('p', null, [sel])
            ]));
          });
        }
        iCherche.addEventListener('input', afficher); sStatut.addEventListener('change', afficher); sType.addEventListener('change', afficher);
        afficher();
      }).catch(function () { zone.innerHTML = ''; zone.appendChild(el('p', { class: 'retour mauvais', text: 'Impossible de charger la liste.' })); });
    }

    function panneauOutils(p, d) {
      p.appendChild(el('h2', { text: 'Outils pour animer' }));
      var ul = el('ul', { class: 'liste-outils' });
      [['atelier.html', '📽️ Mode atelier : projeter les jeux'], ['diaporamas.html', '🖼️ Les diaporamas et le mode présentateur'],
       ['atelier.html#deroules', '🖨️ Les déroulés à imprimer'], ['atelier.html#sans-ecran', '📄 Les versions sans écran (à imprimer, si pas de vidéoprojecteur)'], ['diplomes.html', '🎓 Les diplômes à imprimer'],
       ['diplomes/Affiche-jeux-prevention.pdf', '📄 L’affiche du site (PDF)'], ['organiser.html', '🤝 La page « Organiser un atelier » à envoyer aux partenaires'],
       ['diapo-urgences.html', '🚑 Diaporama « Urgences et maison » (en préparation : pas encore proposé aux partenaires)'], ['deroule-urgences.html', '🖨️ Son déroulé']
      ].forEach(function (x) { ul.appendChild(el('li', null, [el('a', { href: x[0], text: x[1] })])); });
      p.appendChild(ul);
      // Rapport d’activité (fin de mission, bilan pour Unis-Cité ou les financeurs)
      p.appendChild(el('h3', { text: '📈 Rapport d’activité' }));
      p.appendChild(el('p', { text: 'Le bilan de la période : ateliers animés, participants, résultats avant / après, avis des partenaires, prospection et fréquentation du site. Le PDF part sur la boîte prevuc95.' }));
      var fr = el('form', { class: 'form-agenda', novalidate: true });
      var iDu = el('input', { type: 'date', value: '2026-10-01' }), iAu = el('input', { type: 'date', value: cleJour(new Date()) });
      fr.appendChild(el('div', { class: 'champs-ligne' }, [champ('r-du', 'Du', iDu), champ('r-au', 'Au', iAu)]));
      var zr = el('div', { 'aria-live': 'polite' });
      var bVoir = el('button', { class: 'btn btn-principal', type: 'submit', text: 'Voir le résumé' });
      var bPdf = el('button', { class: 'btn', type: 'button', text: '📄 Recevoir le PDF (prevuc95)' });
      fr.appendChild(el('p', { class: 'choix' }, [bVoir, ' ', bPdf]));
      fr.appendChild(zr);
      function rapport(envoyer) {
        zr.innerHTML = ''; zr.appendChild(el('p', { class: 'chargement', text: 'Calcul du rapport…' }));
        return action({ action: 'v-rapport', du: iDu.value, au: iAu.value, envoyer: envoyer }).then(function (r) {
          if (!r.ok) throw r;
          zr.innerHTML = '';
          var pc = function (x) { return x === null || x === undefined ? '—' : x + ' %'; };
          zr.appendChild(el('ul', { class: 'chiffres' }, [[r.ateliers.length, 'ateliers animés'], [r.participants, 'participants'], [r.communes.length, 'communes'], [r.structures.length, 'structures'],
            [pc(r.avant) + ' → ' + pc(r.apres), 'bonnes réponses début → fin'], [r.avis.note === null ? '—' : String(r.avis.note).replace('.', ',') + '/5', r.avis.n + ' avis'], [r.demandes.total, 'demandes reçues'], [r.prospection.contactes, 'structures contactées']]
            .map(function (t) { return el('li', null, [el('strong', { text: String(t[0]) }), el('span', { text: t[1] })]); })));
          if (r.site) zr.appendChild(el('p', { class: 'petit', text: 'Site : ' + r.site.visites + ' pages vues, ' + r.site.parties + ' parties terminées, ' + r.site.votes + ' votes en atelier.' }));
          if (r.envoye) toast('Rapport envoyé en PDF à ' + r.envoye + '.');
        }).catch(function () { zr.innerHTML = ''; zr.appendChild(el('p', { class: 'retour mauvais', text: 'Le rapport n’a pas pu être calculé.' })); });
      }
      fr.addEventListener('submit', function (e) { e.preventDefault(); rapport(false); });
      bPdf.addEventListener('click', function () { bPdf.disabled = true; rapport(true).then(function () { bPdf.disabled = false; }); });
      p.appendChild(fr);
      p.appendChild(el('h3', { text: 'Voir l’agenda dans son propre Google Agenda' }));
      p.appendChild(el('p', { text: 'L’agenda « Ateliers Unis-Cité Val-d’Oise » appartient au compte Unis-Cité. Pour le voir avec votre propre compte Google : sur le compte Unis-Cité, ouvrez Google Agenda, puis Paramètres, l’agenda « Ateliers Unis-Cité Val-d’Oise », « Partager avec des personnes spécifiques » et ajoutez votre adresse. Il apparaît ensuite dans votre Google Agenda, sur ordinateur et sur téléphone.' }));
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    pagePublique();
    prochainsAccueil();
    chiffresOrganiser();
    pageGerer();
    pageAvis();
    espaceVolontaires();
  });
})();
