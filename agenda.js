/* © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE).
   Agenda des ateliers : créneaux disponibles, demande d’atelier (page publique) et espace volontaires. */
(function () {
  'use strict';
  var URL_AGENDA = window.AGENDA_URL || '';
  var THEMES = window.AGENDA_THEMES || {};
  var DUREES = window.AGENDA_DUREES || {};
  var OUVERTURE = '10:00', FERMETURE = '17:00';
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
    var selCreneau = form.querySelector('#d-creneau');
    var dispos = [];
    if (!URL_AGENDA) { horsService(zoneCal); form.querySelector('fieldset').disabled = true; return; }
    zoneCal.setAttribute('aria-busy', 'true');
    zoneCal.appendChild(el('p', { class: 'chargement', text: 'Chargement de l’agenda…' }));
    charger().then(function (d) {
      zoneCal.innerHTML = ''; zoneCal.removeAttribute('aria-busy');
      dispos = (d.dispos || []).filter(function (x) { return x.statut === 'libre'; });
      remplirCreneaux();
      calendrier(zoneCal, d.dispos || []);
      ateliersPublics(zoneAteliers, d.ateliers || []);
      var h = location.hash.match(/creneau=([^&]+)/);
      if (h) choisir(decodeURIComponent(h[1]));
    }).catch(function () {
      zoneCal.innerHTML = ''; zoneCal.removeAttribute('aria-busy');
      zoneCal.appendChild(el('p', { class: 'retour mauvais', text: 'L’agenda n’a pas pu être chargé. Vérifiez la connexion internet, puis rechargez la page. Vous pouvez quand même envoyer une demande avec les dates qui vous conviennent.' }));
    });

    function remplirCreneaux() {
      selCreneau.innerHTML = '';
      selCreneau.appendChild(el('option', { value: '', text: dispos.length ? 'Aucun : je propose mes dates ci-dessous' : 'Pas de créneau libre pour l’instant : je propose mes dates' }));
      dispos.forEach(function (x) { selCreneau.appendChild(el('option', { value: x.id, text: plage(x) + (x.secteur ? ' (' + x.secteur + ')' : '') })); });
    }
    function choisir(id) {
      selCreneau.value = id;
      var cible = document.getElementById('form-demande-titre');
      cible.scrollIntoView({ behavior: 'smooth', block: 'start' });
      focus(selCreneau);
      annonce('Créneau choisi : ' + selCreneau.options[selCreneau.selectedIndex].text + '. Complétez le formulaire.');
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
          ul.appendChild(el('li', null, x.statut === 'libre' ? [txt + ' ', el('button', { class: 'btn btn-principal', type: 'button', text: 'Demander ce créneau', onclick: function () { choisir(x.id); } })]
            : [txt + ' : déjà demandé par une autre structure (en attente).']));
        });
        detail.appendChild(ul);
        focus(h);
      }
      dessiner();
      // Liste simple de tous les créneaux libres (plus facile à lire qu’un calendrier).
      if (dispos.length) {
        var det = el('details', { class: 'tous-creneaux' }, [el('summary', { text: 'Voir la liste de tous les créneaux libres (' + dispos.length + ')' })]);
        var ul = el('ul', { class: 'liste-creneaux' });
        dispos.forEach(function (x) { ul.appendChild(el('li', null, [plage(x) + (x.secteur ? ' (' + x.secteur + ') ' : ' '), el('button', { class: 'btn', type: 'button', text: 'Demander', 'aria-label': 'Demander le créneau du ' + plage(x), onclick: function () { choisir(x.id); } })])); });
        det.appendChild(ul); zone.appendChild(det);
      }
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

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var erreurs = [], resume = document.getElementById('form-erreurs');
      resume.innerHTML = ''; resume.hidden = true;
      Array.prototype.forEach.call(form.querySelectorAll('[aria-invalid]'), function (n) { n.removeAttribute('aria-invalid'); });
      function verifier(id, ok, message) { var n = form.querySelector('#' + id); if (!ok) { erreurs.push([n, message]); n.setAttribute('aria-invalid', 'true'); } }
      var v = function (id) { return (form.querySelector('#' + id).value || '').trim(); };
      var themes = Array.prototype.map.call(form.querySelectorAll('input[name=theme]:checked'), function (n) { return n.value; });
      verifier('d-structure', v('d-structure'), 'Indiquez le nom de votre structure.');
      verifier('d-type', v('d-type'), 'Choisissez le type de structure.');
      verifier('d-commune', v('d-commune'), 'Indiquez la commune.');
      verifier('d-contact', v('d-contact'), 'Indiquez le nom de la personne à contacter.');
      verifier('d-email', /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v('d-email')), 'Indiquez une adresse e-mail valide, par exemple nom@mairie.fr.');
      if (!themes.length) { var t0 = form.querySelector('input[name=theme]'); erreurs.push([t0, 'Choisissez au moins un atelier.']); }
      if (!selCreneau.value && !v('d-dates')) verifier('d-dates', false, 'Choisissez un créneau dans l’agenda, ou proposez des dates.');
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
        telephone: v('d-tel'), themes: themes, creneau: selCreneau.value, dates: v('d-dates'), participants: v('d-participants'), lieu: v('d-lieu'),
        equipement: Array.prototype.map.call(form.querySelectorAll('input[name=equipement]:checked'), function (n) { return n.value; }).join(', '),
        message: v('d-message'), accord: true, site: v('d-site'), t: Date.now() - debutForm })
        .then(function (r) {
          if (!r.ok) throw r;
          var ok = el('div', { class: 'retour bon', tabindex: '-1' }, [
            el('p', { class: 'verdict', text: '✔ Merci, votre demande est bien envoyée !' }),
            el('p', { text: 'Votre numéro de demande : ' + r.ref + '. Un volontaire vous répond par e-mail ou par téléphone dans les prochains jours.' }),
            el('p', { text: 'Pour préparer l’atelier, vous pouvez déjà regarder les diaporamas et les jeux avec vos participants.' }),
            el('p', null, [el('a', { class: 'btn', href: 'diaporamas.html', text: 'Voir les diaporamas' }), ' ', el('a', { class: 'btn', href: 'index.html', text: 'Voir les jeux' })])
          ]);
          form.replaceWith(ok); focus(ok);
          lire(['Merci, votre demande est bien envoyée !', 'Un volontaire vous répond par e-mail ou par téléphone dans les prochains jours.']);
        })
        .catch(function (r) {
          bouton.disabled = false; bouton.textContent = 'Envoyer ma demande';
          var msg = r && r.erreur === 'trop' ? 'Beaucoup de demandes ont été envoyées : réessayez un peu plus tard.'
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
      var onglets = [['demandes', '📨 Demandes (' + nouvelles.length + ')'], ['dispos', '🟢 Mes disponibilités'], ['ateliers', '🎤 Ateliers prévus'], ['outils', '🧰 Outils']];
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
      function choisir(n) {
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
      var f = el('form', { class: 'form-agenda v-accepter', novalidate: true });
      var dispo = d.dispos.filter(function (o) { return o.demande === x['Référence']; })[0];
      f.appendChild(el('h4', { text: 'Mettre l’atelier à l’agenda' }));
      var iDate = el('input', { type: 'date', required: true }), iDeb = el('input', { type: 'time', value: '14:00', min: OUVERTURE, max: FERMETURE, required: true }), iFin = el('input', { type: 'time', value: '16:00', min: OUVERTURE, max: FERMETURE, required: true });
      if (dispo) {
        f.appendChild(el('p', { text: 'Créneau demandé : ' + plage(dispo) + '. Laissez la date vide pour le garder, ou choisissez une autre date.' }));
        iDate.required = false;
      }
      f.appendChild(champ('a-date-' + x['Référence'], 'Date', iDate));
      f.appendChild(el('div', { class: 'champs-ligne' }, [champ('a-deb-' + x['Référence'], 'Début', iDeb), champ('a-fin-' + x['Référence'], 'Fin', iFin)]));
      var sTheme = selectThemes('a-theme-' + x['Référence'], themeDepuisTexte(x['Ateliers souhaités']));
      f.appendChild(champ('a-theme-' + x['Référence'], 'Atelier', sTheme));
      function caler() { var dd = DUREES[sTheme.value] || 90; iFin.value = versHeure(Math.min(enMinutes(iDeb.value) + dd, 24 * 60 - 1)); }
      sTheme.addEventListener('change', caler); iDeb.addEventListener('change', caler); caler();
      var iLieu = el('input', { type: 'text', value: x.Lieu || '' });
      f.appendChild(champ('a-lieu-' + x['Référence'], 'Lieu (adresse)', iLieu));
      var cPub = el('input', { type: 'checkbox', id: 'a-pub-' + x['Référence'] });
      var cInv = el('input', { type: 'checkbox', id: 'a-inv-' + x['Référence'], checked: true });
      f.appendChild(el('p', { class: 'case' }, [cPub, el('label', { for: cPub.id, text: 'Atelier ouvert à tous : l’annoncer sur la page publique « Agenda » (date, commune et lieu)' })]));
      f.appendChild(el('p', { class: 'case' }, [cInv, el('label', { for: cInv.id, text: 'Envoyer une invitation Google Agenda à ' + x['E-mail'] })]));
      f.appendChild(el('div', { class: 'choix' }, [el('button', { class: 'btn btn-principal', type: 'submit', text: 'Confirmer' }), el('button', { class: 'btn', type: 'button', text: 'Annuler', onclick: function () { ouvrir(); } })]));
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!dispo && !iDate.value) { iDate.setAttribute('aria-invalid', 'true'); focus(iDate); return; }
        if (!dispo || iDate.value) { var pb = horairesInvalides(iDeb.value, iFin.value, sTheme.value); if (pb) { toast(pb); iDeb.setAttribute('aria-invalid', 'true'); focus(iDeb); return; } }
        else if (dispo && DUREES[sTheme.value] && (new Date(dispo.fin) - new Date(dispo.debut)) / 60000 < DUREES[sTheme.value]) {
          toast('Ce créneau est plus court que l’atelier « ' + THEMES[sTheme.value] + ' » (environ ' + hLisible(DUREES[sTheme.value]) + ') : choisissez une date et des horaires.'); focus(iDate); return;
        }
        var b = f.querySelector('button[type=submit]'); b.disabled = true; b.textContent = 'Enregistrement…';
        action({ action: 'v-accepter', ref: x['Référence'], creneau: dispo ? dispo.id : '', date: iDate.value, debut: iDeb.value, fin: iFin.value,
          theme: sTheme.value, lieu: iLieu.value, commune: x.Commune, public: cPub.checked, inviter: cInv.checked })
          .then(function (r) { if (!r.ok) throw r; ouvrir('Atelier ajouté à l’agenda Google.' + (cInv.checked ? ' Invitation envoyée au contact.' : '')); })
          .catch(function () { b.disabled = false; b.textContent = 'Confirmer'; toast('L’enregistrement a échoué. Vérifiez la date et les heures.'); });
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

    function panneauOutils(p, d) {
      p.appendChild(el('h2', { text: 'Outils pour animer' }));
      var ul = el('ul', { class: 'liste-outils' });
      [['atelier.html', '📽️ Mode atelier : projeter les jeux'], ['diaporamas.html', '🖼️ Les diaporamas et le mode présentateur'],
       ['atelier.html#deroules', '🖨️ Les déroulés à imprimer'], ['diplomes.html', '🎓 Les diplômes à imprimer'],
       ['diplomes/Affiche-jeux-prevention.pdf', '📄 L’affiche du site (PDF)'], ['organiser.html', '🤝 La page « Organiser un atelier » à envoyer aux partenaires'],
       ['diapo-urgences.html', '🚑 Diaporama « Urgences et maison » (en préparation : pas encore proposé aux partenaires)'], ['deroule-urgences.html', '🖨️ Son déroulé']
      ].forEach(function (x) { ul.appendChild(el('li', null, [el('a', { href: x[0], text: x[1] })])); });
      p.appendChild(ul);
      p.appendChild(el('h3', { text: 'Voir l’agenda dans son propre Google Agenda' }));
      p.appendChild(el('p', { text: 'L’agenda « Ateliers Unis-Cité Val-d’Oise » appartient au compte Unis-Cité. Pour le voir avec votre propre compte Google : sur le compte Unis-Cité, ouvrez Google Agenda, puis Paramètres, l’agenda « Ateliers Unis-Cité Val-d’Oise », « Partager avec des personnes spécifiques » et ajoutez votre adresse. Il apparaît ensuite dans votre Google Agenda, sur ordinateur et sur téléphone.' }));
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    pagePublique();
    prochainsAccueil();
    espaceVolontaires();
  });
})();
