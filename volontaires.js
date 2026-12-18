/* © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE).
   Espace volontaires des ateliers. */
// Espace volontaires (volontaires.html) : demandes, disponibilités, ateliers, prospection, outils.
// S’appuie sur les outils d’agenda.js (window.Agenda), chargé avant.
(function () {
  'use strict';
  var A = window.Agenda;
  if (!A) return;
  var el = A.el, appeler = A.appeler, plage = A.plage, cleJour = A.cleJour, annonce = A.annonce, normaliser = A.normaliser, horsService = A.horsService,
    enMinutes = A.enMinutes, versHeure = A.versHeure, hLisible = A.hLisible, horairesInvalides = A.horairesInvalides, ajouterAgenda = A.ajouterAgenda,
    URL_AGENDA = A.URL_AGENDA, THEMES = A.THEMES, DUREES = A.DUREES, OUVERTURE = A.OUVERTURE, FERMETURE = A.FERMETURE, STATUTS_P = A.STATUTS_P;

  /* Distance à vol d’oiseau (km) entre le centre de chaque commune du Val-d’Oise et le local d’Argenteuil
     (22 rue de la Voie des Bans). Sert à trier la prospection, les plus proches d’abord. */
  var DIST_95 = {"ableiges":26,"aincourt":38,"ambleville":47,"amenucourt":48,"andilly":8,"argenteuil":2,"arnouville":12,"arronville":28,"arthies":38,"asnieressuroise":23,"attainville":14,"auverssuroise":17,"avernes":33,"bailletenfrance":13,"banthelu":38,"beauchamp":9,"beaumontsuroise":22,"bellefontaine":22,"belloyenfrance":18,"bernessuroise":25,"berville":31,"bessancourt":11,"bethemontlaforet":12,"bezons":4,"boisemont":20,"boissylaillerie":23,"bonneuilenfrance":13,"bouffemont":11,"bouqueval":15,"brayetlu":49,"breancon":29,"brignancourt":32,"bruyeressuroise":24,"buhy":49,"butrysuroise":16,"cergy":19,"champagnesuroise":22,"charmont":40,"chars":34,"chatenayenfrance":20,"chaumontel":24,"chaussy":45,"chauvry":12,"chennevieresleslouvres":23,"cherence":45,"cleryenvexin":36,"commeny":34,"condecourt":26,"cormeillesenparisis":5,"cormeillesenvexin":26,"courcellessurviosne":24,"courdimanche":22,"deuillabarre":6,"domont":10,"eaubonne":5,"ecouen":13,"enghienlesbains":4,"ennery":18,"epiaisleslouvres":23,"epiaisrhus":24,"epinaychamplatreux":19,"eragnysuroise":14,"ermont":5,"ezanville":13,"fontenayenparisis":18,"fosses":24,"franconville":5,"fremainville":32,"fremecourt":28,"frepillon":12,"frouville":25,"gargeslesgonesse":11,"genainville":42,"genicourt":22,"gonesse":15,"goussainville":17,"grisylesplatres":26,"groslay":8,"guiryenvexin":35,"haravilliers":30,"hauteisle":46,"hedouville":24,"herblaysurseine":10,"herouvilleenvexin":20,"hodent":42,"jagnysousbois":20,"jouylemoutier":18,"labbeville":23,"lachapelleenvexin":47,"lafrettesurseine":7,"larocheguyon":48,"lassy":21,"lebellayenvexin":36,"leheaulme":31,"lemesnilaubry":15,"leperchay":31,"leplessisbouchard":7,"leplessisgassot":15,"leplessisluzarches":22,"lethillay":17,"lisleadam":18,"livilliers":21,"longuesse":28,"louvres":21,"luzarches":23,"maffliers":16,"magnyenvexin":41,"mareilenfrance":18,"margency":7,"marines":30,"marlylaville":24,"maudetourenvexin":40,"menouville":26,"menucourt":23,"meriel":15,"merysuroise":14,"moisselles":12,"montgeroult":25,"montignylescormeilles":7,"montlignon":8,"montmagny":7,"montmorency":7,"montreuilsurepte":49,"montsoult":14,"mours":21,"moussy":33,"nervillelaforet":16,"nesleslavallee":21,"neuillyenvexin":33,"neuvillesuroise":17,"nointel":21,"noisysuroise":22,"nucourt":38,"omerville":45,"osny":20,"parmain":20,"persan":23,"pierrelaye":11,"piscop":10,"pontoise":17,"presles":19,"puiseuxenfrance":21,"puiseuxpontoise":22,"roissyenfrance":20,"ronquerolles":25,"sagy":24,"saintbricesousforet":9,"saintclairsurepte":50,"saintcyrenarthies":40,"saintgervais":44,"saintgratien":3,"saintleulaforet":8,"saintmartindutertre":18,"saintouenlaumone":15,"saintprix":8,"saintwitz":26,"sannois":3,"santeuil":30,"sarcelles":10,"seraincourt":30,"seugy":22,"soisysousmontmorency":6,"survilliers":27,"taverny":9,"themericourt":31,"theuville":27,"us":28,"vallangoujard":24,"valmondois":18,"vaudherland":18,"vaureal":20,"vemars":26,"vetheuil":42,"viarmes":22,"vienneenarthies":42,"vigny":28,"villainessousbois":16,"villeron":24,"villersenarthies":42,"villiersadam":14,"villierslebel":13,"villierslesec":17,"wyditjolivillage":36};
  function cleCommune(t) { return String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/^(st|ste)\b/, function (m) { return m === 'st' ? 'saint' : 'sainte'; }).replace(/[^a-z]/g, ''); }
  function distanceKm(x) {
    var m = String(x.Notes || '').match(/(\d+(?:[.,]\d+)?)\s*km du local/);   // distance exacte notée pour les établissements 📍
    if (m) return parseFloat(m[1].replace(',', '.'));
    var d = DIST_95[cleCommune(x.Commune)];
    return d === undefined ? null : d;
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
      var cpLieu = (String(x.Lieu || '').match(/\b(\d{5})\b/) || [])[1];
      if (cpLieu && cpLieu.slice(0, 2) !== '95') c.appendChild(el('p', { class: 'retour info', text: '⚠️ L’adresse indiquée est hors du Val-d’Oise (' + cpLieu + '), alors que la structure est à ' + x.Commune + '. Son navigateur l’a sans doute remplie tout seul : vérifiez l’adresse avec le contact et corrigez-la avant d’accepter.' }));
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

    // Changer l’atelier prévu sur une séance (même date et même heure), par exemple pour remettre un cycle dans l’ordre voulu.
    function changerTheme(x, bouton) {
      var zone = bouton.closest('li');
      if (zone.querySelector('.v-theme')) return;
      var id = 'ct-' + x.id.replace(/[^\w]/g, '');
      var sT = selectThemes(id, x.theme);
      var cKit = el('input', { type: 'checkbox', id: id + '-kit' });
      var f = el('form', { class: 'form-agenda v-theme', novalidate: true }, [
        champ(id, 'Nouvel atelier pour cette séance', sT),
        x.demande ? el('p', { class: 'case' }, [cKit, el('label', { for: cKit.id, text: 'Renvoyer la confirmation au partenaire, avec l’affiche à jour' })]) : null,
        el('div', { class: 'choix' }, [el('button', { class: 'btn btn-principal', type: 'submit', text: 'Changer' }), el('button', { class: 'btn', type: 'button', text: 'Annuler', onclick: function () { f.remove(); } })])
      ]);
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (sT.value === x.theme) { f.remove(); return; }
        var dur = (new Date(x.fin) - new Date(x.debut)) / 60000;
        if (DUREES[sT.value] && dur < DUREES[sT.value]) { toast('Cette séance est plus courte que l’atelier « ' + THEMES[sT.value] + ' » (environ ' + hLisible(DUREES[sT.value]) + ').'); return; }
        var b = f.querySelector('button[type=submit]'); b.disabled = true; b.textContent = 'Enregistrement…';
        action({ action: 'v-theme', id: x.id, theme: sT.value, kit: cKit.checked })
          .then(function (r) { if (!r.ok) throw r; ouvrir('Atelier changé : « ' + THEMES[sT.value] + ' » le ' + plage(x) + '.' + (r.kit ? ' Nouvelle confirmation envoyée au partenaire.' : '')); })
          .catch(function () { b.disabled = false; b.textContent = 'Changer'; toast('Le changement a échoué.'); });
      });
      zone.appendChild(f); focus(sT);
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
            ajouterAgenda(x, x.titre, x.lieu),
            x.theme && x.theme !== 'autre' && x.theme !== 'numerique' ? el('a', { class: 'btn', href: 'deroule-' + x.theme + '.html', text: '🖨️ Déroulé' }) : null,
            x.theme && THEMES[x.theme] ? el('button', { class: 'btn', type: 'button', text: '🔁 Changer d’atelier', onclick: function (e) { changerTheme(x, e.target); } }) : null,
            el('button', { class: 'btn', type: 'button', text: 'Annuler l’atelier', onclick: function () {
              if (!window.confirm('Annuler l’atelier du ' + plage(x) + ' ? Il sera supprimé de l’agenda et le créneau redeviendra libre. Pensez à prévenir le partenaire.')) return;
              action({ action: 'v-supprimer', id: x.id, annuler: true }).then(function (r) { ouvrir(r && r.libere ? 'Atelier annulé : le créneau est de nouveau libre.' : 'Atelier annulé.'); });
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
        // Feuille de présence (sans nom) : âges et femmes / hommes, facultatif
        var TR = ['Moins de 60 ans', '60 à 74 ans', '75 à 84 ans', '85 ans et plus'];
        var iAges = TR.map(function () { return el('input', { type: 'number', min: '0', max: '200', inputmode: 'numeric' }); });
        var iSexes = [0, 1].map(function () { return el('input', { type: 'number', min: '0', max: '200', inputmode: 'numeric' }); });
        var fsP = el('fieldset', { class: 'groupe-cases' }, [el('legend', { text: 'Feuille de présence (facultatif, sans nom)' })]);
        fsP.appendChild(el('div', { class: 'champs-ligne' }, TR.map(function (t, i) { return champ(id + '-a' + i, t, iAges[i]); })));
        fsP.appendChild(el('div', { class: 'champs-ligne' }, [champ(id + '-sf', 'Femmes', iSexes[0]), champ(id + '-sh', 'Hommes', iSexes[1])]));
        fsP.appendChild(el('p', { class: 'petit', text: 'Si le nombre de participants est vide, on prend le total des âges.' }));
        f.appendChild(fsP);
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
          action({ action: 'v-bilan', id: x.id, envoyer: true, participants: iPart.value, commentaire: iCom.value, avantPct: iAv.value, apresPct: iAp.value,
            ages: iAges.map(function (n) { return n.value; }), sexes: iSexes.map(function (n) { return n.value; }) })
            .then(function (r2) { if (!r2.ok) throw r2; ouvrir('Bilan envoyé (' + r2.envoye + ').'); })
            .catch(function () { b.disabled = false; b.textContent = 'Réessayer l’envoi'; toast('L’envoi du bilan a échoué.'); });
        });
        li.appendChild(f); focus(f.querySelector('p'));
      }).catch(function () { bouton.disabled = false; bouton.textContent = '📊 Préparer le bilan'; toast('Impossible de lire les résultats.'); });
    }

    // Modèle de premier message aux CCAS et mairies (envoyé un par un, par la personne).
    function mailProspection(x) {
      var etab = /EHPAD|Résidence/.test(x.Type || '');   // établissement : on parle de ses résidents
      var sujet = 'Ateliers de prévention gratuits pour vos ' + (etab ? 'résidents' : 'seniors') + ' : arnaques, IA et chutes (Unis-Cité Val-d’Oise)';
      var corps = 'Madame, Monsieur,\n\n' +
        'Nous sommes un groupe de volontaires en service civique, engagés au sein de l’association Unis-Cité Val-d’Oise, à Argenteuil. ' +
        'Nous proposons aux structures du Val-d’Oise des ateliers de prévention et de sensibilisation pour les seniors, gratuits et animés directement dans vos locaux' + (x.Commune ? ', à ' + x.Commune : '') + '.' +
        (etab ? ' Ils s’adressent aux résidents autonomes ou peu dépendants, en petit groupe, et peuvent s’intégrer à votre programme d’animation.' : '') +
        (/📍/.test(x.Notes || '') ? ' Notre antenne est toute proche, à Argenteuil : nous venons jusqu’à vous en transports en commun.' : '') + '\n\n' +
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

    function formAjoutProspect() {
      var d = el('details', { class: 'ajout-agenda' }, [el('summary', { text: '➕ Ajouter une structure à la main (centre social, club seniors, association…)' })]);
      var f = el('form', { class: 'form-agenda', novalidate: true });
      var iNom = el('input', { type: 'text', maxlength: '160' }), iCom = el('input', { type: 'text', maxlength: '80', list: 'communes-95' });
      var sTy = el('select', null, ['Centre social', 'Club seniors', 'Association', 'Résidence autonomie', 'EHPAD', 'Médiathèque', 'CCAS', 'Mairie', 'Autre'].map(function (t) { return el('option', { value: t, text: t }); }));
      var iMail = el('input', { type: 'email', maxlength: '120' }), iTel = el('input', { type: 'tel', maxlength: '40' }), iAdr = el('input', { type: 'text', maxlength: '200' }), iNotes = el('input', { type: 'text', maxlength: '200' });
      var cOk = el('input', { type: 'checkbox', id: 'pa-ok' });
      [['pa-nom', 'Nom *', iNom], ['pa-type', 'Type', sTy], ['pa-com', 'Commune *', iCom], ['pa-mail', 'E-mail', iMail], ['pa-tel', 'Téléphone', iTel], ['pa-adr', 'Adresse', iAdr], ['pa-notes', 'Notes (contact, source…)', iNotes]]
        .forEach(function (c) { f.appendChild(champ(c[0], c[1], c[2])); });
      f.appendChild(el('p', { class: 'case' }, [cOk, el('label', { for: 'pa-ok', text: 'Je confirme que c’est une structure publique ou à but non lucratif (association, mairie, CCAS…), qui accueille des seniors.' })]));
      var err = el('p', { class: 'retour mauvais', role: 'alert', hidden: true });
      f.appendChild(err);
      f.appendChild(el('button', { class: 'btn btn-principal', type: 'submit', text: 'Ajouter à la liste' }));
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!iNom.value.trim() || !iCom.value.trim()) { err.hidden = false; err.textContent = 'Indiquez au moins le nom et la commune.'; focus(iNom.value.trim() ? iCom : iNom); return; }
        if (!cOk.checked) { err.hidden = false; err.textContent = 'En service civique, nous n’intervenons que pour des structures publiques ou à but non lucratif : cochez la case pour le confirmer.'; focus(cOk); return; }
        action({ action: 'v-prospect-ajout', nom: iNom.value, type: sTy.value, commune: iCom.value, email: iMail.value, telephone: iTel.value, adresse: iAdr.value, notes: iNotes.value, nonLucratif: true })
          .then(function (r) {
            if (!r.ok) throw r;
            toast(iNom.value + ' ajouté à la liste.');
            var pan = d.parentNode; pan.innerHTML = ''; panneauProspection(pan);   // la liste se recharge avec la nouvelle structure
          })
          .catch(function () { err.hidden = false; err.textContent = 'L’ajout a échoué.'; });
      });
      d.appendChild(f);
      return d;
    }

    function panneauProspection(p) {
      p.appendChild(el('h2', { text: 'Structures publiques et associatives du Val-d’Oise' }));
      p.appendChild(el('p', { text: 'CCAS et mairies (annuaire de Service-public.fr), EHPAD et résidences autonomie publics ou associatifs (annuaire national des établissements pour personnes âgées, données de 2020 : vérifiez les coordonnées). Les établissements privés à but lucratif sont exclus : les volontaires en service civique interviennent pour des structures publiques ou à but non lucratif. « Écrire » ouvre un e-mail déjà rédigé : relisez-le, adaptez-le, puis envoyez-le vous-même depuis prevuc95. Notez ensuite le statut.' }));
      p.appendChild(formAjoutProspect());
      var zone = el('div', null, [el('p', { class: 'chargement', text: 'Chargement…' })]);
      p.appendChild(zone);
      action({ action: 'v-prospects' }).then(function (r) {
        zone.innerHTML = '';
        var tous = r.prospects || [];
        if (!tous.length) { zone.appendChild(el('p', { text: 'La liste est vide pour le moment.' })); return; }
        var iCherche = el('input', { type: 'search', placeholder: 'Commune ou nom' });
        var nRel = tous.filter(function (x) { return etatRelance(x) === 'relancer'; }).length;
        var nProche = tous.filter(function (x) { return /📍/.test(x.Notes || '') && x.Statut === 'À contacter'; }).length;
        var sStatut = el('select', null, [['Tous', 'Tous'], ['proche', '📍 Près d’Argenteuil, à contacter (' + nProche + ')'], ['relancer', '⏰ À relancer (' + nRel + ')']].concat(STATUTS_P.map(function (t) { return [t, t]; })).map(function (t) { return el('option', { value: t[0], text: t[1] }); }));
        var types = ['Tous'].concat(tous.map(function (x) { return x.Type; }).filter(function (t, i, a) { return t && a.indexOf(t) === i; }).sort());
        var sType = el('select', null, types.map(function (t) { return el('option', { value: t, text: t }); }));
        var sTri = el('select', null, [['distance', 'Les plus proches du local d’abord'], ['commune', 'Commune, de A à Z']].map(function (t) { return el('option', { value: t[0], text: t[1] }); }));
        tous.forEach(function (x) { x.km = distanceKm(x); });
        zone.appendChild(el('div', { class: 'champs-ligne' }, [champ('pr-q', 'Chercher', iCherche), champ('pr-s', 'Statut', sStatut), champ('pr-t', 'Type', sType), champ('pr-tri', 'Trier', sTri)]));
        var compte = el('p', { class: 'petit', 'aria-live': 'polite' });
        var ul = el('ul', { class: 'liste-ateliers' });
        zone.appendChild(compte); zone.appendChild(ul);
        function afficher() {
          var q = normaliser(iCherche.value);
          var l = tous.filter(function (x) {
            return (!q || normaliser(x.Commune + ' ' + x.Nom).indexOf(q) >= 0) && (sStatut.value === 'Tous' || x.Statut === sStatut.value || (sStatut.value === 'relancer' && etatRelance(x) === 'relancer') || (sStatut.value === 'proche' && /📍/.test(x.Notes || '') && x.Statut === 'À contacter')) && (sType.value === 'Tous' || x.Type === sType.value);
          });
          l.sort(sTri.value === 'distance'
            ? function (a, b) { return (a.km === null ? 999 : a.km) - (b.km === null ? 999 : b.km) || String(a.Commune).localeCompare(b.Commune, 'fr') || String(a.Nom).localeCompare(b.Nom, 'fr'); }
            : function (a, b) { return String(a.Commune).localeCompare(b.Commune, 'fr') || String(a.Nom).localeCompare(b.Nom, 'fr'); });
          compte.textContent = l.length + ' structure' + (l.length > 1 ? 's' : '') + (l.length > 60 ? ' (60 premières affichées : affinez la recherche)' : '');
          ul.innerHTML = '';
          l.slice(0, 60).forEach(function (x) {
            var sel = el('select', { 'aria-label': 'Statut de ' + x.Nom }, STATUTS_P.map(function (t) { return el('option', { value: t, text: t, selected: t === x.Statut }); }));
            var er = etatRelance(x);
            sel.addEventListener('change', function () { action({ action: 'v-prospect-maj', ligne: x.ligne, statut: sel.value }).then(function () { x.Statut = sel.value; toast('Statut enregistré : ' + sel.value + '.'); }); });
            ul.appendChild(el('li', { class: 'carte-atelier' }, [
              el('p', { class: 'quoi', text: x.Nom }), el('p', { class: 'petit', text: (x['E-mail'] ? '✉️ ' + x['E-mail'] + ' – ' : '✉️ pas d’adresse e-mail – ') + x.Type + ' – ' + x.Commune + (x.Adresse ? ' – ' + x.Adresse : '') + (x['Contacté le'] ? ' – contacté le ' + x['Contacté le'].slice(0, 10) : '') + (x['Relancé le'] ? ' – relancé le ' + x['Relancé le'].slice(0, 10) : '') }),
              /📍/.test(x.Notes || '') ? el('p', { class: 'petit', text: (x.Notes.match(/📍[^|]*/) || [''])[0].trim() })
                : x.km !== null ? el('p', { class: 'petit', text: 'Environ ' + String(x.km).replace('.', ',') + ' km du local (centre de la commune)' }) : null,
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
                x.Site ? el('a', { class: 'btn', href: x.Site, target: '_blank', rel: 'noopener', text: '🌐 Site' }) : null,
                el('button', { class: 'btn', type: 'button', text: x['E-mail'] ? '✏️ Corriger l’e-mail' : '✏️ Ajouter un e-mail', onclick: function (e) { corrigerEmail(x, e.target.closest('li')); } })]),
              el('p', null, [sel])
            ]));
          });
        }
        // Mail revenu (« adresse introuvable ») ou adresse trouvée au téléphone : on corrige la fiche, et la structure repasse « À contacter ».
        function corrigerEmail(x, li) {
          if (li.querySelector('.v-email')) return;
          var id = 'pe-' + x.ligne, ancien = x['E-mail'] || '';
          var iE = el('input', { id: id, type: 'email', value: ancien, autocomplete: 'off', placeholder: 'adresse@mairie-exemple.fr' });
          var cR = el('input', { type: 'checkbox', id: id + '-r', checked: !!ancien && x.Statut === 'Contacté' });
          var f = el('form', { class: 'form-agenda v-email', novalidate: true }, [
            champ(id, 'Nouvelle adresse e-mail', iE),
            ancien ? el('p', { class: 'case' }, [cR, el('label', { for: cR.id, text: 'Le mail à ' + ancien + ' est revenu (adresse introuvable) : repasser la structure « À contacter »' })]) : null,
            el('div', { class: 'choix' }, [el('button', { class: 'btn btn-principal', type: 'submit', text: 'Enregistrer' }), el('button', { class: 'btn', type: 'button', text: 'Annuler', onclick: function () { f.remove(); } })])
          ]);
          f.addEventListener('submit', function (e) {
            e.preventDefault();
            var em = iE.value.trim();
            if (em && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(em)) { toast('Cette adresse e-mail n’est pas valide.'); focus(iE); return; }
            var revenu = ancien && cR.checked, d = { action: 'v-prospect-maj', ligne: x.ligne, statut: revenu ? 'À contacter' : x.Statut, email: em };
            if (revenu) d.notes = ('Adresse ' + ancien + ' rejetée le ' + new Date().toLocaleDateString('fr-FR') + '. ' + (x.Notes || '')).slice(0, 500);
            action(d).then(function (r) {
              if (!r.ok) throw r;
              x['E-mail'] = em; if (revenu) { x.Statut = 'À contacter'; x['Contacté le'] = ''; x.Notes = d.notes; }
              toast('Adresse enregistrée' + (revenu ? ' : la structure est de nouveau « À contacter ».' : '.')); afficher();
            }).catch(function () { toast('L’enregistrement a échoué.'); });
          });
          li.appendChild(f); focus(iE);
        }
        iCherche.addEventListener('input', afficher); sStatut.addEventListener('change', afficher); sType.addEventListener('change', afficher); sTri.addEventListener('change', afficher);
        afficher();
      }).catch(function () { zone.innerHTML = ''; zone.appendChild(el('p', { class: 'retour mauvais', text: 'Impossible de charger la liste.' })); });
    }

    function panneauOutils(p, d) {
      p.appendChild(el('h2', { text: 'Outils pour animer' }));
      var ul = el('ul', { class: 'liste-outils' });
      [['atelier.html', '📽️ Mode atelier : projeter les jeux'], ['diaporamas.html', '🖼️ Les diaporamas et le mode présentateur'],
       ['atelier.html#deroules', '🖨️ Les déroulés à imprimer'], ['atelier.html#sans-ecran', '📄 Les versions sans écran (à imprimer, si pas de vidéoprojecteur)'], ['papier/Feuille-de-presence.pdf', '📝 La feuille de présence (sans nom)'], ['diplomes.html', '🎓 Les diplômes à imprimer'],
       ['diplomes/Affiche-jeux-prevention.pdf', '📄 L’affiche du site (PDF)'], ['organiser.html', '🤝 La page « Organiser un atelier » à envoyer aux partenaires'],
       ['diapo-urgences.html', '🚑 Diaporama « Urgences et maison » (en préparation : pas encore proposé aux partenaires)'], ['deroule-urgences.html', '🖨️ Son déroulé']
      ].forEach(function (x) { ul.appendChild(el('li', null, [el('a', { href: x[0], text: x[1] })])); });
      p.appendChild(ul);
      // Avis des partenaires : un témoignage n’est publié qu’après relecture par un volontaire
      p.appendChild(el('h3', { text: '💬 Avis des partenaires' }));
      var zAvis = el('div', null, [el('p', { class: 'chargement', text: 'Chargement des avis…' })]);
      p.appendChild(zAvis);
      function dessinerAvis(r) {
        zAvis.innerHTML = '';
        if (!r.avis || !r.avis.length) { zAvis.appendChild(el('p', { text: 'Aucun avis pour le moment.' })); return; }
        zAvis.appendChild(el('p', { class: 'petit', text: 'Un témoignage n’apparaît sur la page « Organiser un atelier » que si le partenaire a accepté d’être cité ET qu’un volontaire l’a relu et publié. Vérifiez qu’il ne contient ni nom de participant, ni information personnelle.' }));
        var ul = el('ul', { class: 'liste-ateliers' });
        r.avis.forEach(function (a) {
          ul.appendChild(el('li', { class: 'carte-atelier' }, [
            el('p', { class: 'quand', text: a.date + ' – ' + a.structure + (a.commune ? ' (' + a.commune + ')' : '') }),
            el('p', { text: 'Note : ' + a.note + '/5' + (a.aime ? ' – les participants ont aimé : ' + a.aime : '') + (a.revenir ? ' – un autre atelier : ' + a.revenir : '') }),
            a.commentaire ? el('p', { text: '« ' + a.commentaire + ' »' }) : null,
            !a.citer ? el('p', { class: 'petit', text: 'Le partenaire n’a pas accepté d’être cité : cet avis reste privé.' })
              : !a.commentaire ? null
              : el('p', { class: 'choix' }, [a.publie ? el('span', { class: 'petit', text: '✔ Publié  ' }) : null,
                el('button', { class: a.publie ? 'btn' : 'btn btn-principal', type: 'button', text: a.publie ? 'Retirer de la page' : 'Relu : publier sur la page', onclick: function () {
                  if (!a.publie && !window.confirm('Publier ce témoignage sur la page « Organiser un atelier » ?')) return;
                  action({ action: 'v-avis', ligne: a.ligne, publier: !a.publie }).then(function (r2) { if (!r2.ok) throw r2; toast(a.publie ? 'Témoignage retiré.' : 'Témoignage publié.'); dessinerAvis(r2); })
                    .catch(function () { toast('Le changement a échoué.'); });
                } })])
          ]));
        });
        zAvis.appendChild(ul);
      }
      action({ action: 'v-avis' }).then(dessinerAvis).catch(function () { zAvis.innerHTML = ''; zAvis.appendChild(el('p', { class: 'retour mauvais', text: 'Impossible de charger les avis.' })); });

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
      if (d.flux) {   // abonnement (Proton Calendar, Apple, Outlook, Thunderbird…) : se met à jour tout seul
        p.appendChild(el('h3', { text: '📅 Les ateliers dans votre agenda (Proton, Apple, Outlook…)' }));
        p.appendChild(el('p', { text: 'Abonnez votre agenda à ce lien : les ateliers prévus y apparaissent et se mettent à jour tout seuls (toutes les quelques heures, selon l’agenda). Gardez-le pour l’équipe : il donne les contacts des partenaires. Il change quand le code des volontaires change.' }));
        var iFlux = el('input', { type: 'text', readonly: true, value: d.flux, id: 'v-flux' });
        p.appendChild(champ('v-flux', 'Lien d’abonnement', iFlux));
        p.appendChild(el('p', { class: 'choix' }, [el('button', { class: 'btn', type: 'button', text: '📋 Copier le lien', onclick: function () {
          (navigator.clipboard ? navigator.clipboard.writeText(d.flux) : Promise.reject()).then(function () { toast('Lien copié.'); }, function () { iFlux.select(); });
        } })]));
        p.appendChild(el('ul', null, [
          el('li', { text: 'Proton Calendar : à gauche, « + » à côté de « Autres calendriers », puis « Ajouter un calendrier depuis une URL » (ou « S’abonner »), et collez le lien.' }),
          el('li', { text: 'Apple (iPhone, Mac) : Réglages, Calendrier, Comptes, Ajouter un compte, Autre, « Ajouter un calendrier avec abonnement ».' }),
          el('li', { text: 'Outlook : Ajouter un calendrier, « S’abonner à partir du web ».' }),
          el('li', { text: 'Google Agenda : « Autres agendas », « + », « À partir de l’URL » (ou le partage ci-dessous, plus rapide à se mettre à jour).' })]));
      }
      p.appendChild(el('h3', { text: 'Voir l’agenda dans son propre Google Agenda' }));
      p.appendChild(el('p', { text: 'L’agenda « Ateliers Unis-Cité Val-d’Oise » appartient au compte Unis-Cité. Pour le voir avec votre propre compte Google : sur le compte Unis-Cité, ouvrez Google Agenda, puis Paramètres, l’agenda « Ateliers Unis-Cité Val-d’Oise », « Partager avec des personnes spécifiques » et ajoutez votre adresse. Il apparaît ensuite dans votre Google Agenda, sur ordinateur et sur téléphone.' }));
    }
  }

  document.addEventListener('DOMContentLoaded', espaceVolontaires);
})();
