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
  'autre': 'Autre thème, à définir ensemble'
};
var STATS_ID = '1ejOojQee74i8IXy3jffjTzr8J901kwIQLP0f-Cap0h0';   // fichier des statistiques anonymes (pour le bilan d’atelier)
var SITE = 'https://uc95.github.io/jeux-prevention/';
var EXPEDITEUR = 'Unis-Cité Val-d’Oise – ateliers seniors';
var ADRESSE_ANTENNE = 'Unis-Cité Val-d’Oise, 22 rue de la Voie des Bans, 95100 Argenteuil';
// Nous intervenons seulement dans le Val-d’Oise : les 183 communes du département.
var COMMUNES_95 = ["Ableiges", "Aincourt", "Ambleville", "Amenucourt", "Andilly", "Argenteuil", "Arnouville", "Arronville", "Arthies", "Asnières-sur-Oise", "Attainville", "Auvers-sur-Oise", "Avernes", "Baillet-en-France", "Banthelu", "Beauchamp", "Beaumont-sur-Oise", "Bellefontaine", "Belloy-en-France", "Bernes-sur-Oise", "Berville", "Bessancourt", "Bezons", "Boisemont", "Boissy-l'Aillerie", "Bonneuil-en-France", "Bouffémont", "Bouqueval", "Bray-et-Lû", "Brignancourt", "Bruyères-sur-Oise", "Bréançon", "Buhy", "Butry-sur-Oise", "Béthemont-la-Forêt", "Cergy", "Champagne-sur-Oise", "Charmont", "Chars", "Chaumontel", "Chaussy", "Chauvry", "Chennevières-lès-Louvres", "Châtenay-en-France", "Chérence", "Cléry-en-Vexin", "Commeny", "Condécourt", "Cormeilles-en-Parisis", "Cormeilles-en-Vexin", "Courcelles-sur-Viosne", "Courdimanche", "Deuil-la-Barre", "Domont", "Eaubonne", "Enghien-les-Bains", "Ennery", "Ermont", "Fontenay-en-Parisis", "Fosses", "Franconville", "Frouville", "Frémainville", "Frémécourt", "Frépillon", "Garges-lès-Gonesse", "Genainville", "Gonesse", "Goussainville", "Grisy-les-Plâtres", "Groslay", "Guiry-en-Vexin", "Génicourt", "Haravilliers", "Haute-Isle", "Herblay-sur-Seine", "Hodent", "Hédouville", "Hérouville-en-Vexin", "Jagny-sous-Bois", "Jouy-le-Moutier", "L'Isle-Adam", "La Chapelle-en-Vexin", "La Frette-sur-Seine", "La Roche-Guyon", "Labbeville", "Lassy", "Le Bellay-en-Vexin", "Le Heaulme", "Le Mesnil-Aubry", "Le Perchay", "Le Plessis-Bouchard", "Le Plessis-Gassot", "Le Plessis-Luzarches", "Le Thillay", "Livilliers", "Longuesse", "Louvres", "Luzarches", "Maffliers", "Magny-en-Vexin", "Mareil-en-France", "Margency", "Marines", "Marly-la-Ville", "Maudétour-en-Vexin", "Menouville", "Menucourt", "Moisselles", "Montgeroult", "Montigny-lès-Cormeilles", "Montlignon", "Montmagny", "Montmorency", "Montreuil-sur-Epte", "Montsoult", "Mours", "Moussy", "Mériel", "Méry-sur-Oise", "Nerville-la-Forêt", "Nesles-la-Vallée", "Neuilly-en-Vexin", "Neuville-sur-Oise", "Nointel", "Noisy-sur-Oise", "Nucourt", "Omerville", "Osny", "Parmain", "Persan", "Pierrelaye", "Piscop", "Pontoise", "Presles", "Puiseux-Pontoise", "Puiseux-en-France", "Roissy-en-France", "Ronquerolles", "Sagy", "Saint-Brice-sous-Forêt", "Saint-Clair-sur-Epte", "Saint-Cyr-en-Arthies", "Saint-Gervais", "Saint-Gratien", "Saint-Leu-la-Forêt", "Saint-Martin-du-Tertre", "Saint-Ouen-l'Aumône", "Saint-Prix", "Saint-Witz", "Sannois", "Santeuil", "Sarcelles", "Seraincourt", "Seugy", "Soisy-sous-Montmorency", "Survilliers", "Taverny", "Theuville", "Théméricourt", "Us", "Vallangoujard", "Valmondois", "Vaudherland", "Vauréal", "Viarmes", "Vienne-en-Arthies", "Vigny", "Villaines-sous-Bois", "Villeron", "Villers-en-Arthies", "Villiers-Adam", "Villiers-le-Bel", "Villiers-le-Sec", "Vémars", "Vétheuil", "Wy-dit-Joli-Village", "Écouen", "Épiais-Rhus", "Épiais-lès-Louvres", "Épinay-Champlâtreux", "Éragny-sur-Oise", "Ézanville"];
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
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'envoyerRappels') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('envoyerRappels').timeBased().everyDays(1).atHour(8).inTimezone(FUSEAU).create();
  prospection_();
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

function sansAccents_(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’'\-]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase(); }
function communeDu95_(nom) {
  var n = sansAccents_(nom).replace(/^(st|ste) /, function (m) { return m === 'st ' ? 'saint ' : 'sainte '; }).replace(/ \d{5}$/, '').replace(/^\d{5} /, '');
  for (var i = 0; i < COMMUNES_95.length; i++) if (sansAccents_(COMMUNES_95[i]) === n) return COMMUNES_95[i];
  return '';
}
function plageLisible_(deb, fin) {
  var j = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][Number(Utilities.formatDate(deb, FUSEAU, 'u')) % 7];
  var m = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][Number(Utilities.formatDate(deb, FUSEAU, 'M')) - 1];
  function h(d) { var t = Utilities.formatDate(d, FUSEAU, 'H:mm'); return t.replace(':00', ' h').replace(':', ' h '); }
  return j + ' ' + Number(Utilities.formatDate(deb, FUSEAU, 'd')) + ' ' + m + ' ' + Utilities.formatDate(deb, FUSEAU, 'yyyy') + ', de ' + h(deb) + ' à ' + h(fin);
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
  if (d.cycle) themes = ['arnaques', 'chutes', 'ia'];
  if (!themes.length) manque.push('themes');
  if (!d.accord) manque.push('accord');
  if (manque.length) return { ok: false, erreur: 'champs', champs: manque };
  var commune = communeDu95_(champs.commune);
  if (!commune) return { ok: false, erreur: 'zone' };
  champs.commune = commune;
  if (!compter_('demandes_' + email, 4, 86400)) return { ok: false, erreur: 'trop' };

  var ref = 'D-' + Utilities.formatDate(new Date(), FUSEAU, 'yyMMdd') + '-' + Math.floor(1000 + Math.random() * 9000);
  var ids = (Array.isArray(d.creneaux) ? d.creneaux : (d.creneau ? [d.creneau] : [])).slice(0, 6);
  var lisibles = [], evIds = [], cal = agenda_();
  ids.forEach(function (id) {
    var ev = null;
    try { ev = cal.getEventById(texte_(id, 200)); } catch (err) { ev = null; }
    if (ev && typeEvenement_(ev) === 'dispo' && ev.getStartTime() > new Date()) {
      var l = plageLisible_(ev.getStartTime(), ev.getEndTime());
      if (ev.getTag('jp_statut') !== 'demande') {
        ev.setTag('jp_type', 'dispo'); ev.setTag('jp_statut', 'demande'); ev.setTag('jp_demande', ref);
        ev.setTitle('Disponible – demande en attente (' + champs.structure + ', ' + ref + ')');
        evIds.push(ev.getId());
      } else l += ' (déjà demandé par une autre structure)';
      lisibles.push(l);
    } else lisibles.push('(un créneau n’est plus disponible)');
  });
  var ateliers = (d.cycle ? 'Cycle de 3 ateliers : ' : '') + themes.map(function (t) { return THEMES[t]; }).join(' ; ');
  var f = feuille_().getSheetByName('Demandes');
  var ligne = [ref, new Date(), 'Nouvelle', champs.structure, champs.type, champs.commune, champs.contact, email, champs.telephone,
    ateliers, lisibles.join(' ; '), champs.dates, champs.participants, champs.lieu, champs.equipement,
    champs.message, '', '', evIds.join(' ')].map(function (v) { return v instanceof Date ? v : cellule_(v); });
  f.appendRow(ligne);
  viderCache_();
  var equipe = Session.getEffectiveUser().getEmail();
  try {
    MailApp.sendEmail(equipe, 'Nouvelle demande d’atelier : ' + champs.structure + ' (' + champs.commune + ')',
      'Nouvelle demande d’atelier sur le site des jeux de prévention.\n\n' +
      'Référence : ' + ref + '\nStructure : ' + champs.structure + ' (' + champs.type + ', ' + champs.commune + ')\n' +
      'Ateliers : ' + ateliers + '\nCréneaux : ' + (lisibles.join(' ; ') || '—') + '\nAutres dates : ' + (champs.dates || '—') + '\n\n' +
      'Les coordonnées du contact et le message sont dans l’espace volontaires : ' + SITE + 'volontaires.html\n' +
      'Un accusé de réception a été envoyé au contact. Recontactez-le au plus vite.');
  } catch (err) { /* quota e-mail atteint : la demande est quand même enregistrée */ }
  try { accuseReception_(email, ref, champs, ateliers, lisibles, equipe); } catch (err) { /* idem */ }
  return { ok: true, ref: ref };
}

/* ------------------------------------------------------------------ E-mails aux partenaires */
function echapper_(t) { return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function mailHtml_(titre, paragraphes) {
  return '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1F2A44;max-width:620px">' +
    '<div style="background:#F39200;padding:14px 18px;border-radius:12px 12px 0 0;font-weight:bold;font-size:18px">Unis-Cité Val-d’Oise – Ateliers de prévention seniors</div>' +
    '<div style="border:2px solid #F39200;border-top:0;padding:18px;border-radius:0 0 12px 12px">' +
    '<h1 style="font-size:20px;margin:0 0 12px">' + echapper_(titre) + '</h1>' +
    paragraphes.map(function (p) { return p.indexOf('<') === 0 ? p : '<p style="margin:0 0 12px">' + echapper_(p).replace(/\n/g, '<br>') + '</p>'; }).join('') +
    '<p style="margin:18px 0 0;font-size:13px;color:#555">' + echapper_(ADRESSE_ANTENNE) + ' – <a href="' + SITE + '">' + SITE + '</a><br>' +
    'Vos coordonnées servent seulement à organiser les ateliers ; elles sont effacées 3 ans après votre demande. Pour les voir, les corriger ou les effacer : répondez à ce message, ou écrivez à dpo@uniscite.fr.</p>' +
    '</div></div>';
}
function liste_(items) { return '<ul style="margin:0 0 12px;padding-left:22px">' + items.map(function (i) { return '<li>' + echapper_(i) + '</li>'; }).join('') + '</ul>'; }
function texteBrut_(titre, paragraphes) {
  return titre + '\n\n' + paragraphes.map(function (p) { return p.indexOf('<ul') === 0 ? p.replace(/<li>/g, '- ').replace(/<\/li>/g, '\n').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&') : p; }).join('\n\n') +
    '\n\n' + ADRESSE_ANTENNE + ' – ' + SITE;
}
function envoyer_(a, sujet, titre, paragraphes, piecesJointes) {
  var opts = { to: a, subject: sujet, name: EXPEDITEUR, replyTo: Session.getEffectiveUser().getEmail(),
    body: texteBrut_(titre, paragraphes), htmlBody: mailHtml_(titre, paragraphes) };
  if (piecesJointes && piecesJointes.length) opts.attachments = piecesJointes;
  MailApp.sendEmail(opts);
}
var MATERIEL = ['Une salle avec des chaises, et une table pour notre ordinateur',
  'Une prise électrique',
  'Si possible : un vidéoprojecteur ou une grande télévision avec une prise HDMI (dites-nous si vous n’en avez pas)',
  'Internet n’est pas obligatoire : les jeux marchent aussi hors connexion',
  'Un groupe de 6 à 15 personnes, invitées par vos soins'];

function accuseReception_(email, ref, champs, ateliers, lisibles, equipe) {
  envoyer_(email, 'Votre demande d’atelier est bien reçue (' + ref + ') – Unis-Cité Val-d’Oise',
    'Merci, votre demande est bien reçue !', [
      'Bonjour ' + champs.contact + ',',
      'Nous avons bien reçu la demande d’atelier de ' + champs.structure + ' (' + champs.commune + '). Un volontaire en service civique vous recontacte au plus vite, par e-mail ou par téléphone, pour tout caler avec vous.',
      'Votre demande (référence ' + ref + ') :',
      liste_(['Atelier(s) : ' + ateliers].concat(lisibles.length ? ['Créneau(x) choisi(s) : ' + lisibles.join(' ; ')] : [])
        .concat(champs.dates ? ['Vos dates possibles : ' + champs.dates] : [])),
      'Pour préparer la suite, voici ce dont nous aurons besoin sur place :',
      liste_(MATERIEL),
      'Une question ? Répondez simplement à cet e-mail.',
      'À très bientôt,\nL’équipe des volontaires Unis-Cité Val-d’Oise'
    ]);
}

// Affiche A4 personnalisée (une page par séance), en PDF.
// Le convertisseur PDF de Google ignore une partie du CSS (fonds, arrondis) : mise en page en tableaux, couleurs en « bgcolor ».
function affichePdf_(seances, structure) {
  var pages = seances.map(function (s, i) {
    var quand = s.quand.charAt(0).toUpperCase() + s.quand.slice(1);
    return '<table width="100%" cellpadding="0" cellspacing="0" style="font-family:Arial,sans-serif;color:#1F2A44;' + (i < seances.length - 1 ? 'page-break-after:always;' : '') + '">' +
      '<tr><td bgcolor="#F39200" align="center" style="padding:28pt 16pt">' +
        '<div style="font-size:20pt;font-weight:bold;letter-spacing:1pt">ATELIER GRATUIT POUR LES SENIORS</div>' +
        '<div style="font-size:38pt;font-weight:bold;line-height:1.15;margin-top:12pt">' + echapper_(s.titre) + '</div></td></tr>' +
      '<tr><td align="center" style="padding:34pt 20pt 6pt"><div style="font-size:30pt;font-weight:bold;line-height:1.25">' + echapper_(quand) + '</div></td></tr>' +
      '<tr><td align="center" style="padding:4pt 20pt 26pt"><div style="font-size:22pt">' + echapper_(s.lieu || structure) + '</div></td></tr>' +
      '<tr><td align="center" style="padding:0 40pt 30pt"><div style="font-size:19pt;line-height:1.45">Des jeux en groupe sur grand écran, pour apprendre les bons réflexes et poser toutes vos questions.<br><b>Aucune connaissance en informatique n’est nécessaire.</b></div></td></tr>' +
      '<tr><td align="center" style="padding:0 60pt 34pt"><table width="100%" cellpadding="16" cellspacing="0" border="3" bordercolor="#1F2A44" style="border:3pt solid #1F2A44"><tr><td bgcolor="#FFF4E0" align="center" style="font-size:20pt;line-height:1.4">Renseignements et inscription :<br><b>' + echapper_(structure) + '</b></td></tr></table></td></tr>' +
      '<tr><td bgcolor="#1F2A44" align="center" style="padding:16pt;color:#FFFFFF"><div style="font-size:14pt;color:#FFFFFF">Animé par les volontaires en service civique d’Unis-Cité Val-d’Oise</div>' +
        '<div style="font-size:13pt;color:#FFFFFF;margin-top:4pt">Rejouez chez vous, gratuitement : uc95.github.io/jeux-prevention</div></td></tr></table>';
  }).join('');
  var html = '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:14mm}body{margin:0}</style></head><body>' + pages + '</body></html>';
  return Utilities.newBlob(html, 'text/html', 'affiche.html').getAs('application/pdf').setName('Affiche-atelier-Unis-Cite.pdf');
}

function envoyerKit_(ligne, seances) {
  var v = ligne.valeurs, email = v[COL['E-mail'] - 1], structure = v[COL['Structure'] - 1];
  if (!email) return false;
  var lignes = seances.map(function (s) { return s.titre + ' : ' + s.quand + (s.lieu ? ' – ' + s.lieu : ''); });
  envoyer_(email, (seances.length > 1 ? 'Vos ateliers sont confirmés' : 'Votre atelier est confirmé') + ' – Unis-Cité Val-d’Oise',
    seances.length > 1 ? 'Vos ateliers sont confirmés !' : 'Votre atelier est confirmé !', [
      'Bonjour ' + v[COL['Contact'] - 1] + ',',
      'Bonne nouvelle : ' + (seances.length > 1 ? 'les ateliers sont confirmés' : 'l’atelier est confirmé') + ' pour ' + structure + '.',
      liste_(lignes),
      'Vous trouverez en pièce jointe une affiche à imprimer et à mettre dans vos locaux' + (seances.length > 1 ? ' (une page par atelier)' : '') + '.',
      'Pour inviter les participants, vous pouvez reprendre ce petit texte :',
      '<blockquote style="margin:0 0 12px;padding:10px 14px;background:#FFF4E0;border-left:4px solid #F39200">' + echapper_(
        'Atelier gratuit « ' + seances[0].titre + ' » le ' + seances[0].quand + '. Des jeux en groupe sur grand écran pour apprendre les bons réflexes, animés par les volontaires d’Unis-Cité. Aucune connaissance en informatique n’est nécessaire. Inscription auprès de ' + structure + '.') + '</blockquote>',
      'Le jour J, nous arrivons environ 15 minutes avant pour nous installer. Merci de prévoir :',
      liste_(MATERIEL),
      'Nous vous enverrons un petit rappel 2 jours avant. Un empêchement ? Répondez simplement à cet e-mail.',
      'À très bientôt,\nL’équipe des volontaires Unis-Cité Val-d’Oise'
    ], [affichePdf_(seances, structure)]);
  return true;
}

// Chaque matin : rappel aux partenaires dont l’atelier a lieu dans 2 jours (et copie à l’équipe).
function envoyerRappels() {
  var cal = agenda_(), j2 = new Date(Date.now() + 2 * 86400000), jour = Utilities.formatDate(j2, FUSEAU, 'yyyy-MM-dd');
  var debut = dateParis_(jour, '00:00'), fin = dateParis_(jour, '23:59');
  var equipe = Session.getEffectiveUser().getEmail(), resume = [];
  cal.getEvents(debut, fin).forEach(function (ev) {
    if (typeEvenement_(ev) !== 'atelier' || ev.getTag('jp_rappel') === '1') return;
    var quand = plageLisible_(ev.getStartTime(), ev.getEndTime()), titre = ev.getTag('jp_titre') || ev.getTitle();
    resume.push(titre + ' – ' + quand + (ev.getLocation() ? ' – ' + ev.getLocation() : ''));
    var ref = ev.getTag('jp_demande'), ligne = ref ? ligneDemande_(ref) : null;
    if (ligne && ligne.valeurs[COL['E-mail'] - 1] && ['Annulée', 'Refusée'].indexOf(ligne.valeurs[COL['Statut'] - 1]) < 0) {
      try {
        envoyer_(ligne.valeurs[COL['E-mail'] - 1], 'Rappel : atelier « ' + titre + ' » ' + quand.split(',')[0] + ' – Unis-Cité Val-d’Oise', 'Rappel : votre atelier approche !', [
          'Bonjour ' + ligne.valeurs[COL['Contact'] - 1] + ',',
          'Petit rappel : l’atelier « ' + titre + ' » a lieu ' + quand + (ev.getLocation() ? ', ' + ev.getLocation() : '') + '.',
          'Nous arriverons environ 15 minutes avant pour nous installer. Merci de prévoir :',
          liste_(MATERIEL),
          'Un empêchement ? Répondez à cet e-mail le plus tôt possible.',
          'À après-demain !\nL’équipe des volontaires Unis-Cité Val-d’Oise']);
      } catch (e) { /* quota */ }
    }
    ev.setTag('jp_rappel', '1');
  });
  if (resume.length) try { MailApp.sendEmail(equipe, 'Ateliers dans 2 jours (' + jour + ')', 'Ateliers prévus dans 2 jours :\n\n- ' + resume.join('\n- ') + '\n\nLes partenaires ont reçu un rappel. Pensez au matériel et au déroulé : ' + SITE + 'atelier.html#deroules'); } catch (e) { /* quota */ }
}

/* ------------------------------------------------------------------ Bilan d’atelier (résultats avant / après) */
function resultatsAtelier_(ev) {
  var theme = ev.getTag('jp_theme'), jeu = 'sondage-' + theme;
  var a = new Date(ev.getStartTime().getTime() - 30 * 60000), b = new Date(ev.getEndTime().getTime() + 90 * 60000);
  var res = { avant: [0, 0], apres: [0, 0], questions: {}, participants: 0 };
  try {
    var f = SpreadsheetApp.openById(STATS_ID).getSheetByName('Événements'), n = f.getLastRow();
    if (n < 2) return res;
    var depart = Math.max(2, n - 5000);
    f.getRange(depart, 1, n - depart + 1, 10).getValues().forEach(function (r) {
      var quand = r[0] instanceof Date ? r[0] : new Date(r[0]);
      if (!(quand >= a && quand <= b) || r[2] !== jeu || r[3] !== 'vote') return;
      var q = String(r[4]), phase = q.indexOf('Avant :') === 0 ? 'avant' : q.indexOf('Après :') === 0 ? 'apres' : '';
      if (!phase) return;
      var val = Number(r[6]) || 0, max = Number(r[7]) || 0;
      res[phase][0] += val; res[phase][1] += max;
      res.participants = Math.max(res.participants, max);
      var nom = q.replace(/^(Avant|Après) : /, '');
      res.questions[nom] = res.questions[nom] || { avant: null, apres: null };
      res.questions[nom][phase] = max ? Math.round(100 * val / max) : null;
    });
  } catch (e) { res.erreur = 'stats'; }
  return res;
}
function pct_(x) { return x[1] ? Math.round(100 * x[0] / x[1]) + ' %' : '—'; }

function bilanPdf_(ev, structure, participants, commentaire, res) {
  var titre = ev.getTag('jp_titre') || ev.getTitle(), quand = plageLisible_(ev.getStartTime(), ev.getEndTime());
  var lignes = Object.keys(res.questions).map(function (q) {
    var r = res.questions[q];
    return '<tr><td style="padding:8px;border:1px solid #ccc">' + echapper_(q) + '</td><td style="padding:8px;border:1px solid #ccc;text-align:center">' + (r.avant === null ? '—' : r.avant + ' %') +
      '</td><td style="padding:8px;border:1px solid #ccc;text-align:center"><b>' + (r.apres === null ? '—' : r.apres + ' %') + '</b></td></tr>';
  }).join('');
  var html = '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:16mm}</style></head><body style="font-family:Arial,sans-serif;color:#1F2A44;font-size:14px">' +
    '<table width="100%" cellpadding="12" cellspacing="0"><tr><td bgcolor="#F39200" style="font-size:18pt;font-weight:bold">Bilan d’atelier – Unis-Cité Val-d’Oise</td></tr></table>' +
    '<h1 style="font-size:22px;margin:18px 0 4px">' + echapper_(titre) + '</h1><p style="margin:0 0 14px">' + echapper_(quand) + ' – ' + echapper_(structure) + (ev.getLocation() ? ' – ' + echapper_(ev.getLocation()) : '') + '</p>' +
    '<table style="border-collapse:collapse;width:100%;margin-bottom:16px"><tr><td style="padding:10px;border:1px solid #ccc;width:33%"><div style="font-size:12px">Participants</div><div style="font-size:26px;font-weight:bold">' + (participants || '—') + '</div></td>' +
    '<td style="padding:10px;border:1px solid #ccc;width:33%"><div style="font-size:12px">Bonnes réponses au début</div><div style="font-size:26px;font-weight:bold">' + pct_(res.avant) + '</div></td>' +
    '<td bgcolor="#E3F5E8" style="padding:10px;border:1px solid #ccc"><div style="font-size:12px">Bonnes réponses à la fin</div><div style="font-size:26px;font-weight:bold;color:#1d7a3a">' + pct_(res.apres) + '</div></td></tr></table>' +
    (lignes ? '<h2 style="font-size:16px">Les questions posées au début et à la fin (à main levée)</h2><table style="border-collapse:collapse;width:100%"><tr style="background:#FFF4E0"><th style="padding:8px;border:1px solid #ccc;text-align:left">Question</th><th style="padding:8px;border:1px solid #ccc">Au début</th><th style="padding:8px;border:1px solid #ccc">À la fin</th></tr>' + lignes + '</table>' : '') +
    (commentaire ? '<h2 style="font-size:16px">Le mot des volontaires</h2><p>' + echapper_(commentaire).replace(/\n/g, '<br>') + '</p>' : '') +
    '<h2 style="font-size:16px">Et après ?</h2><p>Les participants peuvent rejouer chez eux, gratuitement et sans inscription : <b>uc95.github.io/jeux-prevention</b>. Nous pouvons revenir pour un autre atelier : arnaques, chutes, intelligence artificielle.</p>' +
    '<p style="font-size:12px;color:#555;margin-top:24px">Résultats anonymes, comptés à main levée par les volontaires. ' + echapper_(ADRESSE_ANTENNE) + '.</p></body></html>';
  return Utilities.newBlob(html, 'text/html', 'bilan.html').getAs('application/pdf').setName('Bilan-atelier-' + Utilities.formatDate(ev.getStartTime(), FUSEAU, 'yyyy-MM-dd') + '.pdf');
}

/* ------------------------------------------------------------------ Prospection (CCAS et mairies du Val-d’Oise) */
var ENTETES_PROSPECTS = ['Commune', 'Type', 'Nom', 'E-mail', 'Téléphone', 'Site', 'Adresse', 'Statut', 'Contacté le', 'Notes'];
function prospection_() {
  var ss = feuille_(), f = ss.getSheetByName('Prospection');
  if (!f) {
    f = ss.insertSheet('Prospection');
    f.getRange(1, 1, 1, ENTETES_PROSPECTS.length).setValues([ENTETES_PROSPECTS]).setFontWeight('bold').setBackground('#FDE7C8');
    f.setFrozenRows(1);
    f.getRange(2, 8, 1000, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['À contacter', 'Contacté', 'Intéressé', 'Atelier demandé', 'Pas intéressé'], true).build());
  }
  return f;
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
    case 'v-bilan': {
      var eb = cal.getEventById(texte_(d.id, 200));
      if (!eb || typeEvenement_(eb) !== 'atelier') return { ok: false, erreur: 'introuvable' };
      var res = resultatsAtelier_(eb), refB = eb.getTag('jp_demande'), lb = refB ? ligneDemande_(refB) : null;
      if (!d.envoyer) return { ok: true, resultats: res, contact: lb ? lb.valeurs[COL['E-mail'] - 1] : '' };
      var structureB = lb ? lb.valeurs[COL['Structure'] - 1] : texte_(d.structure, 120);
      var pdf = bilanPdf_(eb, structureB, texte_(d.participants, 10) || res.participants, texteLong_(d.commentaire, 1200), res);
      var dest = lb ? lb.valeurs[COL['E-mail'] - 1] : '';
      if (dest) envoyer_(dest, 'Bilan de l’atelier « ' + (eb.getTag('jp_titre') || eb.getTitle()) + ' » – Unis-Cité Val-d’Oise', 'Merci pour votre accueil !', [
        'Bonjour ' + lb.valeurs[COL['Contact'] - 1] + ',',
        'Merci d’avoir accueilli l’atelier « ' + (eb.getTag('jp_titre') || eb.getTitle()) + ' » ' + plageLisible_(eb.getStartTime(), eb.getEndTime()) + '.',
        'Vous trouverez en pièce jointe le bilan : le nombre de participants et ce que le groupe a retenu, entre les questions du début et celles de la fin. Vous pouvez l’utiliser dans votre propre bilan d’activité.',
        'Les participants peuvent rejouer chez eux, gratuitement : ' + SITE,
        'Un autre atelier vous ferait plaisir ? Répondez simplement à cet e-mail, ou choisissez une date sur ' + SITE + 'agenda.html',
        'Bien cordialement,\nL’équipe des volontaires Unis-Cité Val-d’Oise'], [pdf]);
      else MailApp.sendEmail({ to: Session.getEffectiveUser().getEmail(), subject: 'Bilan d’atelier (sans contact partenaire)', body: 'Le bilan est en pièce jointe.', attachments: [pdf], name: EXPEDITEUR });
      eb.setTag('jp_bilan', '1');
      if (lb) majDemande_(refB, { 'Statut': 'Réalisée', 'Suivi': (lb.valeurs[COL['Suivi'] - 1] ? lb.valeurs[COL['Suivi'] - 1] + ' | ' : '') + 'Bilan envoyé le ' + lisible_(new Date()) });
      journal_('Bilan envoyé', (refB || '') + ' ' + lisible_(eb.getStartTime()), par);
      return { ok: true, envoye: dest || 'équipe' };
    }
    case 'v-prospects': {
      var fp = prospection_(), np = fp.getLastRow(), lignesP = [];
      if (np >= 2) fp.getRange(2, 1, np - 1, ENTETES_PROSPECTS.length).getValues().forEach(function (r, i) {
        var o = { ligne: i + 2 }; ENTETES_PROSPECTS.forEach(function (h, k) { o[h] = r[k] instanceof Date ? lisible_(r[k]) : String(r[k]); }); lignesP.push(o);
      });
      return { ok: true, prospects: lignesP };
    }
    case 'v-prospects-import': {
      var fi = prospection_(), ni = fi.getLastRow(), deja = {};
      if (ni >= 2) fi.getRange(2, 1, ni - 1, 3).getValues().forEach(function (r) { deja[r[0] + '|' + r[1] + '|' + r[2]] = true; });
      var nouv = (Array.isArray(d.lignes) ? d.lignes : []).slice(0, 600).map(function (r) {
        return [texte_(r.commune, 80), texte_(r.type, 20), texte_(r.nom, 160), texte_(r.email, 120), texte_(r.telephone, 40), texte_(r.site, 200), texte_(r.adresse, 200), 'À contacter', '', ''];
      }).filter(function (r) { var k = r[0] + '|' + r[1] + '|' + r[2]; if (!r[0] || deja[k]) return false; deja[k] = true; return true; })
        .map(function (r) { return r.map(cellule_); });
      if (nouv.length) fi.getRange(fi.getLastRow() + 1, 1, nouv.length, ENTETES_PROSPECTS.length).setValues(nouv);
      fi.sort(1);
      return { ok: true, ajoutes: nouv.length };
    }
    case 'v-prospect-maj': {
      var fm = prospection_(), lm = Number(d.ligne);
      if (!(lm >= 2 && lm <= fm.getLastRow())) return { ok: false, erreur: 'introuvable' };
      var st2 = texte_(d.statut, 20);
      if (['À contacter', 'Contacté', 'Intéressé', 'Atelier demandé', 'Pas intéressé'].indexOf(st2) < 0) return { ok: false, erreur: 'statut' };
      fm.getRange(lm, 8).setValue(st2);
      if (st2 === 'Contacté' && !fm.getRange(lm, 9).getValue()) fm.getRange(lm, 9).setValue(new Date());
      if (d.notes !== undefined) fm.getRange(lm, 10).setValue(cellule_(texteLong_(d.notes, 500)));
      return { ok: true };
    }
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

function liberer_(evIds, ref) {
  String(evIds || '').split(/\s+/).filter(String).forEach(function (evId) {
    try {
      var ev = agenda_().getEventById(evId);
      if (ev && typeEvenement_(ev) === 'dispo' && ev.getTag('jp_demande') === ref) {
        ev.setTag('jp_statut', 'libre'); ev.deleteTag('jp_demande');
        ev.setTitle('Disponible – atelier Unis-Cité' + (ev.getTag('jp_secteur') ? ' (' + ev.getTag('jp_secteur') + ')' : ''));
      }
    } catch (e) { /* rien */ }
  });
}

function accepter_(d, par) {
  var cal = agenda_(), ref = texte_(d.ref, 30), ligne = null;
  if (ref) { ligne = ligneDemande_(ref); if (!ligne) return { ok: false, erreur: 'introuvable' }; }
  // Séances : [{creneau, date, debut, fin, theme}] ; l’ancien format (un seul créneau) reste accepté.
  var liste = Array.isArray(d.seances) && d.seances.length ? d.seances.slice(0, 6) : [{ creneau: d.creneau, date: d.date, debut: d.debut, fin: d.fin, theme: d.theme }];
  var prevues = [];
  for (var i = 0; i < liste.length; i++) {
    var s = liste[i], dispo = s.creneau ? cal.getEventById(texte_(s.creneau, 200)) : null, deb, fin;
    if (dispo && !s.date) { deb = dispo.getStartTime(); fin = dispo.getEndTime(); }
    else { deb = dateParis_(s.date, s.debut); fin = dateParis_(s.date, s.fin); }
    var hOk = horairesOk_(deb, fin);
    if (hOk !== true) return { ok: false, erreur: hOk, seance: i + 1 };
    prevues.push({ dispo: dispo, deb: deb, fin: fin, theme: THEMES[s.theme] ? s.theme : 'autre' });
  }
  var v = ligne ? ligne.valeurs : null;
  var structure = v ? v[COL['Structure'] - 1] : texte_(d.structure, 120);
  var commune = texte_(d.commune, 60) || (v ? v[COL['Commune'] - 1] : '');
  var lieu = texte_(d.lieu, 200) || (v ? v[COL['Lieu'] - 1] : '');
  var crees = [], utilises = {};
  prevues.forEach(function (p) {
    var titreAtelier = (prevues.length === 1 && texte_(d.titre, 120)) || THEMES[p.theme];
    var desc = 'Atelier de prévention seniors – Unis-Cité Val-d’Oise\nThème : ' + titreAtelier + '\n';
    if (v) desc += '\nDemande ' + ref + '\nStructure : ' + v[COL['Structure'] - 1] + ' (' + v[COL['Type'] - 1] + ')\nContact : ' + v[COL['Contact'] - 1] +
      ' – ' + v[COL['E-mail'] - 1] + (v[COL['Téléphone'] - 1] ? ' – ' + v[COL['Téléphone'] - 1] : '') +
      '\nParticipants : ' + (v[COL['Participants'] - 1] || '?') + '\nÉquipement : ' + (v[COL['Équipement'] - 1] || '?');
    desc += '\n\nAvant l’atelier : le déroulé et le diaporama sont sur ' + SITE + 'atelier.html';
    var options = { location: lieu, description: desc };
    if (d.inviter && v) { options.guests = v[COL['E-mail'] - 1]; options.sendInvites = true; }
    var ev = cal.createEvent('Atelier « ' + titreAtelier + ' »' + (structure ? ' – ' + structure : ''), p.deb, p.fin, options);
    ev.setTag('jp_type', 'atelier'); ev.setTag('jp_theme', p.theme); ev.setTag('jp_titre', titreAtelier);
    ev.setTag('jp_commune', commune); ev.setTag('jp_public', d.public ? '1' : '0');
    ev.setTag('jp_lieu_public', d.public ? texte_(d.lieuPublic || lieu, 160) : '');
    if (ref) ev.setTag('jp_demande', ref);
    if (p.dispo && typeEvenement_(p.dispo) === 'dispo') { utilises[p.dispo.getId()] = true; p.dispo.deleteEvent(); }
    crees.push({ id: ev.getId(), titre: titreAtelier, quand: plageLisible_(p.deb, p.fin), lieu: lieu, deb: p.deb });
  });
  var kit = false;
  if (ligne) {
    liberer_(String(v[COL['Événement'] - 1] || '').split(/\s+/).filter(function (x) { return x && !utilises[x]; }).join(' '), ref);
    majDemande_(ref, { 'Statut': 'Acceptée', 'Atelier prévu le': crees.map(function (c) { return lisible_(c.deb); }).join(' ; '), 'Événement': crees.map(function (c) { return c.id; }).join(' ') });
    if (d.kit) { try { kit = envoyerKit_(ligne, crees); } catch (e) { kit = false; } }
  }
  journal_(ref ? 'Demande acceptée (' + crees.length + ' séance' + (crees.length > 1 ? 's' : '') + ')' : 'Atelier ajouté', (ref || crees[0].titre) + ' – ' + crees.map(function (c) { return lisible_(c.deb); }).join(', '), par);
  viderCache_();
  return { ok: true, ids: crees.map(function (c) { return c.id; }), kit: kit };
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
  var debut = new Date(Date.now() - 60 * 86400000), fin = new Date(Date.now() + 365 * 86400000);
  var dispos = [], ateliers = [];
  cal.getEvents(debut, fin).forEach(function (ev) {
    var t = typeEvenement_(ev);
    var o = { id: ev.getId(), debut: iso_(ev.getStartTime()), fin: iso_(ev.getEndTime()), titre: ev.getTitle(), lieu: ev.getLocation() };
    if (t === 'dispo' && ev.getEndTime() < new Date()) return;
    if (t === 'dispo') { o.statut = ev.getTag('jp_statut') || 'libre'; o.demande = ev.getTag('jp_demande') || ''; o.secteur = ev.getTag('jp_secteur') || ''; dispos.push(o); }
    else if (t === 'atelier') { o.theme = ev.getTag('jp_theme') || ''; o.public = ev.getTag('jp_public') === '1'; o.demande = ev.getTag('jp_demande') || ''; o.bilan = ev.getTag('jp_bilan') === '1'; ateliers.push(o); }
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
