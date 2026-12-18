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
// Garde-fous : pas de changement de dernière minute.
var DELAI_MODIF_JOURS = 7;    // un partenaire peut reporter ou annuler en ligne jusqu’à 7 jours avant ; après, il appelle l’équipe
var DELAI_RESA_JOURS = 14;    // une nouvelle date (demande ou report) commence au moins 14 jours plus tard : le temps d’inviter les participants
var REPORTS_MAX = 1;          // un seul report en ligne par atelier ; ensuite, on en parle au téléphone
var TELEPHONES = '06 12 28 93 14 (Nina) ou 06 63 98 62 25 (Virasay)';
var DEBUT_MISSION = '2026-10-01';
var TRANCHES_AGE = ['moins de 60 ans', '60 à 74 ans', '75 à 84 ans', '85 ans et plus'];   // feuille de présence (papier/Feuille-de-presence.pdf)
var FEUILLE_PRESENCE = 'papier/Feuille-de-presence.pdf';   // début des chiffres publics et du rapport d’activité
var RELANCE_JOURS = 14;       // prospection : relancer une structure contactée sans réponse après 14 jours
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
function viderCache_() {
  CacheService.getScriptCache().remove('flux_ics'); CacheService.getScriptCache().remove('agenda_public'); }
function compter_(cle, max, secondes) {
  var c = CacheService.getScriptCache(), n = Number(c.get(cle) || 0) + 1;
  c.put(cle, String(n), secondes);
  return n <= max;
}
// Liens personnels envoyés aux partenaires (suivre, reporter ou annuler sa demande ; donner son avis).
// Le jeton est une signature de la référence : sans lui, impossible d’agir sur la demande d’un autre.
function secret_() {
  var p = PropertiesService.getScriptProperties(), s = p.getProperty('LIEN_SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('LIEN_SECRET', s); }
  return s;
}
function jeton_(ref, usage) {
  var sig = Utilities.computeHmacSha256Signature((usage || 'gerer') + '|' + ref, secret_(), Utilities.Charset.UTF_8);
  return Utilities.base64EncodeWebSafe(sig).replace(/=+$/, '').slice(0, 22);
}
function jetonOk_(ref, k, usage) { return !!ref && typeof k === 'string' && k.length === 22 && k === jeton_(ref, usage); }
// Référence et jeton après le « # » : les bloqueurs de pub (uBlock, Firefox…) retirent souvent « ?ref=… » des adresses,
// mais ne touchent pas à la partie après le « # » (qui, en plus, n’est jamais envoyée au serveur du site).
function lienGestion_(ref) { return SITE + 'gerer.html#d=' + encodeURIComponent(ref) + '&k=' + jeton_(ref, 'gerer'); }
function lienReprise_(ref) { return SITE + 'agenda.html#reprise=' + encodeURIComponent(ref) + '&k=' + jeton_(ref, 'gerer'); }
function lienAvis_(ref) { return SITE + 'avis.html#d=' + encodeURIComponent(ref) + '&k=' + jeton_(ref, 'avis'); }
function joursAvant_(d) { return (d.getTime() - Date.now()) / 86400000; }
function modifiable_(ev) { return joursAvant_(ev.getStartTime()) >= DELAI_MODIF_JOURS; }
function assezTot_(d) { return joursAvant_(d) >= DELAI_RESA_JOURS; }
function dateLimite_(ev) { return plageLisible_(new Date(ev.getStartTime().getTime() - DELAI_MODIF_JOURS * 86400000), ev.getStartTime()).split(',')[0]; }

/* ------------------------------------------------------------------ Lecture publique */
function doGet(e) {
  if (e && e.parameter && e.parameter.flux) return fluxIcs_(e.parameter.flux);
  var c = CacheService.getScriptCache(), deja = c.get('agenda_public');
  if (deja) return ContentService.createTextOutput(deja).setMimeType(ContentService.MimeType.JSON);
  var debut = new Date(), fin = new Date(debut.getTime() + JOURS_PUBLICS * 86400000);
  var dispos = [], ateliers = [];
  agenda_().getEvents(debut, fin).forEach(function (ev) {
    var t = typeEvenement_(ev);
    if (t === 'dispo' && !assezTot_(ev.getStartTime())) return;   // trop proche pour inviter les participants
    if (t === 'dispo') {
      dispos.push({ id: ev.getId(), debut: iso_(ev.getStartTime()), fin: iso_(ev.getEndTime()),
        statut: ev.getTag('jp_statut') === 'demande' ? 'demande' : 'libre', secteur: texte_(ev.getTag('jp_secteur'), 60) });
    } else if (t === 'atelier' && (ev.getTag('jp_public') === '1' || /#public/i.test(ev.getDescription()))) {
      ateliers.push({ debut: iso_(ev.getStartTime()), fin: iso_(ev.getEndTime()), titre: texte_(ev.getTag('jp_titre') || ev.getTitle(), 120),
        theme: texte_(ev.getTag('jp_theme'), 20), commune: texte_(ev.getTag('jp_commune'), 60), lieu: texte_(ev.getTag('jp_lieu_public'), 160) });
    }
  });
  var chiffres = null;
  try { chiffres = chiffres_(); } catch (err) { chiffres = null; }
  var r = JSON.stringify({ ok: true, maj: iso_(new Date()), delai: DELAI_RESA_JOURS, dispos: dispos, ateliers: ateliers, chiffres: chiffres });
  c.put('agenda_public', r, 300);
  return ContentService.createTextOutput(r).setMimeType(ContentService.MimeType.JSON);
}

/* ------------------------------------------------------------------ Écritures */
function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, erreur: 'format' }); }
  // Les lectures (suivi d’une demande, rapport) se passent du verrou : une écriture lente ne les bloque pas.
  var lecture = d.action === 'p-etat' || d.action === 'p-reprise' || (d.action === 'avis' && d.lire) || d.action === 'v-rapport';
  var verrou = LockService.getScriptLock();
  if (!lecture && !verrou.tryLock(20000)) return json_({ ok: false, erreur: 'occupe' });
  try {
    if (d.action === 'demande') return json_(demande_(d));
    if (d.action === 'p-etat' || d.action === 'p-annuler' || d.action === 'p-reporter' || d.action === 'p-reprise') return json_(gestion_(d));
    if (d.action === 'alerte') return json_(alerte_(d));
    if (d.action === 'avis') return json_(avis_(d));
    if (String(d.action || '').indexOf('v-') === 0) {
      var acces = verifierCode_(d.code);
      if (acces !== true) return json_({ ok: false, erreur: acces });
      return json_(volontaire_(d));
    }
    return json_({ ok: false, erreur: 'action' });
  } catch (err) {
    return json_({ ok: false, erreur: 'serveur', detail: String(err && err.message || err).slice(0, 120) });
  } finally { if (!lecture) verrou.releaseLock(); }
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
    if (ev && typeEvenement_(ev) === 'dispo' && assezTot_(ev.getStartTime())) {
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
function mailHtml_(titre, paragraphes, equipe) {
  return '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#1F2A44;max-width:620px">' +
    '<div style="background:#F39200;padding:14px 18px;border-radius:12px 12px 0 0;font-weight:bold;font-size:18px">Unis-Cité Val-d’Oise – Ateliers de prévention seniors</div>' +
    '<div style="border:2px solid #F39200;border-top:0;padding:18px;border-radius:0 0 12px 12px">' +
    '<h1 style="font-size:20px;margin:0 0 12px">' + echapper_(titre) + '</h1>' +
    paragraphes.map(function (p) { return p.indexOf('<') === 0 ? p : '<p style="margin:0 0 12px">' + echapper_(p).replace(/\n/g, '<br>') + '</p>'; }).join('') +
    '<p style="margin:18px 0 0;font-size:13px;color:#555">' + echapper_(ADRESSE_ANTENNE) + ' – <a href="' + SITE + '">' + SITE + '</a>' +
    (equipe ? ' – message automatique pour l’équipe' : '<br>Vos coordonnées servent seulement à organiser les ateliers ; elles sont effacées 3 ans après votre demande. Pour les voir, les corriger ou les effacer : répondez à ce message, ou écrivez à dpo@uniscite.fr.') + '</p>' +
    '</div></div>';
}
function liste_(items) { return '<ul style="margin:0 0 12px;padding-left:22px">' + items.map(function (i) { return '<li>' + echapper_(i) + '</li>'; }).join('') + '</ul>'; }
function bouton_(texte, url) {
  return '<p style="margin:0 0 14px"><a href="' + echapper_(url) + '" style="display:inline-block;background:#1F2A44;color:#ffffff;padding:11px 18px;border-radius:8px;text-decoration:none;font-weight:bold">' + echapper_(texte) + '</a></p>';
}
function texteBrut_(titre, paragraphes) {
  return titre + '\n\n' + paragraphes.map(function (p) {
    if (p.indexOf('<') !== 0) return p;
    return p.replace(/<a href="([^"]+)"[^>]*>([^<]*)<\/a>/g, '$2 : $1').replace(/<li>/g, '- ').replace(/<\/li>/g, '\n').replace(/<[^>]+>/g, '')
      .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim();
  }).join('\n\n') + '\n\n' + ADRESSE_ANTENNE + ' – ' + SITE;
}
function envoyer_(a, sujet, titre, paragraphes, piecesJointes) {
  var opts = { to: a, subject: sujet, name: EXPEDITEUR, replyTo: Session.getEffectiveUser().getEmail(),
    body: texteBrut_(titre, paragraphes), htmlBody: mailHtml_(titre, paragraphes) };
  if (piecesJointes && piecesJointes.length) opts.attachments = piecesJointes;
  MailApp.sendEmail(opts);
}
function envoyerEquipe_(sujet, titre, paragraphes, piecesJointes) {
  var opts = { to: Session.getEffectiveUser().getEmail(), subject: sujet, name: EXPEDITEUR,
    body: texteBrut_(titre, paragraphes), htmlBody: mailHtml_(titre, paragraphes, true) };
  if (piecesJointes && piecesJointes.length) opts.attachments = piecesJointes;
  MailApp.sendEmail(opts);
}
var MATERIEL = ['Une salle avec des chaises, et une table pour notre ordinateur',
  'Une prise électrique',
  'Si possible : un vidéoprojecteur ou une grande télévision avec une prise HDMI (sinon, dites-le-nous : nous venons avec une version sur papier)',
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
      'Pour suivre votre demande, ou l’annuler :',
      bouton_('Suivre ma demande', lienGestion_(ref)),
      'Une question ? Répondez simplement à cet e-mail.',
      'À très bientôt,\nL’équipe des volontaires Unis-Cité Val-d’Oise'
    ]);
}

// Affiche A4 personnalisée (une page par séance), en PDF.
// Le convertisseur PDF de Google ignore une partie du CSS (fonds, arrondis) : mise en page en tableaux, couleurs en « bgcolor ».
function affichePdf_(seances, structure) {
  var pages = seances.map(function (s, i) {
    var quand = s.quand.charAt(0).toUpperCase() + s.quand.slice(1);
    return '<div style="font-family:Arial,sans-serif;color:#1F2A44;text-align:center;' + (i < seances.length - 1 ? 'page-break-after:always;' : '') + '">' +
      '<div style="border:7pt solid #F39200;padding:16pt 12pt">' +
        '<div style="font-size:20pt;font-weight:bold;letter-spacing:1pt;color:#B45309">ATELIER GRATUIT POUR LES SENIORS</div>' +
        '<div style="font-size:34pt;font-weight:bold;line-height:1.15;margin-top:8pt">' + echapper_(s.titre) + '</div></div>' +
      '<div style="font-size:27pt;font-weight:bold;line-height:1.25;margin:22pt 10pt 6pt">' + echapper_(quand) + '</div>' +
      '<div style="font-size:20pt;margin:0 10pt 20pt">' + echapper_(s.lieu || structure) + '</div>' +
      '<div style="font-size:17pt;line-height:1.4;margin:0 30pt 22pt">Des jeux en groupe sur grand écran, pour apprendre les bons réflexes et poser toutes vos questions.<br><b>Aucune connaissance en informatique n’est nécessaire.</b></div>' +
      '<div style="border:4pt solid #1F2A44;padding:12pt;margin:0 50pt 22pt;font-size:18pt;line-height:1.35">Renseignements et inscription :<br><b>' + echapper_(structure) + '</b></div>' +
      '<div style="border-top:4pt solid #F39200;padding-top:8pt;font-size:13pt;line-height:1.45">Animé par les volontaires en service civique d’Unis-Cité Val-d’Oise<br>Rejouez chez vous, gratuitement : <b>uc95.github.io/jeux-prevention</b></div></div>';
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
      'Pour ajouter ' + (seances.length > 1 ? 'les dates' : 'la date') + ' à votre agenda :',
      liensAgenda_(seances),
      'Proton Calendar, Apple Calendrier, Thunderbird, téléphone… : ouvrez le fichier joint « ateliers-unis-cite.ics » (dans Proton Calendar : Paramètres, Importer).',
      'Nous vous enverrons un petit rappel 2 jours avant.',
      'Le jour de l’atelier, nous apportons une feuille de présence sans nom (âges, femmes et hommes) : vous retrouverez ces chiffres dans le bilan, pour vos propres comptes rendus. Elle est aussi ici, si vous voulez l’imprimer : ' + SITE + FEUILLE_PRESENCE,
      'Un empêchement ? Jusqu’à ' + DELAI_MODIF_JOURS + ' jours avant ' + (seances.length > 1 ? 'chaque atelier' : 'l’atelier') + ', vous pouvez le reporter (une fois) ou l’annuler en ligne :',
      bouton_('Reporter ou annuler', lienGestion_(v[COL['Référence'] - 1])),
      'Moins de ' + DELAI_MODIF_JOURS + ' jours avant, les participants sont déjà invités : appelez-nous au ' + TELEPHONES + '.',
      'À très bientôt,\nL’équipe des volontaires Unis-Cité Val-d’Oise'
    ], [affichePdf_(seances, structure), ics_(seances)]);
  return true;
}

// Fichier .ics : ajoute les ateliers à l’agenda du partenaire (Outlook, Google, Apple…).
// Liens « ajouter à mon agenda » pour les e-mails (Google et Outlook) ; le fichier .ics joint sert à tous les autres (Proton, Apple…).
function liensAgenda_(seances) {
  function z(d) { return Utilities.formatDate(d, 'UTC', "yyyyMMdd'T'HHmmss'Z'"); }
  var desc = 'Atelier de prévention seniors – Unis-Cité Val-d’Oise. ' + SITE;
  return '<ul style="margin:0 0 12px;padding-left:22px">' + seances.map(function (s) {
    var t = 'Atelier « ' + s.titre + ' » – Unis-Cité Val-d’Oise';
    var g = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(t) + '&dates=' + z(s.deb) + '/' + z(s.fin) + '&ctz=Europe/Paris&location=' + encodeURIComponent(s.lieu || '') + '&details=' + encodeURIComponent(desc);
    var o = 'https://outlook.live.com/calendar/0/deeplink/compose?path=%2Fcalendar%2Faction%2Fcompose&rru=addevent&subject=' + encodeURIComponent(t) + '&startdt=' + encodeURIComponent(s.deb.toISOString()) + '&enddt=' + encodeURIComponent(s.fin.toISOString()) + '&location=' + encodeURIComponent(s.lieu || '') + '&body=' + encodeURIComponent(desc);
    return '<li>' + echapper_(s.quand) + ' : <a href="' + echapper_(g) + '">Google Agenda</a> · <a href="' + echapper_(o) + '">Outlook</a></li>';
  }).join('') + '</ul>';
}
function ics_(seances, nomAgenda) {
  function u(d) { return Utilities.formatDate(d, 'UTC', "yyyyMMdd'T'HHmmss'Z'"); }
  function e(t) { return String(t || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function plier(l) {   // lignes de 75 octets au plus (norme iCalendar), sans couper un caractère
    var out = [], cur = '', n = 0;
    Array.from(l).forEach(function (c) { var p = c.codePointAt(0), b = p < 0x80 ? 1 : p < 0x800 ? 2 : p < 0x10000 ? 3 : 4; if (n + b > 74) { out.push(cur); cur = ' '; n = 1; } cur += c; n += b; });
    out.push(cur); return out.join('\r\n');
  }
  var l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Unis-Cite Val-d-Oise//Ateliers de prevention//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  if (nomAgenda) l.push('X-WR-CALNAME:' + e(nomAgenda), 'X-WR-TIMEZONE:Europe/Paris', 'REFRESH-INTERVAL;VALUE=DURATION:PT4H', 'X-PUBLISHED-TTL:PT4H');
  seances.forEach(function (s) {
    l.push('BEGIN:VEVENT', 'UID:' + e(s.id), 'DTSTAMP:' + u(new Date()), 'DTSTART:' + u(s.deb), 'DTEND:' + u(s.fin),
      'SUMMARY:' + e('Atelier « ' + s.titre + ' » – Unis-Cité Val-d’Oise'),
      'LOCATION:' + e(s.lieu || ''),
      'DESCRIPTION:' + e(s.description || ('Atelier de prévention gratuit pour les seniors, animé par les volontaires en service civique d’Unis-Cité Val-d’Oise. Nous arrivons 15 minutes avant pour nous installer. Contact : ' + TELEPHONES + '.')),
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e('Atelier Unis-Cité demain'), 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT');
  });
  l.push('END:VCALENDAR');
  return Utilities.newBlob(l.map(plier).join('\r\n') + '\r\n', 'text/calendar', 'ateliers-unis-cite.ics');
}

// Chaque matin : rappel aux partenaires dont l’atelier a lieu dans 2 jours (et copie à l’équipe).
function envoyerRappels() {
  try { rappelsPartenaires_(); } catch (e) { Logger.log(e); }
  try { checklistVeille_(); } catch (e) { Logger.log(e); }
  try { alertesNouvellesDates_(); } catch (e) { Logger.log(e); }
  if (Utilities.formatDate(new Date(), FUSEAU, 'u') === '1') { try { suiviHebdo_(); } catch (e) { Logger.log(e); } }
}
// À lancer à la main depuis l’éditeur si besoin : envoie tout de suite le suivi du lundi (demandes en attente, relances, bilans).
function envoyerSuiviMaintenant() { suiviHebdo_(); }
function rappelsPartenaires_() {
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
          'Un empêchement de dernière minute ? Appelez-nous au plus vite : ' + TELEPHONES + '.',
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
  var html = '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:16mm}td,th{font-size:12pt}</style></head><body style="font-family:Arial,sans-serif;color:#1F2A44;font-size:13pt;line-height:1.45">' +
    '<div style="border-bottom:6pt solid #F39200;padding-bottom:8pt;font-size:20pt;font-weight:bold">Bilan d’atelier – Unis-Cité Val-d’Oise</div>' +
    '<h1 style="font-size:20pt;margin:18pt 0 4pt">' + echapper_(titre) + '</h1><p style="margin:0 0 14px">' + echapper_(quand) + ' – ' + echapper_(structure) + (ev.getLocation() ? ' – ' + echapper_(ev.getLocation()) : '') + '</p>' +
    '<table style="border-collapse:collapse;width:100%;margin-bottom:16px"><tr><td style="padding:10px;border:1px solid #ccc;width:33%"><div style="font-size:11pt">Participants</div><div style="font-size:26pt;font-weight:bold">' + (participants || '—') + '</div></td>' +
    '<td style="padding:10px;border:1px solid #ccc;width:33%"><div style="font-size:11pt">Bonnes réponses au début</div><div style="font-size:26pt;font-weight:bold">' + pct_(res.avant) + '</div></td>' +
    '<td style="padding:10px;border:3pt solid #1d7a3a"><div style="font-size:11pt">Bonnes réponses à la fin</div><div style="font-size:26pt;font-weight:bold;color:#1d7a3a">' + pct_(res.apres) + '</div></td></tr></table>' +
    (lignes ? '<h2 style="font-size:15pt">Les questions posées au début et à la fin (à main levée)</h2><table style="border-collapse:collapse;width:100%"><tr style="background:#FFF4E0"><th style="padding:8px;border:1px solid #ccc;text-align:left">Question</th><th style="padding:8px;border:1px solid #ccc">Au début</th><th style="padding:8px;border:1px solid #ccc">À la fin</th></tr>' + lignes + '</table>' : '') +
    (res.presence ? '<p style="margin:0 0 14px">Âge des participants : ' + TRANCHES_AGE.map(function (t, i) { return t + ' : ' + (res.presence.ages[i] || 0); }).join(' · ') +
      (res.presence.sexes[0] || res.presence.sexes[1] ? '<br>Femmes : ' + (res.presence.sexes[0] || 0) + ' · Hommes : ' + (res.presence.sexes[1] || 0) : '') + '</p>' : '') +
    (commentaire ? '<h2 style="font-size:15pt">Le mot des volontaires</h2><p>' + echapper_(commentaire).replace(/\n/g, '<br>') + '</p>' : '') +
    '<h2 style="font-size:15pt">Et après ?</h2><p>Les participants peuvent rejouer chez eux, gratuitement et sans inscription : <b>uc95.github.io/jeux-prevention</b>. Nous pouvons revenir pour un autre atelier : arnaques, chutes, intelligence artificielle.</p>' +
    '<p style="font-size:10pt;color:#444;margin-top:24pt">Résultats anonymes, comptés à main levée par les volontaires. ' + echapper_(ADRESSE_ANTENNE) + '.</p></body></html>';
  return Utilities.newBlob(html, 'text/html', 'bilan.html').getAs('application/pdf').setName('Bilan-atelier-' + Utilities.formatDate(ev.getStartTime(), FUSEAU, 'yyyy-MM-dd') + '.pdf');
}

/* ------------------------------------------------------------------ Prospection (CCAS et mairies du Val-d’Oise) */
var ENTETES_PROSPECTS = ['Commune', 'Type', 'Nom', 'E-mail', 'Téléphone', 'Site', 'Adresse', 'Statut', 'Contacté le', 'Notes', 'Relancé le'];
var STATUTS_PROSPECT = ['À contacter', 'Contacté', 'Intéressé', 'Atelier demandé', 'Pas intéressé', 'Sans réponse'];
function prospection_() {
  var ss = feuille_(), f = ss.getSheetByName('Prospection');
  if (!f) {
    f = ss.insertSheet('Prospection');
    f.getRange(1, 1, 1, ENTETES_PROSPECTS.length).setValues([ENTETES_PROSPECTS]).setFontWeight('bold').setBackground('#FDE7C8');
    f.setFrozenRows(1);
  }
  if (f.getRange(1, 11).getValue() !== 'Relancé le') {   // mise à jour d’un onglet créé avant les relances
    f.getRange(1, 1, 1, ENTETES_PROSPECTS.length).setValues([ENTETES_PROSPECTS]).setFontWeight('bold').setBackground('#FDE7C8');
    f.getRange(2, 8, Math.max(1000, f.getLastRow()), 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUTS_PROSPECT, true).build());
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
      if (crees) PropertiesService.getScriptProperties().setProperty('NOUVELLES_DATES', '1');   // les inscrits seront prévenus demain matin
      viderCache_(); return { ok: true, crees: crees, deja: deja, refus: refus };
    }
    case 'v-supprimer': {
      var e1 = cal.getEventById(texte_(d.id, 200));
      if (!e1) return { ok: false, erreur: 'introuvable' };
      var ref1 = e1.getTag('jp_demande'), atelier1 = typeEvenement_(e1) === 'atelier';
      var deb1 = e1.getStartTime(), fin1 = e1.getEndTime();
      journal_('Supprimé : ' + e1.getTitle(), lisible_(deb1), par);
      e1.deleteEvent();
      // Un atelier annulé libère son créneau (sauf s’il est passé ou hors des horaires d’ouverture).
      var libere = atelier1 && d.liberer !== false && deb1 > new Date() && horairesOk_(deb1, fin1) === true;
      if (libere) creerDispo_(cal, deb1, fin1, '');
      if (ref1 && atelier1) {
        var l1 = ligneDemande_(ref1);
        if (l1) {
          var restent1 = ateliersDeDemande_(l1);   // la demande peut avoir d’autres séances : on ne les touche pas
          majPrevus_(ref1, restent1, 'Atelier du ' + lisible_(deb1) + ' annulé par ' + (par || 'un volontaire'));
          if (d.annuler && !restent1.length) majDemande_(ref1, { 'Statut': 'Annulée' });
        }
      }
      viderCache_(); CacheService.getScriptCache().remove('chiffres_publics');
      return { ok: true, libere: libere };
    }
    case 'v-theme': {   // changer l’atelier prévu sur une séance déjà acceptée (même date, même heure)
      var e3 = cal.getEventById(texte_(d.id, 200));
      if (!e3 || typeEvenement_(e3) !== 'atelier') return { ok: false, erreur: 'introuvable' };
      if (!THEMES[d.theme]) return { ok: false, erreur: 'champs' };
      if (e3.getStartTime() < new Date()) return { ok: false, erreur: 'passe' };
      var ancien3 = e3.getTag('jp_titre') || '', titre3 = THEMES[d.theme];
      var structure3 = (e3.getTitle().split('» – ')[1] || '');
      e3.setTitle('Atelier « ' + titre3 + ' »' + (structure3 ? ' – ' + structure3 : ''));
      e3.setDescription(String(e3.getDescription() || '').replace(/Thème : .*/, 'Thème : ' + titre3));
      e3.setTag('jp_theme', d.theme); e3.setTag('jp_titre', titre3);
      journal_('Atelier changé : ' + ancien3 + ' → ' + titre3, lisible_(e3.getStartTime()), par);
      var ref3 = e3.getTag('jp_demande'), kit3 = false;
      if (d.kit && ref3) {
        var l3 = ligneDemande_(ref3);
        if (l3) {
          var seances3 = ateliersDeDemande_(l3).map(function (ev) {
            return { id: ev.getId(), titre: ev.getTag('jp_titre') || ev.getTitle(), quand: plageLisible_(ev.getStartTime(), ev.getEndTime()), lieu: ev.getLocation(), deb: ev.getStartTime(), fin: ev.getEndTime() };
          });
          try { kit3 = envoyerKit_(l3, seances3); } catch (err3) { kit3 = false; }
        }
      }
      viderCache_();
      return { ok: true, kit: kit3 };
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
      ['avant', 'apres'].forEach(function (ph) {   // version sans écran : pourcentages comptés à la main
        var m = Number(d[ph + 'Pct']);
        if (!res[ph][1] && d[ph + 'Pct'] !== '' && d[ph + 'Pct'] !== undefined && m >= 0 && m <= 100) res[ph] = [Math.round(m), 100];
      });
      var ages = (Array.isArray(d.ages) ? d.ages : []).slice(0, 4).map(function (x) { return Math.max(0, Math.min(200, parseInt(x, 10) || 0)); });
      var sexes = (Array.isArray(d.sexes) ? d.sexes : []).slice(0, 2).map(function (x) { return Math.max(0, Math.min(200, parseInt(x, 10) || 0)); });
      var totalAges = ages.reduce(function (a, b) { return a + b; }, 0);
      res.presence = totalAges || sexes[0] || sexes[1] ? { ages: ages, sexes: sexes } : null;
      var nbPart = parseInt(texte_(d.participants, 10), 10) || totalAges || res.participants || '';
      var pdf = bilanPdf_(eb, structureB, nbPart, texteLong_(d.commentaire, 1200), res);
      eb.setTag('jp_participants', String(nbPart || ''));
      if (res.presence) { eb.setTag('jp_ages', ages.join(',')); eb.setTag('jp_sexes', sexes.join(',')); }
      eb.setTag('jp_avant', res.avant[1] ? String(Math.round(100 * res.avant[0] / res.avant[1])) : '');
      eb.setTag('jp_apres', res.apres[1] ? String(Math.round(100 * res.apres[0] / res.apres[1])) : '');
      CacheService.getScriptCache().remove('chiffres_publics');
      var dest = lb ? lb.valeurs[COL['E-mail'] - 1] : '';
      if (dest) envoyer_(dest, 'Bilan de l’atelier « ' + (eb.getTag('jp_titre') || eb.getTitle()) + ' » – Unis-Cité Val-d’Oise', 'Merci pour votre accueil !', [
        'Bonjour ' + lb.valeurs[COL['Contact'] - 1] + ',',
        'Merci d’avoir accueilli l’atelier « ' + (eb.getTag('jp_titre') || eb.getTitle()) + ' » ' + plageLisible_(eb.getStartTime(), eb.getEndTime()) + '.',
        'Vous trouverez en pièce jointe le bilan : le nombre de participants et ce que le groupe a retenu, entre les questions du début et celles de la fin. Vous pouvez l’utiliser dans votre propre bilan d’activité.',
        'Les participants peuvent rejouer chez eux, gratuitement : ' + SITE,
        'Votre avis nous aide à améliorer les ateliers : 4 questions, 1 minute.',
        bouton_('Donner mon avis', lienAvis_(refB)),
        'Un autre atelier vous ferait plaisir ? Vos coordonnées sont déjà remplies : il ne reste qu’à choisir le thème et la date.',
        bouton_('Redemander un atelier', lienReprise_(refB)),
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
      var fi = prospection_(), ni = fi.getLastRow(), dejaVu = {};
      if (ni >= 2) fi.getRange(2, 1, ni - 1, 3).getValues().forEach(function (r) { dejaVu[r[0] + '|' + r[1] + '|' + r[2]] = true; });
      var nouv = (Array.isArray(d.lignes) ? d.lignes : []).slice(0, 600).map(function (r) {
        return [texte_(r.commune, 80), texte_(r.type, 20), texte_(r.nom, 160), texte_(r.email, 120), texte_(r.telephone, 40), texte_(r.site, 200), texte_(r.adresse, 200), 'À contacter', '', texte_(r.notes, 300), ''];
      }).filter(function (r) { var k = r[0] + '|' + r[1] + '|' + r[2]; if (!r[0] || dejaVu[k]) return false; dejaVu[k] = true; return true; })
        .map(function (r) { return r.map(cellule_); });
      if (nouv.length) fi.getRange(fi.getLastRow() + 1, 1, nouv.length, ENTETES_PROSPECTS.length).setValues(nouv);
      fi.sort(1);
      return { ok: true, ajoutes: nouv.length };
    }
    case 'v-prospect-ajout': {
      if (!d.nonLucratif) return { ok: false, erreur: 'statut-juridique' };   // service civique : structures publiques ou associatives seulement
      var pa = [texte_(d.commune, 80), texte_(d.type, 20), texte_(d.nom, 160), texte_(d.email, 120), texte_(d.telephone, 40), texte_(d.site, 200), texte_(d.adresse, 200), 'À contacter', '', texte_('Ajouté par ' + (par || 'un volontaire') + (d.notes ? ' – ' + d.notes : ''), 300), ''];
      if (!pa[0] || !pa[2]) return { ok: false, erreur: 'champs' };
      prospection_().appendRow(pa.map(cellule_));
      journal_('Prospect ajouté', pa[2], par);
      return { ok: true };
    }
    case 'v-prospect-maj': {
      var fm = prospection_(), lm = Number(d.ligne);
      if (!(lm >= 2 && lm <= fm.getLastRow())) return { ok: false, erreur: 'introuvable' };
      var st2 = texte_(d.statut, 20);
      if (STATUTS_PROSPECT.indexOf(st2) < 0) return { ok: false, erreur: 'statut' };
      fm.getRange(lm, 8).setValue(st2);
      if (st2 === 'Contacté' && !fm.getRange(lm, 9).getValue()) fm.getRange(lm, 9).setValue(new Date());
      if (d.relance) fm.getRange(lm, 11).setValue(new Date());
      if (d.notes !== undefined) fm.getRange(lm, 10).setValue(cellule_(texteLong_(d.notes, 500)));
      if (d.email !== undefined) {   // corriger une adresse (par exemple après un mail revenu « adresse introuvable »)
        var em = texte_(d.email, 120);
        if (em && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(em)) return { ok: false, erreur: 'email' };
        fm.getRange(lm, 4).setValue(em);
        if (d.statut === 'À contacter') fm.getRange(lm, 9).setValue('');
      }
      return { ok: true };
    }
    case 'v-atelier': return accepter_(d, par);
    case 'v-rapport': return rapport_(d, par);
    case 'v-avis': {   // liste des avis, et publication d’un témoignage après relecture
      if (d.ligne) {
        var aP = lireAvis_().filter(function (a) { return a.ligne === Number(d.ligne); })[0];
        if (!aP) return { ok: false, erreur: 'introuvable' };
        if (d.publier && !aP.citer) return { ok: false, erreur: 'pas-accord' };   // le partenaire n’a pas accepté d’être cité
        feuilleAvis_().getRange(aP.ligne, 10).setValue(d.publier ? 'Oui' : 'Non');
        CacheService.getScriptCache().remove('chiffres_publics'); CacheService.getScriptCache().remove('agenda_public');
        journal_(d.publier ? 'Témoignage publié' : 'Témoignage retiré', aP.structure, par);
      }
      return { ok: true, avis: lireAvis_().reverse().slice(0, 60).map(function (a) { return { ligne: a.ligne, date: lisible_(a.date).slice(0, 10), structure: a.structure, commune: a.commune,
        note: a.note, aime: a.aime, revenir: a.revenir, commentaire: a.commentaire, citer: a.citer, publie: a.publie }; }) };
    }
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
      } else if (ev && typeEvenement_(ev) === 'atelier' && ev.getTag('jp_demande') === ref && ev.getStartTime() > new Date()) {
        // Demande annulée ou refusée après acceptation : l’atelier à venir disparaît (plus de rappel au partenaire) et le créneau redevient libre.
        var deb = ev.getStartTime(), fin = ev.getEndTime();
        ev.deleteEvent();
        if (horairesOk_(deb, fin) === true) creerDispo_(agenda_(), deb, fin, '');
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
  prevues.sort(function (a, b) { return a.deb - b.deb; });   // les séances dans l’ordre des dates (e-mail, affiche, .ics)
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
    crees.push({ id: ev.getId(), titre: titreAtelier, quand: plageLisible_(p.deb, p.fin), lieu: lieu, deb: p.deb, fin: p.fin });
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
    liens: { feuille: ss.getUrl(), agenda: 'https://calendar.google.com/calendar/r?cid=' + encodeURIComponent(cal.getId()) }, flux: lienFlux_() };
}
// Abonnement des volontaires (Proton Calendar, Apple, Outlook…) : ?flux=<jeton>. Le jeton dépend du code des volontaires :
// changer le code (changerCodeVolontaires) change aussi ce lien.
var URL_WEBAPP = 'https://script.google.com/macros/s/AKfycbzKlK6bEj8mmHUmWgjPflJhUk9tdy5_0HKXYGXby6JKPYan8mR7ndnpgBJJ4DPU0ow8/exec';   // adresse de l’application web (Déployer)
function lienFlux_() { return URL_WEBAPP + '?flux=' + jeton_(String(PropertiesService.getScriptProperties().getProperty('CODE_HASH')), 'flux'); }
function fluxIcs_(k) {
  if (!jetonOk_(String(PropertiesService.getScriptProperties().getProperty('CODE_HASH')), k, 'flux')) return ContentService.createTextOutput('Lien non valide').setMimeType(ContentService.MimeType.TEXT);
  var c = CacheService.getScriptCache(), deja = c.get('flux_ics');
  if (!deja) {
    var s = [];
    agenda_().getEvents(new Date(Date.now() - 60 * 86400000), new Date(Date.now() + 365 * 86400000)).forEach(function (ev) {
      if (typeEvenement_(ev) !== 'atelier') return;
      s.push({ id: ev.getId(), titre: ev.getTag('jp_titre') || ev.getTitle(), deb: ev.getStartTime(), fin: ev.getEndTime(), lieu: ev.getLocation(), description: ev.getDescription() });
    });
    deja = ics_(s, 'Ateliers Unis-Cité Val-d’Oise').getDataAsString();
    if (deja.length < 90000) c.put('flux_ics', deja, 1800);
  }
  return ContentService.createTextOutput(deja).setMimeType(ContentService.MimeType.ICAL);
}

/* ------------------------------------------------------------------ Conservation des données */
function purgerAnciennesDemandes() {
  var f = feuille_().getSheetByName('Demandes'), n = f.getLastRow();
  if (n < 2) return;
  var limite = new Date(); limite.setFullYear(limite.getFullYear() - DUREE_CONSERVATION_ANS);
  var dates = f.getRange(2, COL['Reçue le'], n - 1, 1).getValues();
  for (var i = dates.length - 1; i >= 0; i--) if (dates[i][0] instanceof Date && dates[i][0] < limite) f.deleteRow(i + 2);
  var fa = feuille_().getSheetByName('Alertes'), un = new Date(Date.now() - 365 * 86400000);   // inscriptions aux nouvelles dates : 1 an au plus
  if (fa && fa.getLastRow() >= 2) { var da = fa.getRange(2, 1, fa.getLastRow() - 1, 1).getValues(); for (var j = da.length - 1; j >= 0; j--) if (da[j][0] instanceof Date && da[j][0] < un) fa.deleteRow(j + 2); }
  var cal = agenda_();
  cal.getEvents(new Date(limite.getTime() - 365 * 86400000), limite).forEach(function (ev) {
    if (typeEvenement_(ev) === 'atelier') ev.setDescription('Atelier de prévention seniors – Unis-Cité Val-d’Oise (coordonnées effacées après ' + DUREE_CONSERVATION_ANS + ' ans).');
  });
}

/* ------------------------------------------------------------------ Chiffres publics (page « Organiser un atelier ») */
function chiffres_() {
  var c = CacheService.getScriptCache(), deja = c.get('chiffres_publics');
  if (deja) return JSON.parse(deja);
  var maintenant = new Date(), cal = agenda_();
  var r = { ateliers: 0, participants: 0, communes: 0, aVenir: 0, avis: 0, note: null, temoignages: [] };
  var communes = {};
  cal.getEvents(dateParis_(DEBUT_MISSION, '00:00'), maintenant).forEach(function (ev) {
    if (typeEvenement_(ev) !== 'atelier' || ev.getEndTime() > maintenant) return;
    r.ateliers++;
    r.participants += parseInt(ev.getTag('jp_participants') || '0', 10) || 0;
    if (ev.getTag('jp_commune')) communes[ev.getTag('jp_commune')] = true;
  });
  r.communes = Object.keys(communes).length;
  cal.getEvents(maintenant, new Date(maintenant.getTime() + 365 * 86400000)).forEach(function (ev) { if (typeEvenement_(ev) === 'atelier') r.aVenir++; });
  var tousAvis = lireAvis_();
  var notes = tousAvis.map(function (a) { return a.note; }).filter(function (n) { return n >= 1 && n <= 5; });
  // Témoignages : seulement ceux que le partenaire accepte de voir cités ET qu’un volontaire a relus et publiés.
  r.temoignages = tousAvis.filter(function (a) { return a.citer && a.publie && a.commentaire; }).sort(function (a, b) { return b.date - a.date; }).slice(0, 6)
    .map(function (a) { return { texte: a.commentaire, structure: a.structure, commune: a.commune }; });
  r.avis = notes.length;
  if (notes.length >= 3) r.note = Math.round(10 * notes.reduce(function (a, b) { return a + b; }, 0) / notes.length) / 10;   // moyenne affichée seulement à partir de 3 avis
  c.put('chiffres_publics', JSON.stringify(r), 3 * 3600);
  return r;
}

/* ------------------------------------------------------------------ « Prévenez-moi des nouvelles dates » */
function feuilleAlertes_() {
  var ss = feuille_(), f = ss.getSheetByName('Alertes');
  if (!f) { f = ss.insertSheet('Alertes'); f.getRange(1, 1, 1, 3).setValues([['Inscrit le', 'E-mail', 'Commune']]).setFontWeight('bold').setBackground('#FDE7C8'); f.setFrozenRows(1); }
  return f;
}
function alerte_(d) {
  if (d.site) return { ok: true };   // piège à robots
  if (!(Number(d.t) > 2500)) return { ok: false, erreur: 'trop' };
  if (!compter_('alertes_heure', 40, 3600)) return { ok: false, erreur: 'trop' };
  var email = texte_(d.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !d.accord) return { ok: false, erreur: 'champs' };
  var commune = texte_(d.commune, 80);
  if (commune && !communeDu95_(commune)) return { ok: false, erreur: 'zone' };
  var f = feuilleAlertes_(), n = f.getLastRow();
  var deja = n >= 2 && f.getRange(2, 2, n - 1, 1).getValues().some(function (r) { return String(r[0]).toLowerCase() === email; });
  if (!deja) f.appendRow([new Date(), cellule_(email), cellule_(communeDu95_(commune) || '')]);
  return { ok: true };
}
// Appelé chaque matin (envoyerRappels) : si des créneaux ont été ajoutés, un message à chaque inscrit, puis on efface son adresse.
function alertesNouvellesDates_() {
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('NOUVELLES_DATES') !== '1') return;
  var f = feuille_().getSheetByName('Alertes');
  if (!f || f.getLastRow() < 2) { p.deleteProperty('NOUVELLES_DATES'); return; }
  var libres = 0;
  agenda_().getEvents(new Date(Date.now() + DELAI_RESA_JOURS * 86400000), new Date(Date.now() + JOURS_PUBLICS * 86400000)).forEach(function (ev) { if (typeEvenement_(ev) === 'dispo' && ev.getTag('jp_statut') !== 'demande') libres++; });
  if (!libres) return;
  var n = Math.min(f.getLastRow() - 1, 40), lignes = f.getRange(2, 1, n, 3).getValues();   // 40 par jour au plus (quota d’e-mails) ; la suite part le lendemain
  lignes.forEach(function (r) {
    try {
      envoyer_(String(r[1]), 'De nouvelles dates d’ateliers sont ouvertes – Unis-Cité Val-d’Oise', 'De nouvelles dates sont ouvertes', [
        'Bonjour,', 'Vous nous aviez demandé de vous prévenir : de nouvelles dates d’ateliers de prévention pour les seniors sont ouvertes (' + libres + ' créneaux libres).',
        bouton_('Voir les dates et demander un atelier', SITE + 'agenda.html'),
        'C’est le seul message que vous recevrez : votre adresse est maintenant effacée de notre liste.', 'L’équipe des volontaires Unis-Cité Val-d’Oise']);
    } catch (e) { /* quota */ }
  });
  f.deleteRows(2, n);
  journal_('Alertes nouvelles dates envoyées', String(n), '');
  if (f.getLastRow() < 2) p.deleteProperty('NOUVELLES_DATES');
}

/* ------------------------------------------------------------------ Avis des partenaires */
var ENTETES_AVIS = ['Reçu le', 'Référence', 'Structure', 'Commune', 'Note (sur 5)', 'Les participants ont aimé', 'Un autre atelier', 'Commentaire', 'Peut être cité', 'Publié'];
function feuilleAvis_() {
  var ss = feuille_(), f = ss.getSheetByName('Avis');
  if (!f) {
    f = ss.insertSheet('Avis');
    f.setFrozenRows(1);
  }
  if (f.getRange(1, ENTETES_AVIS.length).getValue() !== 'Publié') f.getRange(1, 1, 1, ENTETES_AVIS.length).setValues([ENTETES_AVIS]).setFontWeight('bold').setBackground('#FDE7C8');
  return f;
}
function lireAvis_() {
  var f = feuille_().getSheetByName('Avis');
  if (!f || f.getLastRow() < 2) return [];
  return f.getRange(2, 1, f.getLastRow() - 1, ENTETES_AVIS.length).getValues().map(function (r, i) {
    return { ligne: i + 2, date: r[0] instanceof Date ? r[0] : new Date(r[0]), ref: String(r[1]), structure: String(r[2]), commune: String(r[3]), note: Number(r[4]),
      aime: String(r[5]), revenir: String(r[6]), commentaire: String(r[7]), citer: String(r[8]) === 'Oui', publie: String(r[9]) === 'Oui' };
  });
}
function avis_(d) {
  var ref = texte_(d.ref, 30);
  if (!jetonOk_(ref, d.k, 'avis')) return { ok: false, erreur: 'lien' };
  if (!compter_('avis_' + ref, 10, 3600)) return { ok: false, erreur: 'trop' };
  var l = ligneDemande_(ref);
  if (!l) return { ok: false, erreur: 'introuvable' };
  if (d.lire) return { ok: true, structure: l.valeurs[COL['Structure'] - 1] };
  var note = Number(d.note);
  if (!(note >= 1 && note <= 5)) return { ok: false, erreur: 'champs', champs: ['note'] };
  var aime = ['Beaucoup', 'Un peu', 'Pas vraiment'].indexOf(d.aime) >= 0 ? d.aime : '';
  var revenir = ['Oui', 'Peut-être', 'Non'].indexOf(d.revenir) >= 0 ? d.revenir : '';
  var ligne = [new Date(), ref, l.valeurs[COL['Structure'] - 1], l.valeurs[COL['Commune'] - 1], Math.round(note), aime, revenir,
    texteLong_(d.commentaire, 1000), d.citer ? 'Oui' : 'Non', 'Non'].map(function (v) { return v instanceof Date || typeof v === 'number' ? v : cellule_(v); });
  var f = feuilleAvis_(), n = f.getLastRow(), place = 0;
  if (n >= 2) f.getRange(2, 2, n - 1, 1).getValues().forEach(function (r, i) { if (r[0] === ref) place = i + 2; });   // un avis par demande : le dernier remplace le précédent
  if (place) f.getRange(place, 1, 1, ligne.length).setValues([ligne]); else f.appendRow(ligne);
  CacheService.getScriptCache().remove('chiffres_publics');
  try {
    envoyerEquipe_('Avis reçu : ' + l.valeurs[COL['Structure'] - 1] + ' (' + Math.round(note) + '/5)', 'Un partenaire a donné son avis', [
      liste_(['Structure : ' + l.valeurs[COL['Structure'] - 1] + ' (' + ref + ')', 'Note : ' + Math.round(note) + ' sur 5',
        'Les participants ont aimé : ' + (aime || '—'), 'Un autre atelier : ' + (revenir || '—'), 'Peut être cité : ' + (d.citer ? 'oui' : 'non')]),
      d.commentaire ? 'Commentaire : « ' + texteLong_(d.commentaire, 1000) + ' »' : 'Pas de commentaire.',
      revenir === 'Oui' ? 'Ils veulent un autre atelier : recontactez-les pour caler une date.' : 'Tous les avis sont dans l’onglet « Avis » du fichier des demandes.',
      d.citer && d.commentaire ? 'Le partenaire accepte d’être cité : relisez le commentaire, puis publiez-le si tout va bien (espace volontaires, onglet Outils, « Avis des partenaires »). Rien n’est publié sans vous.' : ''].filter(String));
  } catch (e) { /* quota */ }
  return { ok: true };
}

/* ------------------------------------------------------------------ Le partenaire suit, reporte ou annule (lien personnel) */
function ateliersDeDemande_(ligne) {
  var cal = agenda_(), ref = ligne.valeurs[0], l = [];
  String(ligne.valeurs[COL['Événement'] - 1] || '').split(/\s+/).filter(String).forEach(function (id) {
    var ev = null;
    try { ev = cal.getEventById(id); } catch (e) { ev = null; }
    if (ev && typeEvenement_(ev) === 'atelier' && ev.getTag('jp_demande') === ref) l.push(ev);
  });
  return l.sort(function (a, b) { return a.getStartTime() - b.getStartTime(); });
}
function creneauxRetenus_(ligne) {
  var cal = agenda_(), ref = ligne.valeurs[0], l = [];
  String(ligne.valeurs[COL['Événement'] - 1] || '').split(/\s+/).filter(String).forEach(function (id) {
    var ev = null;
    try { ev = cal.getEventById(id); } catch (e) { ev = null; }
    if (ev && typeEvenement_(ev) === 'dispo' && ev.getTag('jp_demande') === ref) l.push(ev);
  });
  return l;
}
function majPrevus_(ref, evs, note) {
  var l = ligneDemande_(ref), maj = { 'Atelier prévu le': evs.map(function (e) { return lisible_(e.getStartTime()); }).join(' ; '), 'Événement': evs.map(function (e) { return e.getId(); }).join(' ') };
  if (note) maj['Suivi'] = (l.valeurs[COL['Suivi'] - 1] ? l.valeurs[COL['Suivi'] - 1] + ' | ' : '') + note;
  return majDemande_(ref, maj);
}
function gestion_(d) {
  var ref = texte_(d.ref, 30);
  if (!jetonOk_(ref, d.k, 'gerer')) return { ok: false, erreur: 'lien' };
  if (!compter_('gerer_' + ref, 40, 3600) || !compter_('gerer_heure', 400, 3600)) return { ok: false, erreur: 'trop' };
  var ligne = ligneDemande_(ref);
  if (!ligne) return { ok: false, erreur: 'introuvable' };
  var v = ligne.valeurs, statut = v[COL['Statut'] - 1], cal = agenda_();
  var ateliers = ateliersDeDemande_(ligne);
  var futurs = ateliers.filter(function (e) { return e.getStartTime() > new Date(); });

  if (d.action === 'p-etat') {
    var reportable = futurs.some(function (e) { return modifiable_(e) && Number(e.getTag('jp_reports') || 0) < REPORTS_MAX; });
    var libres = [];
    if (reportable) cal.getEvents(new Date(Date.now() + DELAI_RESA_JOURS * 86400000), new Date(Date.now() + JOURS_PUBLICS * 86400000)).forEach(function (ev) {
      if (typeEvenement_(ev) === 'dispo' && ev.getTag('jp_statut') !== 'demande' && libres.length < 60)
        libres.push({ id: ev.getId(), debut: iso_(ev.getStartTime()), fin: iso_(ev.getEndTime()), secteur: texte_(ev.getTag('jp_secteur'), 60) });
    });
    return { ok: true, ref: ref, structure: v[COL['Structure'] - 1], statut: statut, souhaits: v[COL['Ateliers souhaités'] - 1],
      delaiModif: DELAI_MODIF_JOURS, delaiResa: DELAI_RESA_JOURS, reportsMax: REPORTS_MAX, telephones: TELEPHONES,
      ateliers: ateliers.map(function (e) {
        var rep = Number(e.getTag('jp_reports') || 0), passe = e.getStartTime() <= new Date();
        return { id: e.getId(), titre: e.getTag('jp_titre') || e.getTitle(), debut: iso_(e.getStartTime()), fin: iso_(e.getEndTime()), lieu: e.getLocation(),
          passe: passe, modifiable: !passe && modifiable_(e), reportable: !passe && modifiable_(e) && rep < REPORTS_MAX, limite: passe ? '' : dateLimite_(e) };
      }),
      creneaux: creneauxRetenus_(ligne).map(function (e) { return { debut: iso_(e.getStartTime()), fin: iso_(e.getEndTime()) }; }),
      libres: libres };
  }

  if (d.action === 'p-reprise') {   // « Redemander un atelier » : on préremplit la nouvelle demande
    var faits = {};
    ateliers.forEach(function (e) { if (e.getTag('jp_theme')) faits[e.getTag('jp_theme')] = true; });
    return { ok: true, structure: v[COL['Structure'] - 1], type: v[COL['Type'] - 1], commune: v[COL['Commune'] - 1], contact: v[COL['Contact'] - 1],
      email: v[COL['E-mail'] - 1], telephone: v[COL['Téléphone'] - 1], lieu: v[COL['Lieu'] - 1], participants: v[COL['Participants'] - 1],
      equipement: v[COL['Équipement'] - 1], faits: Object.keys(faits) };
  }

  if (['Annulée', 'Refusée', 'Réalisée'].indexOf(statut) >= 0) return { ok: false, erreur: 'statut' };
  var motif = texteLong_(d.motif, 500), qui = v[COL['Contact'] - 1], email = v[COL['E-mail'] - 1], structure = v[COL['Structure'] - 1];
  var quand = 'le ' + lisible_(new Date());

  if (d.action === 'p-annuler') {
    if (ateliers.length && !futurs.length) return { ok: false, erreur: 'statut' };   // ateliers déjà passés
    if (!futurs.length) {   // demande pas encore acceptée : on libère les créneaux retenus
      liberer_(v[COL['Événement'] - 1], ref);
      majDemande_(ref, { 'Statut': 'Annulée', 'Suivi': (v[COL['Suivi'] - 1] ? v[COL['Suivi'] - 1] + ' | ' : '') + 'Annulée en ligne par le partenaire ' + quand + (motif ? ' : ' + motif : '') });
      journal_('Demande annulée en ligne', ref, qui);
      viderCache_(); CacheService.getScriptCache().remove('chiffres_publics');
      try { envoyerEquipe_('Demande annulée par le partenaire : ' + structure, 'Demande annulée en ligne', ['La demande ' + ref + ' de ' + structure + ' a été annulée par le partenaire.', 'Motif : ' + (motif || 'non précisé'), 'Les créneaux retenus sont de nouveau libres.']); } catch (e) { /* quota */ }
      try { envoyer_(email, 'Votre demande d’atelier est annulée (' + ref + ')', 'Votre demande est bien annulée', ['Bonjour ' + qui + ',', 'Votre demande d’atelier (référence ' + ref + ') est bien annulée.', 'Une autre fois, avec plaisir : ' + SITE + 'agenda.html', 'L’équipe des volontaires Unis-Cité Val-d’Oise']); } catch (e) { /* quota */ }
      return { ok: true, annule: 'demande' };
    }
    var cibles = d.tout ? futurs : futurs.filter(function (e) { return e.getId() === texte_(d.id, 200); });
    if (!cibles.length) return { ok: false, erreur: 'introuvable' };
    if (cibles.some(function (e) { return !modifiable_(e); })) return { ok: false, erreur: 'tard', telephones: TELEPHONES };   // garde-fou : moins de 7 jours avant
    var lignesAnnul = [];
    cibles.forEach(function (e) {
      lignesAnnul.push((e.getTag('jp_titre') || e.getTitle()) + ' : ' + plageLisible_(e.getStartTime(), e.getEndTime()));
      if (horairesOk_(e.getStartTime(), e.getEndTime()) === true) creerDispo_(cal, e.getStartTime(), e.getEndTime(), '');   // le créneau redevient libre
      e.deleteEvent();
    });
    var restent = ateliers.filter(function (e) { return cibles.indexOf(e) < 0; });
    majPrevus_(ref, restent, 'Annulé en ligne par le partenaire ' + quand + ' : ' + lignesAnnul.join(', ') + (motif ? ' (motif : ' + motif + ')' : ''));
    if (!restent.length) majDemande_(ref, { 'Statut': 'Annulée' });
    journal_('Atelier annulé en ligne (' + cibles.length + ')', ref, qui);
    viderCache_(); CacheService.getScriptCache().remove('chiffres_publics');
    try { envoyerEquipe_('Atelier annulé par le partenaire : ' + structure, 'Atelier annulé en ligne', ['Le partenaire ' + structure + ' (' + ref + ') a annulé :', liste_(lignesAnnul), 'Motif : ' + (motif || 'non précisé'), 'Les créneaux sont de nouveau libres dans l’agenda.']); } catch (e) { /* quota */ }
    try { envoyer_(email, 'Annulation confirmée – Unis-Cité Val-d’Oise', 'Votre annulation est bien prise en compte', ['Bonjour ' + qui + ',', 'Nous avons bien annulé :', liste_(lignesAnnul), restent.length ? 'Les autres ateliers sont maintenus.' : 'Une autre fois, avec plaisir : choisissez une nouvelle date sur ' + SITE + 'agenda.html', 'L’équipe des volontaires Unis-Cité Val-d’Oise']); } catch (e) { /* quota */ }
    return { ok: true, annule: cibles.length };
  }

  if (d.action === 'p-reporter') {
    var at = futurs.filter(function (e) { return e.getId() === texte_(d.id, 200); })[0];
    if (!at) return { ok: false, erreur: 'introuvable' };
    if (!modifiable_(at)) return { ok: false, erreur: 'tard', telephones: TELEPHONES };
    if (Number(at.getTag('jp_reports') || 0) >= REPORTS_MAX) return { ok: false, erreur: 'reports', telephones: TELEPHONES };
    var dispo = null;
    try { dispo = cal.getEventById(texte_(d.creneau, 200)); } catch (e) { dispo = null; }
    if (!dispo || typeEvenement_(dispo) !== 'dispo' || dispo.getTag('jp_statut') === 'demande') return { ok: false, erreur: 'pris' };
    if (!assezTot_(dispo.getStartTime())) return { ok: false, erreur: 'proche' };
    var duree = at.getEndTime() - at.getStartTime(), nDeb = dispo.getStartTime(), nFin = new Date(nDeb.getTime() + duree);
    if (horairesOk_(nDeb, nFin) !== true) return { ok: false, erreur: 'horaires' };
    var avant = plageLisible_(at.getStartTime(), at.getEndTime()), apres = plageLisible_(nDeb, nFin);
    if (horairesOk_(at.getStartTime(), at.getEndTime()) === true) creerDispo_(cal, at.getStartTime(), at.getEndTime(), '');
    dispo.deleteEvent();
    at.setTime(nDeb, nFin);
    at.setTag('jp_reports', String(Number(at.getTag('jp_reports') || 0) + 1));
    at.deleteTag('jp_rappel'); at.deleteTag('jp_checklist');
    majPrevus_(ref, ateliersDeDemande_(ligneDemande_(ref)), 'Reporté en ligne par le partenaire ' + quand + ' : ' + avant + ' → ' + apres + (motif ? ' (motif : ' + motif + ')' : ''));
    journal_('Atelier reporté en ligne', ref + ' : ' + avant + ' → ' + apres, qui);
    viderCache_();
    var titre = at.getTag('jp_titre') || at.getTitle(), s = [{ id: at.getId(), titre: titre, quand: apres, lieu: at.getLocation(), deb: nDeb, fin: nFin }];
    try { envoyerEquipe_('Atelier reporté par le partenaire : ' + structure, 'Atelier reporté en ligne', ['Le partenaire ' + structure + ' (' + ref + ') a reporté l’atelier « ' + titre + ' » :', liste_(['Avant : ' + avant, 'Maintenant : ' + apres]), 'Motif : ' + (motif || 'non précisé'), 'L’agenda Google est à jour, et l’ancien créneau est de nouveau libre.']); } catch (e) { /* quota */ }
    try { envoyer_(email, 'Nouvelle date confirmée : atelier « ' + titre + ' »', 'Votre atelier est reporté', ['Bonjour ' + qui + ',', 'C’est noté ! L’atelier « ' + titre + ' » est reporté :', liste_(['Nouvelle date : ' + apres, 'Ancienne date (annulée) : ' + avant]),
      'Vous trouverez en pièce jointe la nouvelle affiche. Pour mettre la date à jour dans votre agenda (pensez à effacer l’ancienne) :',
      liensAgenda_(s),
      'Proton, Apple, Thunderbird… : ouvrez le fichier joint « ateliers-unis-cite.ics ».',
      'Ce report était le seul possible en ligne pour cet atelier. Pour tout autre changement, appelez-nous au ' + TELEPHONES + '.',
      'À très bientôt,\nL’équipe des volontaires Unis-Cité Val-d’Oise'], [affichePdf_(s, structure), ics_(s)]); } catch (e) { /* quota */ }
    return { ok: true, nouvelle: iso_(nDeb) };
  }
  return { ok: false, erreur: 'action' };
}

/* ------------------------------------------------------------------ La veille : check-list pour l’équipe */
function checklistVeille_() {
  var cal = agenda_(), demain = Utilities.formatDate(new Date(Date.now() + 86400000), FUSEAU, 'yyyy-MM-dd');
  cal.getEvents(dateParis_(demain, '00:00'), dateParis_(demain, '23:59')).forEach(function (ev) {
    if (typeEvenement_(ev) !== 'atelier' || ev.getTag('jp_checklist') === '1') return;
    var theme = ev.getTag('jp_theme'), titre = ev.getTag('jp_titre') || ev.getTitle(), ref = ev.getTag('jp_demande'), l = ref ? ligneDemande_(ref) : null, v = l ? l.valeurs : null;
    var infos = ['Quand : ' + plageLisible_(ev.getStartTime(), ev.getEndTime()) + ' (arriver 15 minutes avant)', 'Où : ' + (ev.getLocation() || 'adresse à vérifier')];
    if (v) infos.push('Structure : ' + v[COL['Structure'] - 1] + ' (' + v[COL['Type'] - 1] + ', ' + v[COL['Commune'] - 1] + ')',
      'Contact : ' + v[COL['Contact'] - 1] + (v[COL['Téléphone'] - 1] ? ' – ' + v[COL['Téléphone'] - 1] : '') + ' – ' + v[COL['E-mail'] - 1],
      'Participants attendus : ' + (v[COL['Participants'] - 1] || 'non précisé'), 'Sur place : ' + (v[COL['Équipement'] - 1] || 'équipement non précisé : prévoir la version sans écran'));
    var aTheme = theme && ['arnaques', 'chutes', 'ia', 'urgences'].indexOf(theme) >= 0;
    var check = ['Ordinateur chargé, avec son chargeur',
      aTheme ? 'Le diaporama préparé hors connexion (bouton « Préparer l’atelier hors connexion » sur la page du diaporama)' : 'Le support de l’atelier préparé',
      'Câble HDMI et adaptateur, rallonge ou multiprise', 'Une petite enceinte si la salle est grande',
      'La version sans écran imprimée, au cas où l’écran ne marche pas', 'Le déroulé imprimé', 'Les diplômes imprimés (un par participant) et les marque-pages',
      'La feuille de présence imprimée (âges, femmes et hommes, sans nom) : ' + SITE + FEUILLE_PRESENCE,
      'Aux questions de départ et d’arrivée : compter les mains, pour le bilan', 'Téléphone chargé, et le numéro du contact', 'Le trajet : partir à temps'];
    var liens = aTheme ? ['Diaporama : ' + SITE + 'diapo-' + theme + '.html', 'Déroulé : ' + SITE + 'deroule-' + theme + '.html', 'Version sans écran : ' + SITE + 'papier/Atelier-sans-ecran-' + theme + '.pdf'] : ['Outils : ' + SITE + 'atelier.html'];
    try { envoyerEquipe_('Demain : atelier « ' + titre + ' » – check-list', 'Demain : ' + titre, ['L’atelier', liste_(infos), 'À ne pas oublier', liste_(check), 'Les liens', liste_(liens), 'Bon atelier !']); } catch (e) { /* quota */ }
    ev.setTag('jp_checklist', '1');
  });
}

/* ------------------------------------------------------------------ Le lundi : ce qui attend une action */
function aRelancer_(r) {
  var contacte = r[8] instanceof Date ? r[8] : null, relance = r[10] instanceof Date ? r[10] : null;
  if (r[7] !== 'Contacté' || !contacte) return '';
  if (!relance && (Date.now() - contacte) / 86400000 >= RELANCE_JOURS) return 'relancer';
  if (relance && (Date.now() - relance) / 86400000 >= 21) return 'sans-reponse';
  return '';
}
function suiviHebdo_() {
  var parts = [], f = feuille_().getSheetByName('Demandes'), n = f.getLastRow();
  var attente = [];
  if (n >= 2) f.getRange(2, 1, n - 1, ENTETES.length).getValues().forEach(function (v) {
    if (v[COL['Statut'] - 1] === 'Nouvelle' && v[1] instanceof Date && Date.now() - v[1] > 2 * 86400000) attente.push(v[0] + ' – ' + v[COL['Structure'] - 1] + ' (reçue le ' + lisible_(v[1]).slice(0, 10) + ')');
  });
  if (attente.length) parts.push('📨 Demandes sans réponse depuis plus de 2 jours : à recontacter en priorité', liste_(attente));
  var fp = prospection_(), np = fp.getLastRow(), rel = [], sr = [];
  if (np >= 2) fp.getRange(2, 1, np - 1, ENTETES_PROSPECTS.length).getValues().forEach(function (r) {
    var a = aRelancer_(r);
    if (a === 'relancer') rel.push(r[2] + ' (' + r[0] + ')'); else if (a === 'sans-reponse') sr.push(r[2] + ' (' + r[0] + ')');
  });
  if (rel.length) parts.push('📣 Prospection : ' + rel.length + ' structure' + (rel.length > 1 ? 's' : '') + ' contactée' + (rel.length > 1 ? 's' : '') + ' il y a plus de ' + RELANCE_JOURS + ' jours, sans réponse. Relancez-les une fois, une par une, depuis l’onglet Prospection (filtre « À relancer ») :',
    liste_(rel.slice(0, 15).concat(rel.length > 15 ? ['… et ' + (rel.length - 15) + ' autres'] : [])));
  if (sr.length) parts.push('Relancées il y a plus de 3 semaines, toujours sans réponse : passez-les en « Sans réponse » (pas de troisième message).', liste_(sr.slice(0, 15)));
  var sansBilan = [];
  agenda_().getEvents(new Date(Date.now() - 60 * 86400000), new Date()).forEach(function (ev) {
    if (typeEvenement_(ev) === 'atelier' && ev.getEndTime() < new Date() && ev.getTag('jp_bilan') !== '1') sansBilan.push((ev.getTag('jp_titre') || ev.getTitle()) + ' – ' + lisible_(ev.getStartTime()).slice(0, 10));
  });
  if (sansBilan.length) parts.push('📊 Ateliers passés sans bilan envoyé (onglet Ateliers) :', liste_(sansBilan));
  if (!parts.length) return;
  try { envoyerEquipe_('Suivi de la semaine – ateliers et prospection', 'Ce qui attend une action cette semaine', parts.concat(['Espace volontaires : ' + SITE + 'volontaires.html'])); } catch (e) { /* quota */ }
}

/* ------------------------------------------------------------------ Rapport d’activité (fin de mission) */
function rapport_(d, par) {
  var du = /^\d{4}-\d{2}-\d{2}$/.test(d.du) ? d.du : DEBUT_MISSION, au = /^\d{4}-\d{2}-\d{2}$/.test(d.au) ? d.au : Utilities.formatDate(new Date(), FUSEAU, 'yyyy-MM-dd');
  var t0 = dateParis_(du, '00:00'), t1 = new Date(Math.min(dateParis_(au, '23:59').getTime(), Date.now()));
  var r = { du: du, au: au, ateliers: [], parTheme: {}, participants: 0, ages: [0, 0, 0, 0], sexes: [0, 0], tranches: TRANCHES_AGE, communes: [], structures: [], avant: null, apres: null,
    demandes: { total: 0, parStatut: {}, parType: {} }, avis: { n: 0, note: null, revenir: 0, citations: [] }, prospection: { parStatut: {}, contactes: 0 }, site: null };
  var communes = {}, structures = {}, av = [], ap = [];
  agenda_().getEvents(t0, t1).forEach(function (ev) {
    if (typeEvenement_(ev) !== 'atelier' || ev.getEndTime() > new Date()) return;
    var ref = ev.getTag('jp_demande'), l = ref ? ligneDemande_(ref) : null;
    var structure = l ? l.valeurs[COL['Structure'] - 1] : (ev.getTitle().split(' – ')[1] || '');
    var a = { date: lisible_(ev.getStartTime()).slice(0, 10), titre: ev.getTag('jp_titre') || ev.getTitle(), theme: ev.getTag('jp_theme') || 'autre', structure: structure,
      commune: ev.getTag('jp_commune') || '', participants: parseInt(ev.getTag('jp_participants') || '0', 10) || 0,
      avant: ev.getTag('jp_avant') === '' || ev.getTag('jp_avant') === null ? null : Number(ev.getTag('jp_avant')),
      apres: ev.getTag('jp_apres') === '' || ev.getTag('jp_apres') === null ? null : Number(ev.getTag('jp_apres')), bilan: ev.getTag('jp_bilan') === '1' };
    r.ateliers.push(a);
    r.parTheme[a.theme] = (r.parTheme[a.theme] || 0) + 1;
    String(ev.getTag('jp_ages') || '').split(',').forEach(function (x, i) { if (i < 4) r.ages[i] += parseInt(x, 10) || 0; });
    String(ev.getTag('jp_sexes') || '').split(',').forEach(function (x, i) { if (i < 2) r.sexes[i] += parseInt(x, 10) || 0; });
    r.participants += a.participants;
    if (a.commune) communes[a.commune] = true;
    if (structure) structures[structure] = true;
    if (a.avant !== null && a.apres !== null && !isNaN(a.avant) && !isNaN(a.apres)) { av.push(a.avant); ap.push(a.apres); }
  });
  function moy(x) { return x.length ? Math.round(x.reduce(function (s, y) { return s + y; }, 0) / x.length) : null; }
  r.avant = moy(av); r.apres = moy(ap); r.communes = Object.keys(communes).sort(); r.structures = Object.keys(structures).sort();
  var f = feuille_().getSheetByName('Demandes'), n = f.getLastRow();
  if (n >= 2) f.getRange(2, 1, n - 1, ENTETES.length).getValues().forEach(function (v) {
    if (!(v[1] instanceof Date) || v[1] < t0 || v[1] > t1 || /TEST/i.test(String(v[COL['Structure'] - 1]))) return;
    r.demandes.total++;
    r.demandes.parStatut[v[2]] = (r.demandes.parStatut[v[2]] || 0) + 1;
    r.demandes.parType[v[4]] = (r.demandes.parType[v[4]] || 0) + 1;
  });
  var notes = [];
  lireAvis_().forEach(function (a) {
    if (a.date < t0 || a.date > t1) return;
    r.avis.n++; notes.push(a.note); if (a.revenir === 'Oui') r.avis.revenir++;
    if (a.citer && a.commentaire && r.avis.citations.length < 6) r.avis.citations.push({ texte: a.commentaire, qui: a.structure });
  });
  r.avis.note = notes.length ? Math.round(10 * notes.reduce(function (s, y) { return s + y; }, 0) / notes.length) / 10 : null;
  var fp = prospection_(), np = fp.getLastRow();
  if (np >= 2) fp.getRange(2, 1, np - 1, ENTETES_PROSPECTS.length).getValues().forEach(function (p) {
    r.prospection.parStatut[p[7]] = (r.prospection.parStatut[p[7]] || 0) + 1;
    if (p[8] instanceof Date && p[8] >= t0 && p[8] <= t1) r.prospection.contactes++;
  });
  try {   // statistiques anonymes du site (pages vues, parties terminées, votes en atelier)
    var fs = SpreadsheetApp.openById(STATS_ID).getSheetByName('Événements'), ns = fs.getLastRow();
    if (ns >= 2) {
      var dep = Math.max(2, ns - 60000), site = { visites: 0, parties: 0, votes: 0 };
      fs.getRange(dep, 1, ns - dep + 1, 4).getValues().forEach(function (x) {
        var q = x[0] instanceof Date ? x[0] : new Date(x[0]);
        if (q < t0 || q > t1) return;
        if (x[3] === 'visite') site.visites++; else if (x[3] === 'fin') site.parties++; else if (x[3] === 'vote') site.votes++;
      });
      r.site = site;
    }
  } catch (e) { r.site = null; }
  if (d.envoyer) {
    var pdf = rapportPdf_(r);
    envoyerEquipe_('Rapport d’activité ' + du + ' → ' + au, 'Rapport d’activité', ['Le rapport d’activité des ateliers (' + du + ' → ' + au + ') est en pièce jointe, en PDF.', 'Préparé à la demande de : ' + (par || 'un volontaire') + '.'], [pdf]);
    journal_('Rapport d’activité envoyé', du + ' → ' + au, par);
    r.envoye = Session.getEffectiveUser().getEmail();
  }
  r.ok = true;
  return r;
}
function rapportPdf_(r) {
  function dateFr(ymd) { var p = ymd.split('-'); return p[2] + '/' + p[1] + '/' + p[0]; }
  function bloc(lib, val, couleur) { return '<td style="padding:10px;border:3pt solid ' + (couleur || '#F39200') + ';width:25%;text-align:center"><div style="font-size:26pt;font-weight:bold">' + val + '</div><div style="font-size:10.5pt">' + lib + '</div></td>'; }
  var noms = { arnaques: 'Arnaques', chutes: 'Prévention des chutes', ia: 'Intelligence artificielle', urgences: 'Urgences et maison', autre: 'Autre thème' };
  var th = 'style="padding:6px;border:1px solid #bbb;text-align:left;background:#FFF4E0"', td = 'style="padding:6px;border:1px solid #bbb"';
  var lignes = r.ateliers.map(function (a) {
    return '<tr><td ' + td + '>' + a.date + '</td><td ' + td + '>' + echapper_(noms[a.theme] || a.titre) + '</td><td ' + td + '>' + echapper_(a.structure) + '</td><td ' + td + '>' + echapper_(a.commune) + '</td><td ' + td + ' align="center">' + (a.participants || '—') +
      '</td><td ' + td + ' align="center">' + (a.avant === null || isNaN(a.avant) ? '—' : a.avant + ' %') + ' → ' + (a.apres === null || isNaN(a.apres) ? '—' : a.apres + ' %') + '</td></tr>';
  }).join('');
  function compte(o) { return Object.keys(o).map(function (k) { return echapper_(k || '—') + ' : ' + o[k]; }).join(' · ') || '—'; }
  var html = '<html><head><meta charset="utf-8"><style>@page{size:A4;margin:15mm}td,th{font-size:10.5pt}h2{font-size:14pt;margin:16pt 0 6pt;border-bottom:2pt solid #F39200}</style></head>' +
    '<body style="font-family:Arial,sans-serif;color:#1F2A44;font-size:11.5pt;line-height:1.4">' +
    '<div style="border-bottom:6pt solid #F39200;padding-bottom:6pt"><div style="font-size:20pt;font-weight:bold">Rapport d’activité – Ateliers de prévention seniors</div>' +
    '<div>Unis-Cité Val-d’Oise, volontaires en service civique – du ' + dateFr(r.du) + ' au ' + dateFr(r.au) + '</div></div>' +
    '<table style="border-collapse:separate;border-spacing:6pt;width:100%;margin-top:10pt"><tr>' +
    bloc('ateliers animés', r.ateliers.length) + bloc('participants', r.participants || '—') + bloc('communes', r.communes.length) + bloc('structures partenaires', r.structures.length) + '</tr><tr>' +
    bloc('bonnes réponses au début', r.avant === null ? '—' : r.avant + ' %', '#1F2A44') + bloc('bonnes réponses à la fin', r.apres === null ? '—' : r.apres + ' %', '#1d7a3a') +
    bloc('note des partenaires', r.avis.note === null ? '—' : String(r.avis.note).replace('.', ',') + '/5', '#1F2A44') + bloc('demandes reçues', r.demandes.total, '#1F2A44') + '</tr></table>' +
    '<h2>Les ateliers</h2>' + (lignes ? '<table style="border-collapse:collapse;width:100%"><tr><th ' + th + '>Date</th><th ' + th + '>Atelier</th><th ' + th + '>Structure</th><th ' + th + '>Commune</th><th ' + th + '>Participants</th><th ' + th + '>Bonnes réponses début → fin</th></tr>' + lignes + '</table>' : '<p>Aucun atelier sur cette période.</p>') +
    (r.ages.some(Boolean) ? '<p>Âge des participants (feuilles de présence) : ' + r.tranches.map(function (t, i) { return t + ' : ' + r.ages[i]; }).join(' · ') + '.' +
      (r.sexes[0] || r.sexes[1] ? ' Femmes : ' + r.sexes[0] + ' · Hommes : ' + r.sexes[1] + '.' : '') + '</p>' : '') +
    '<p>Par thème : ' + compte(Object.keys(r.parTheme).reduce(function (o, k) { o[noms[k] || k] = r.parTheme[k]; return o; }, {})) + '</p>' +
    (r.communes.length ? '<p>Communes : ' + echapper_(r.communes.join(', ')) + '.</p>' : '') +
    '<h2>Les demandes et les partenaires</h2><p>' + r.demandes.total + ' demande' + (r.demandes.total > 1 ? 's' : '') + ' reçue' + (r.demandes.total > 1 ? 's' : '') + ' en ligne. Par statut : ' + compte(r.demandes.parStatut) + '.<br>Par type de structure : ' + compte(r.demandes.parType) + '.</p>' +
    '<p>Avis des partenaires : ' + r.avis.n + (r.avis.n ? ' (note moyenne ' + String(r.avis.note).replace('.', ',') + '/5 ; ' + r.avis.revenir + ' souhaitent un autre atelier)' : '') + '.</p>' +
    r.avis.citations.map(function (c) { return '<p style="margin:4pt 0 4pt 14pt;font-style:italic">« ' + echapper_(c.texte) + ' » – ' + echapper_(c.qui) + '</p>'; }).join('') +
    '<h2>La prospection</h2><p>' + r.prospection.contactes + ' structure' + (r.prospection.contactes > 1 ? 's' : '') + ' contactée' + (r.prospection.contactes > 1 ? 's' : '') + ' sur la période (CCAS et mairies du Val-d’Oise). État de la liste : ' + compte(r.prospection.parStatut) + '.</p>' +
    (r.site ? '<h2>Le site des jeux</h2><p>' + r.site.visites + ' pages vues, ' + r.site.parties + ' parties terminées et ' + r.site.votes + ' votes en atelier, sur la période (statistiques anonymes, sans cookie).</p>' : '') +
    '<p style="font-size:9pt;color:#444;margin-top:18pt">Rapport préparé automatiquement à partir de l’agenda des ateliers, des demandes en ligne, des avis des partenaires et des statistiques anonymes du site uc95.github.io/jeux-prevention. ' +
    'Participants et résultats : saisis par les volontaires dans le bilan de chaque atelier. ' + echapper_(ADRESSE_ANTENNE) + '.</p></body></html>';
  return Utilities.newBlob(html, 'text/html', 'rapport.html').getAs('application/pdf').setName('Rapport-activite-ateliers-' + r.du + '-' + r.au + '.pdf');
}
