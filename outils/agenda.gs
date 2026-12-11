/**
 * © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE).
 *
 * Agenda des ateliers – Jeux de prévention (projet Apps Script SÉPARÉ des statistiques, sur le compte Unis-Cité).
 *
 * Ce que fait ce script :
 *  - un agenda Google « Ateliers Unis-Cité Val-d’Oise » : les créneaux où les volontaires sont disponibles
 *    (événements « Disponible ») et les ateliers prévus (événements « Atelier … ») ;
 *  - un Google Sheet « Agenda – Demandes d’ateliers » : les demandes des CCAS, mairies, résidences… ;
 *  - la page publique « Agenda » du site lit les créneaux libres et les ateliers ouverts au public (doGet) ;
 *  - le formulaire de demande et l’espace volontaires écrivent ici (doPost).
 *
 * Installation (une seule fois, connecté au compte Unis-Cité) :
 *  1. Exécuter la fonction « installer » et accepter les autorisations (agenda, feuille de calcul, e-mail).
 *     Le code de l’espace volontaires s’affiche dans le journal d’exécution et arrive par e-mail sur ce compte.
 *  2. Déployer → Nouveau déploiement → Application Web : « Exécuter en tant que : moi », « Accès : tout le monde ».
 *  3. Copier l’URL de l’application Web dans outils/contenu.py (AGENDA_URL), puis reconstruire le site.
 * Pour changer le code des volontaires : exécuter « changerCodeVolontaires ».
 *
 * Données personnelles : seules les demandes d’atelier contiennent des coordonnées (contact de la structure).
 * Elles restent dans le Google Sheet et l’agenda du compte Unis-Cité, et sont effacées 3 ans après la demande
 * (fonction « purgerAnciennesDemandes », lancée chaque mois). Aucune n’est renvoyée par la page publique.
 */

var NOM_AGENDA = 'Ateliers Unis-Cité Val-d’Oise';
var NOM_FICHIER = 'Agenda – Demandes d’ateliers (jeux de prévention)';
var FUSEAU = 'Europe/Paris';
var JOURS_PUBLICS = 180;          // jusqu’où la page publique montre l’agenda
var DUREE_CONSERVATION_ANS = 3;   // demandes effacées après ce délai
var OUVERTURE = '10:00', FERMETURE = '17:00';   // les volontaires sont présents de 10 h à 17 h : aucun créneau ni atelier en dehors
var ENTETES = ['Référence', 'Reçue le', 'Statut', 'Structure', 'Type', 'Commune', 'Contact', 'E-mail', 'Téléphone',
  'Ateliers souhaités', 'Créneau demandé', 'Autres dates', 'Participants', 'Lieu', 'Équipement', 'Message',
  'Atelier prévu le', 'Suivi', 'Événement'];
var COL = {}; ENTETES.forEach(function (h, i) { COL[h] = i + 1; });
var THEMES = {
  'arnaques': 'Les arnaques : ne vous faites pas avoir !',
  'chutes': 'Prévention des chutes : restons debout !',
  'ia': 'L’intelligence artificielle : mode d’emploi',
  'urgences': 'Urgences et maison : les bons réflexes',
  'numerique': 'Premiers pas sur le téléphone, la tablette ou l’ordinateur',
  'autre': 'Autre thème, à définir ensemble'
};
var TYPES = ['CCAS', 'Mairie', 'Résidence autonomie ou EHPAD', 'Association', 'Centre social', 'Médiathèque', 'Autre'];

/* ------------------------------------------------------------------ Installation */
function installer() {
  var p = PropertiesService.getScriptProperties();
  var cal = agenda_();
  var ss = feuille_();
  if (!p.getProperty('CODE_HASH')) changerCodeVolontaires();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'purgerAnciennesDemandes') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('purgerAnciennesDemandes').timeBased().onMonthDay(1).atHour(4).create();
  Logger.log('Agenda : ' + cal.getName() + ' (' + cal.getId() + ')');
  Logger.log('Demandes : ' + ss.getUrl());
}

function changerCodeVolontaires() {
  var mots = ['soleil', 'tilleul', 'cerise', 'colibri', 'boussole', 'lanterne', 'mimosa', 'girafe', 'cactus', 'nuage', 'phare', 'pivoine'];
  var code = mots[Math.floor(Math.random() * mots.length)] + '-' + mots[Math.floor(Math.random() * mots.length)] + '-' + (1000 + Math.floor(Math.random() * 9000));
  var sel = Utilities.getUuid();
  var p = PropertiesService.getScriptProperties();
  p.setProperty('CODE_SEL', sel);
  p.setProperty('CODE_HASH', hacher_(code, sel));
  Logger.log('Nouveau code de l’espace volontaires : ' + code);
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Code de l’espace volontaires – agenda des ateliers',
    'Le nouveau code de l’espace volontaires du site des jeux de prévention est :\n\n' + code +
    '\n\nÀ donner seulement aux volontaires de l’équipe. L’ancien code ne marche plus.');
  return code;
}

function agenda_() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('AGENDA_ID');
  var cal = id ? CalendarApp.getCalendarById(id) : null;
  if (!cal) {
    var l = CalendarApp.getCalendarsByName(NOM_AGENDA);
    cal = l.length ? l[0] : CalendarApp.createCalendar(NOM_AGENDA, {
      timeZone: FUSEAU, color: CalendarApp.Color.ORANGE,
      summary: 'Créneaux de disponibilité des volontaires et ateliers de prévention pour les seniors (Unis-Cité Val-d’Oise).'
    });
    p.setProperty('AGENDA_ID', cal.getId());
  }
  return cal;
}

function feuille_() {
  var p = PropertiesService.getScriptProperties();
  var id = p.getProperty('FEUILLE_ID'), ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create(NOM_FICHIER);
    p.setProperty('FEUILLE_ID', ss.getId());
    var f = ss.getSheets()[0].setName('Demandes');
    f.getRange(1, 1, 1, ENTETES.length).setValues([ENTETES]).setFontWeight('bold').setBackground('#FDE7C8');
    f.setFrozenRows(1);
    f.getRange('B:B').setNumberFormat('dd/mm/yyyy hh:mm');
    var j = ss.insertSheet('Journal');
    j.getRange(1, 1, 1, 4).setValues([['Date', 'Action', 'Référence ou créneau', 'Par']]).setFontWeight('bold').setBackground('#FDE7C8');
    j.setFrozenRows(1);
    var regle = SpreadsheetApp.newDataValidation().requireValueInList(['Nouvelle', 'En discussion', 'Acceptée', 'Refusée', 'Réalisée', 'Annulée'], true).build();
    f.getRange(2, COL['Statut'], 1000, 1).setDataValidation(regle);
  }
  return ss;
}

/* ------------------------------------------------------------------ Outils */
function hacher_(code, sel) {
  var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, sel + '|' + String(code).trim().toLowerCase(), Utilities.Charset.UTF_8);
  return Utilities.base64Encode(b);
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function texte_(v, max) { return String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max || 200); }
function texteLong_(v, max) { return String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').trim().slice(0, max || 1500); }
// Évite qu’une cellule soit lue comme une formule.
function cellule_(v) { v = String(v); return /^[=+\-@]/.test(v) ? '\'' + v : v; }
function dateParis_(ymd, hm) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd) || !/^\d{2}:\d{2}$/.test(hm)) throw new Error('date');
  var essai = new Date(ymd + 'T' + hm + ':00Z');
  var decalage = Utilities.formatDate(essai, FUSEAU, 'XXX');
  var d = new Date(ymd + 'T' + hm + ':00' + decalage);
  if (isNaN(d.getTime())) throw new Error('date');
  return d;
}
function horairesOk_(deb, fin) {
  if (fin <= deb) return 'heures';
  var a = Utilities.formatDate(deb, FUSEAU, 'HH:mm'), b = Utilities.formatDate(fin, FUSEAU, 'HH:mm');
  if (Utilities.formatDate(deb, FUSEAU, 'yyyy-MM-dd') !== Utilities.formatDate(fin, FUSEAU, 'yyyy-MM-dd')) return 'horaires';
  return a < OUVERTURE || b > FERMETURE ? 'horaires' : true;
}
function creerDispo_(cal, deb, fin, secteur) {
  var ev = cal.createEvent('Disponible – atelier Unis-Cité' + (secteur ? ' (' + secteur + ')' : ''), deb, fin,
    { description: 'Créneau où les volontaires peuvent animer un atelier. Visible sur la page publique « Agenda » du site.' });
  ev.setTag('jp_type', 'dispo'); ev.setTag('jp_statut', 'libre');
  if (secteur) ev.setTag('jp_secteur', secteur);
  return ev;
}
function iso_(d) { return Utilities.formatDate(d, FUSEAU, "yyyy-MM-dd'T'HH:mm:ssXXX"); }
function lisible_(d) { return Utilities.formatDate(d, FUSEAU, 'dd/MM/yyyy HH:mm'); }
function typeEvenement_(ev) {
  var t = ev.getTag('jp_type');
  if (t) return t;
  var titre = ev.getTitle().toLowerCase();
  if (/^dispo/.test(titre)) return 'dispo';
  if (/^atelier/.test(titre)) return 'atelier';
  return '';
}
function journal_(action, ref, par) {
  try { feuille_().getSheetByName('Journal').appendRow([new Date(), action, cellule_(ref), cellule_(texte_(par, 60))]); } catch (e) { /* rien */ }
}
function viderCache_() { CacheService.getScriptCache().remove('agenda_public'); }
function compter_(cle, max, secondes) {
  var c = CacheService.getScriptCache(), n = Number(c.get(cle) || 0) + 1;
  c.put(cle, String(n), secondes);
  return n <= max;
}

/* ------------------------------------------------------------------ Lecture publique */
function doGet(e) {
  var c = CacheService.getScriptCache(), deja = c.get('agenda_public');
  if (deja) return ContentService.createTextOutput(deja).setMimeType(ContentService.MimeType.JSON);
  var debut = new Date(), fin = new Date(debut.getTime() + JOURS_PUBLICS * 86400000);
  var dispos = [], ateliers = [];
  agenda_().getEvents(debut, fin).forEach(function (ev) {
    var t = typeEvenement_(ev);
    if (t === 'dispo') {
      dispos.push({ id: ev.getId(), debut: iso_(ev.getStartTime()), fin: iso_(ev.getEndTime()),
        statut: ev.getTag('jp_statut') === 'demande' ? 'demande' : 'libre', secteur: texte_(ev.getTag('jp_secteur'), 60) });
    } else if (t === 'atelier' && (ev.getTag('jp_public') === '1' || /#public/i.test(ev.getDescription()))) {
      ateliers.push({ debut: iso_(ev.getStartTime()), fin: iso_(ev.getEndTime()), titre: texte_(ev.getTag('jp_titre') || ev.getTitle(), 120),
        theme: texte_(ev.getTag('jp_theme'), 20), commune: texte_(ev.getTag('jp_commune'), 60), lieu: texte_(ev.getTag('jp_lieu_public'), 160) });
    }
  });
  var r = JSON.stringify({ ok: true, maj: iso_(new Date()), dispos: dispos, ateliers: ateliers });
  c.put('agenda_public', r, 300);
  return ContentService.createTextOutput(r).setMimeType(ContentService.MimeType.JSON);
}

/* ------------------------------------------------------------------ Écritures */
function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, erreur: 'format' }); }
  var verrou = LockService.getScriptLock();
  if (!verrou.tryLock(20000)) return json_({ ok: false, erreur: 'occupe' });
  try {
    if (d.action === 'demande') return json_(demande_(d));
    if (String(d.action || '').indexOf('v-') === 0) {
      var acces = verifierCode_(d.code);
      if (acces !== true) return json_({ ok: false, erreur: acces });
      return json_(volontaire_(d));
    }
    return json_({ ok: false, erreur: 'action' });
  } catch (err) {
    return json_({ ok: false, erreur: 'serveur', detail: String(err && err.message || err).slice(0, 120) });
  } finally { verrou.releaseLock(); }
}

function demande_(d) {
  // Pièges à robots : champ caché rempli, ou formulaire envoyé trop vite.
  if (d.site || Number(d.t) < 4000) return { ok: true, ref: 'D-' + Utilities.formatDate(new Date(), FUSEAU, 'yyMMdd') + '-0000' };
  if (!compter_('demandes_heure', 30, 3600)) return { ok: false, erreur: 'trop' };
  var email = texte_(d.email, 120).toLowerCase();
  var champs = { structure: texte_(d.structure, 120), type: texte_(d.type, 40), commune: texte_(d.commune, 80), contact: texte_(d.contact, 100),
    telephone: texte_(d.telephone, 30), dates: texte_(d.dates, 300), participants: texte_(d.participants, 20), lieu: texte_(d.lieu, 200),
    equipement: texte_(d.equipement, 200), message: texteLong_(d.message, 1500) };
  var manque = [];
  ['structure', 'type', 'commune', 'contact'].forEach(function (k) { if (!champs[k]) manque.push(k); });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) manque.push('email');
  var themes = (Array.isArray(d.themes) ? d.themes : []).filter(function (t) { return THEMES[t]; });
  if (!themes.length) manque.push('themes');
  if (!d.accord) manque.push('accord');
  if (manque.length) return { ok: false, erreur: 'champs', champs: manque };
  if (!compter_('demandes_' + email, 4, 86400)) return { ok: false, erreur: 'trop' };

  var ref = 'D-' + Utilities.formatDate(new Date(), FUSEAU, 'yyMMdd') + '-' + Math.floor(1000 + Math.random() * 9000);
  var creneau = '', evId = '';
  if (d.creneau) {
    var ev = null;
    try { ev = agenda_().getEventById(texte_(d.creneau, 200)); } catch (err) { ev = null; }
    if (ev && typeEvenement_(ev) === 'dispo' && ev.getStartTime() > new Date()) {
      creneau = lisible_(ev.getStartTime()) + ' – ' + Utilities.formatDate(ev.getEndTime(), FUSEAU, 'HH:mm');
      if (ev.getTag('jp_statut') !== 'demande') {
        ev.setTag('jp_type', 'dispo'); ev.setTag('jp_statut', 'demande'); ev.setTag('jp_demande', ref);
        ev.setTitle('Disponible – demande en attente (' + champs.structure + ', ' + ref + ')');
      } else creneau += ' (déjà demandé par une autre structure)';
      evId = ev.getId();
    } else creneau = '(créneau plus disponible)';
  }
  var f = feuille_().getSheetByName('Demandes');
  var ligne = [ref, new Date(), 'Nouvelle', champs.structure, champs.type, champs.commune, champs.contact, email, champs.telephone,
    themes.map(function (t) { return THEMES[t]; }).join(' ; '), creneau, champs.dates, champs.participants, champs.lieu, champs.equipement,
    champs.message, '', '', evId].map(function (v) { return v instanceof Date ? v : cellule_(v); });
  f.appendRow(ligne);
  viderCache_();
  try {
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'Nouvelle demande d’atelier : ' + champs.structure + ' (' + champs.commune + ')',
      'Nouvelle demande d’atelier sur le site des jeux de prévention.\n\n' +
      'Référence : ' + ref + '\nStructure : ' + champs.structure + ' (' + champs.type + ', ' + champs.commune + ')\n' +
      'Ateliers : ' + themes.map(function (t) { return THEMES[t]; }).join(' ; ') + '\n' +
      'Créneau : ' + (creneau || '—') + '\nAutres dates : ' + (champs.dates || '—') + '\n\n' +
      'Les coordonnées du contact et le message sont dans l’espace volontaires et dans le fichier « ' + NOM_FICHIER + ' ».');
  } catch (err) { /* quota e-mail atteint : la demande est quand même enregistrée */ }
  return { ok: true, ref: ref };
}

function verifierCode_(code) {
  var c = CacheService.getScriptCache();
  if (Number(c.get('echecs') || 0) >= 10) return 'bloque';
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('CODE_HASH') && hacher_(texte_(code, 80), p.getProperty('CODE_SEL')) === p.getProperty('CODE_HASH')) return true;
  c.put('echecs', String(Number(c.get('echecs') || 0) + 1), 900);
  return 'code';
}

function volontaire_(d) {
  var cal = agenda_(), par = texte_(d.par, 60);
  switch (d.action) {
    case 'v-etat': return etat_();
    case 'v-dispo': {
      // Un créneau (répété chaque semaine si demandé), ou une liste de créneaux : d.creneaux = [{date, debut, fin}, …] (30 au plus).
      var liste = [];
      if (Array.isArray(d.creneaux)) d.creneaux.slice(0, 30).forEach(function (c) { liste.push([c.date, c.debut, c.fin, 0]); });
      else { var n = Math.max(0, Math.min(12, Number(d.repeter) || 0)); for (var k = 0; k <= n; k++) liste.push([d.date, d.debut, d.fin, k]); }
      var secteur = texte_(d.secteur, 60), crees = 0, deja = 0, refus = [];
      var existants = {};
      if (liste.length) {
        var t0 = dateParis_(liste[0][0], '00:00'), t1 = new Date(dateParis_(liste[liste.length - 1][0], '23:59').getTime() + 13 * 7 * 86400000);
        cal.getEvents(t0, t1).forEach(function (ev) { if (typeEvenement_(ev) === 'dispo') existants[ev.getStartTime().getTime() + '-' + ev.getEndTime().getTime()] = true; });
      }
      liste.forEach(function (c) {
        var deb = dateParis_(c[0], c[1]), fin = dateParis_(c[0], c[2]);
        deb = new Date(deb.getTime() + c[3] * 7 * 86400000); fin = new Date(fin.getTime() + c[3] * 7 * 86400000);
        var ok = horairesOk_(deb, fin);
        if (ok !== true) { refus.push(c[0] + ' ' + c[1] + '-' + c[2]); return; }
        if (existants[deb.getTime() + '-' + fin.getTime()]) { deja++; return; }
        creerDispo_(cal, deb, fin, secteur); crees++;
        if (liste.length > 3) Utilities.sleep(250);
      });
      if (!crees && refus.length) return { ok: false, erreur: 'horaires' };
      journal_('Créneaux ajoutés (' + crees + ')', liste.length === 1 ? d.date + ' ' + d.debut + '-' + d.fin : liste.length + ' créneaux demandés', par);
      viderCache_(); return { ok: true, crees: crees, deja: deja, refus: refus };
    }
    case 'v-supprimer': {
      var e1 = cal.getEventById(texte_(d.id, 200));
      if (!e1) return { ok: false, erreur: 'introuvable' };
      var ref1 = e1.getTag('jp_demande');
      journal_('Supprimé : ' + e1.getTitle(), lisible_(e1.getStartTime()), par);
      e1.deleteEvent();
      if (ref1 && d.annuler) majDemande_(ref1, { 'Statut': 'Annulée' });
      viderCache_(); return { ok: true };
    }
    case 'v-public': {
      var e2 = cal.getEventById(texte_(d.id, 200));
      if (!e2) return { ok: false, erreur: 'introuvable' };
      e2.setTag('jp_public', d.public ? '1' : '0');
      viderCache_(); return { ok: true };
    }
    case 'v-accepter': return accepter_(d, par);
    case 'v-atelier': return accepter_(d, par);
    case 'v-statut': {
      var st = texte_(d.statut, 20);
      if (['Nouvelle', 'En discussion', 'Acceptée', 'Refusée', 'Réalisée', 'Annulée'].indexOf(st) < 0) return { ok: false, erreur: 'statut' };
      var maj = { 'Statut': st };
      if (d.suivi !== undefined) maj['Suivi'] = texteLong_(d.suivi, 1000);
      var r = majDemande_(texte_(d.ref, 30), maj);
      if (!r) return { ok: false, erreur: 'introuvable' };
      if (st === 'Refusée' || st === 'Annulée') liberer_(r[COL['Événement'] - 1], texte_(d.ref, 30));
      journal_('Statut : ' + st, d.ref, par);
      viderCache_(); return { ok: true };
    }
  }
  return { ok: false, erreur: 'action' };
}

function liberer_(evId, ref) {
  if (!evId) return;
  try {
    var ev = agenda_().getEventById(evId);
    if (ev && typeEvenement_(ev) === 'dispo' && ev.getTag('jp_demande') === ref) {
      ev.setTag('jp_statut', 'libre'); ev.deleteTag('jp_demande');
      ev.setTitle('Disponible – atelier Unis-Cité' + (ev.getTag('jp_secteur') ? ' (' + ev.getTag('jp_secteur') + ')' : ''));
    }
  } catch (e) { /* rien */ }
}

function accepter_(d, par) {
  var cal = agenda_(), ref = texte_(d.ref, 30), ligne = null;
  if (ref) { ligne = ligneDemande_(ref); if (!ligne) return { ok: false, erreur: 'introuvable' }; }
  var deb, fin;
  var dispo = d.creneau ? cal.getEventById(texte_(d.creneau, 200)) : null;
  if (dispo && !d.date) { deb = dispo.getStartTime(); fin = dispo.getEndTime(); }
  else { deb = dateParis_(d.date, d.debut); fin = dateParis_(d.date, d.fin); }
  var hOk = horairesOk_(deb, fin);
  if (hOk !== true) return { ok: false, erreur: hOk };
  var theme = THEMES[d.theme] ? d.theme : 'autre';
  var titreAtelier = texte_(d.titre, 120) || THEMES[theme];
  var structure = ligne ? ligne.valeurs[COL['Structure'] - 1] : texte_(d.structure, 120);
  var commune = texte_(d.commune, 60) || (ligne ? ligne.valeurs[COL['Commune'] - 1] : '');
  var lieu = texte_(d.lieu, 200) || (ligne ? ligne.valeurs[COL['Lieu'] - 1] : '');
  var desc = 'Atelier de prévention seniors – Unis-Cité Val-d’Oise\nThème : ' + titreAtelier + '\n';
  if (ligne) {
    var v = ligne.valeurs;
    desc += '\nDemande ' + ref + '\nStructure : ' + v[COL['Structure'] - 1] + ' (' + v[COL['Type'] - 1] + ')\nContact : ' + v[COL['Contact'] - 1] +
      ' – ' + v[COL['E-mail'] - 1] + (v[COL['Téléphone'] - 1] ? ' – ' + v[COL['Téléphone'] - 1] : '') +
      '\nParticipants : ' + (v[COL['Participants'] - 1] || '?') + '\nÉquipement : ' + (v[COL['Équipement'] - 1] || '?');
  }
  desc += '\n\nAvant l’atelier : le déroulé et le diaporama sont sur https://uc95.github.io/jeux-prevention/diaporamas.html';
  var options = { location: lieu, description: desc };
  if (d.inviter && ligne) { options.guests = ligne.valeurs[COL['E-mail'] - 1]; options.sendInvites = true; }
  var ev = cal.createEvent('Atelier « ' + titreAtelier + ' »' + (structure ? ' – ' + structure : ''), deb, fin, options);
  ev.setTag('jp_type', 'atelier'); ev.setTag('jp_theme', theme); ev.setTag('jp_titre', titreAtelier);
  ev.setTag('jp_commune', commune); ev.setTag('jp_public', d.public ? '1' : '0');
  ev.setTag('jp_lieu_public', d.public ? texte_(d.lieuPublic || lieu, 160) : '');
  if (ref) ev.setTag('jp_demande', ref);
  if (dispo && typeEvenement_(dispo) === 'dispo') dispo.deleteEvent();
  if (ligne) majDemande_(ref, { 'Statut': 'Acceptée', 'Atelier prévu le': lisible_(deb), 'Événement': ev.getId() });
  journal_(ref ? 'Demande acceptée' : 'Atelier ajouté', (ref || titreAtelier) + ' – ' + lisible_(deb), par);
  viderCache_();
  return { ok: true, id: ev.getId() };
}

function ligneDemande_(ref) {
  var f = feuille_().getSheetByName('Demandes'), n = f.getLastRow();
  if (n < 2) return null;
  var refs = f.getRange(2, 1, n - 1, 1).getValues();
  for (var i = 0; i < refs.length; i++) if (refs[i][0] === ref) return { ligne: i + 2, valeurs: f.getRange(i + 2, 1, 1, ENTETES.length).getValues()[0] };
  return null;
}
function majDemande_(ref, maj) {
  var l = ligneDemande_(ref);
  if (!l) return null;
  var f = feuille_().getSheetByName('Demandes');
  Object.keys(maj).forEach(function (k) { f.getRange(l.ligne, COL[k]).setValue(cellule_(maj[k])); l.valeurs[COL[k] - 1] = maj[k]; });
  return l.valeurs;
}

function etat_() {
  var cal = agenda_(), ss = feuille_();
  var debut = new Date(Date.now() - 86400000), fin = new Date(Date.now() + 365 * 86400000);
  var dispos = [], ateliers = [];
  cal.getEvents(debut, fin).forEach(function (ev) {
    var t = typeEvenement_(ev);
    var o = { id: ev.getId(), debut: iso_(ev.getStartTime()), fin: iso_(ev.getEndTime()), titre: ev.getTitle(), lieu: ev.getLocation() };
    if (t === 'dispo') { o.statut = ev.getTag('jp_statut') || 'libre'; o.demande = ev.getTag('jp_demande') || ''; o.secteur = ev.getTag('jp_secteur') || ''; dispos.push(o); }
    else if (t === 'atelier') { o.theme = ev.getTag('jp_theme') || ''; o.public = ev.getTag('jp_public') === '1'; o.demande = ev.getTag('jp_demande') || ''; ateliers.push(o); }
  });
  var f = ss.getSheetByName('Demandes'), n = f.getLastRow(), demandes = [];
  if (n >= 2) {
    var depart = Math.max(2, n - 199);
    f.getRange(depart, 1, n - depart + 1, ENTETES.length).getValues().forEach(function (v) {
      if (!v[0]) return;
      var o = {};
      ENTETES.forEach(function (h, i) { o[h] = v[i] instanceof Date ? lisible_(v[i]) : String(v[i]); });
      demandes.push(o);
    });
  }
  demandes.reverse();
  return { ok: true, dispos: dispos, ateliers: ateliers, demandes: demandes, themes: THEMES,
    liens: { feuille: ss.getUrl(), agenda: 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(cal.getId()) } };
}

/* ------------------------------------------------------------------ Conservation des données */
function purgerAnciennesDemandes() {
  var f = feuille_().getSheetByName('Demandes'), n = f.getLastRow();
  if (n < 2) return;
  var limite = new Date(); limite.setFullYear(limite.getFullYear() - DUREE_CONSERVATION_ANS);
  var dates = f.getRange(2, COL['Reçue le'], n - 1, 1).getValues();
  for (var i = dates.length - 1; i >= 0; i--) if (dates[i][0] instanceof Date && dates[i][0] < limite) f.deleteRow(i + 2);
  var cal = agenda_();
  cal.getEvents(new Date(limite.getTime() - 365 * 86400000), limite).forEach(function (ev) {
    if (typeEvenement_(ev) === 'atelier') ev.setDescription('Atelier de prévention seniors – Unis-Cité Val-d’Oise (coordonnées effacées après ' + DUREE_CONSERVATION_ANS + ' ans).');
  });
}
