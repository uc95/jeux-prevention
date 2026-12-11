// © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE).
/**
 * Statistiques anonymes des jeux de prévention – Unis-Cité Val-d'Oise
 *
 * Mise en place (une seule fois, sur le compte Google Unis-Cité) :
 *   1. Exécuter la fonction installer() : elle crée le Google Sheet
 *      « Stats – Jeux de prévention (anonymes) » avec le tableau de bord.
 *   2. Déployer > Nouveau déploiement > Application Web
 *      « Exécuter en tant que : moi », « Qui peut accéder : Tout le monde ».
 *   3. Copier l'URL de l'application Web dans outils/contenu.py (STATS_URL).
 *
 * Ce qui est enregistré : la date du jour, le jeu, le type d'événement, la question,
 * juste/faux, le score, la provenance (QR code d'atelier) et la réponse à
 * « Avez-vous participé à un atelier ? ». Rien d'autre : pas d'adresse IP (Apps Script
 * ne la reçoit pas), pas d'identifiant, pas de texte libre, pas de cookie.
 */

var NOM_FICHIER = 'Stats – Jeux de prévention (anonymes)';
// Pages et modules du site (généré par outils/build.py).
var JEUX = [
  'accessibilite', 'accueil', 'achats', 'achats-annonces', 'agenda', 'arnaques', 'arnaques-banque',
  'arnaques-codes', 'arnaques-qr', 'arnaques-sante', 'arnaques-sentiments', 'arnaques-sms', 'arnaques-tel',
  'atelier', 'avis', 'chutes', 'chutes-relever', 'chutes-salon', 'chutes-vf', 'demarchage', 'demarchage-droits',
  'demarchage-faux-agents', 'demarches', 'demarches-gratuit', 'demarches-sites', 'deroule-arnaques',
  'deroule-chutes', 'deroule-ia', 'deroule-urgences', 'diapo-arnaques', 'diapo-chutes', 'diapo-ia',
  'diapo-urgences', 'diaporamas', 'diplomes', 'droits', 'gestes', 'gestes-33700', 'gestes-alerte',
  'gerer', 'gestes-bloquer', 'gestes-franceconnect', 'gestes-majs', 'gestes-site', 'ia', 'ia-discussion', 'ia-vf',
  'ia-voix', 'messageries', 'messageries-whatsapp', 'motsdepasse', 'motsdepasse-vf', 'numeros', 'organiser',
  'sondage-arnaques', 'sondage-chutes', 'sondage-ia', 'sondage-urgences', 'traduction-ar', 'traduction-pt',
  'traduction-tr', 'urgences', 'urgences-appel', 'urgences-canicule', 'urgences-co', 'urgences-froid',
  'volontaires'
];
// « vote » : en atelier collectif, mains levées pour la bonne réponse (Valeur) sur le nombre de participants (Max).
var TYPES = ['visite', 'debut', 'reponse', 'indices', 'fin', 'atelier', 'option', 'vote'];
var RESULTATS = ['', 'juste', 'faux', 'oui', 'non', 'nsp', 'ecouter', 'lecture-auto', 'agrandir', 'sons-coupes',
  'vitesse-voix', 'facile-a-lire', 'police-dyslexie', 'installation', 'hors-connexion', 'partage'];
var ENTETES = ['Date', 'Semaine', 'Jeu', 'Type', 'Question', 'Résultat', 'Valeur', 'Max', 'Juste (1/0)', 'Provenance'];

/* ------------------------------------------------------------------ Installation */
var BILAN = 'Bilan de mission';
// Reconstruit le tableau de bord du fichier existant et vide les lignes de test.
function reparerTableauDeBord() {
  var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
  if (!id) { installer(); return; }
  var ss = SpreadsheetApp.openById(id);
  var ev = ss.getSheetByName('Événements');
  if (ev && ev.getLastRow() > 1 && ev.getLastRow() <= 10) ev.deleteRows(2, ev.getLastRow() - 1);
  ['Tableau de bord', 'Mode d’emploi'].forEach(function (n) { var f = ss.getSheetByName(n); if (f) ss.deleteSheet(f); });
  construire(ss);
  construireBilan(ss);
  Logger.log('Tableau de bord reconstruit : ' + ss.getUrl());
}

function installer() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('SHEET_ID')) {
    Logger.log('Déjà installé : ' + SpreadsheetApp.openById(props.getProperty('SHEET_ID')).getUrl());
    return;
  }
  var ss = SpreadsheetApp.create(NOM_FICHIER);
  ss.setSpreadsheetTimeZone('Europe/Paris');
  props.setProperty('SHEET_ID', ss.getId());
  construire(ss);
  construireBilan(ss);
  Logger.log('Google Sheet créé : ' + ss.getUrl());
}

// Les formules s'écrivent au format anglais (virgules), puis le fichier repasse en français.
function construire(ss) {
  ss.setSpreadsheetLocale('en_US');
  var ORANGE = '#F39200', CREME = '#FFF8F0', NUIT = '#1F2A44', CARTE = '#FFEBD2';

  // --- Événements (données brutes)
  var ev = ss.getSheetByName('Événements');
  if (!ev) {
  ev = ss.getSheets()[0].setName('Événements');
  ev.getRange(1, 1, 1, ENTETES.length).setValues([ENTETES]).setFontWeight('bold').setBackground(NUIT).setFontColor('#FFFFFF');
  ev.setFrozenRows(1);
  ev.getRange('A:B').setNumberFormat('dd/MM/yyyy');
  ev.setColumnWidths(1, ENTETES.length, 120);
  ev.setColumnWidth(5, 260);
  ev.getRange(1, 1, 1, ENTETES.length).protect().setWarningOnly(true);
  }

  // --- Tableau de bord
  var tb = ss.insertSheet('Tableau de bord', 0);
  tb.setHiddenGridlines(true);
  tb.getRange('A1:L200').setBackground(CREME).setFontFamily('Nunito').setVerticalAlignment('middle');
  tb.setColumnWidths(1, 12, 115);
  tb.setColumnWidth(1, 260);
  tb.getRange('A1').setValue('Jeux de prévention : statistiques anonymes').setFontSize(18).setFontWeight('bold').setFontColor(NUIT);
  tb.getRange('A2').setValue('Unis-Cité Val-d’Oise · se met à jour tout seul · uc95.github.io/jeux-prevention').setFontColor('#4A5568');

  var E = "'Événements'!";
  var kpi = [
    ['Visites', '=COUNTIF(' + E + 'D2:D,"visite")'],
    ['Parties commencées', '=COUNTIF(' + E + 'D2:D,"debut")'],
    ['Parties terminées', '=COUNTIF(' + E + 'D2:D,"fin")'],
    ['Bonnes réponses', '=IFERROR(AVERAGE(' + E + 'I2:I),"–")'],
    ['Venus après un atelier', '=IFERROR(COUNTIFS(' + E + 'D2:D,"visite",' + E + 'J2:J,"atelier*")/COUNTIF(' + E + 'D2:D,"visite"),"–")'],
    ['Ont utilisé « Écouter »', '=COUNTIFS(' + E + 'D2:D,"option",' + E + 'F2:F,"ecouter")']
  ];
  kpi.forEach(function (k, i) {
    var col = 1 + i * 2;
    tb.getRange(4, col).setValue(k[0]).setFontWeight('bold').setFontColor('#4A5568').setWrap(true);
    tb.getRange(5, col).setFormula(k[1]).setFontSize(22).setFontWeight('bold').setFontColor('#B45309').setHorizontalAlignment('left');
  });
  tb.getRange('G5').setNumberFormat('0%');
  tb.getRange('I5').setNumberFormat('0%');
  tb.getRange(4, 1, 2, 12).setBackground(CARTE);

  function titre(cellule, texte) { tb.getRange(cellule).setValue(texte).setFontSize(13).setFontWeight('bold').setFontColor(NUIT); }
  function entete(plage) { tb.getRange(plage).setFontWeight('bold').setBackground(NUIT).setFontColor('#FFFFFF'); }
  var R = "'Événements'!A2:J";

  // Par jeu (A8)
  titre('A7', 'Par jeu');
  tb.getRange('A8').setFormula('=IFERROR(QUERY(' + R + ",\"select C, count(D) where D = 'debut' and C <> '' group by C order by count(D) desc label C 'Jeu', count(D) 'Parties commencées'\",0),\"Pas encore de données\")");
  tb.getRange('D8').setFormula('=IFERROR(QUERY(' + R + ",\"select C, sum(G)/sum(H) where D = 'fin' group by C label C 'Jeu', sum(G)/sum(H) 'Score moyen'\",0),\"Pas encore de données\")");

  // Questions les plus difficiles (A16)
  titre('A15', 'Les questions, de la plus difficile à la plus facile');
  tb.getRange('A16').setFormula('=IFERROR(QUERY(' + R + ",\"select E, C, count(I), avg(I) where D = 'reponse' and E <> '' group by E, C order by avg(I) asc label E 'Question', C 'Jeu', count(I) 'Réponses', avg(I) 'Bonnes réponses'\",0),\"Pas encore de données\")");
  tb.getRange('D17:D60').setNumberFormat('0%');
  tb.getRange('E9:E14').setNumberFormat('0%');

  // Mission loupe (G16)
  titre('G15', 'Mission loupe : indices trouvés');
  tb.getRange('G16').setFormula('=IFERROR(QUERY(' + R + ",\"select E, sum(G)/sum(H) where D = 'indices' group by E order by sum(G)/sum(H) asc label E 'Message', sum(G)/sum(H) 'Indices trouvés'\",0),\"Pas encore de données\")");
  tb.getRange('H17:H40').setNumberFormat('0%');

  // Par semaine, provenance, atelier, options (A64…)
  titre('A63', 'Visites par semaine');
  tb.getRange('A64').setFormula('=IFERROR(QUERY(' + R + ",\"select B, count(D) where D = 'visite' group by B order by B label B 'Semaine du', count(D) 'Visites'\",0),\"Pas encore de données\")");
  titre('D63', 'Provenance');
  tb.getRange('D64').setFormula('=IFERROR(QUERY(' + R + ",\"select J, count(D) where D = 'visite' group by J order by count(D) desc label J 'Provenance', count(D) 'Visites'\",0),\"Pas encore de données\")");
  titre('G63', 'A participé à un atelier ?');
  tb.getRange('G64').setFormula('=IFERROR(QUERY(' + R + ",\"select F, count(D) where D = 'atelier' group by F label F 'Réponse', count(D) 'Personnes'\",0),\"Pas encore de données\")");
  titre('J63', 'Options d’accessibilité');
  tb.getRange('J64').setFormula('=IFERROR(QUERY(' + R + ",\"select F, count(D) where D = 'option' group by F label F 'Option', count(D) 'Utilisations'\",0),\"Pas encore de données\")");
  ['A8:B8', 'D8:E8', 'A16:D16', 'G16:H16', 'A64:B64', 'D64:E64', 'G64:H64', 'J64:K64'].forEach(entete);
  tb.getRange('A64:A120').setNumberFormat('dd/MM/yyyy');

  // Graphiques, à droite des tableaux
  function graphique(type, plages, ligne, titreG, opts) {
    var b = tb.newChart().setChartType(type).setPosition(ligne, 14, 0, 0)
      .setOption('title', titreG).setOption('legend', { position: type === Charts.ChartType.PIE ? 'right' : 'none' })
      .setOption('colors', [ORANGE, NUIT, '#22703A', '#2457A6', '#B42318', '#F2C99B']).setOption('width', 620).setOption('height', 320);
    plages.forEach(function (p) { b = b.addRange(tb.getRange(p)); });
    Object.keys(opts || {}).forEach(function (k) { b = b.setOption(k, opts[k]); });
    tb.insertChart(b.build());
  }
  graphique(Charts.ChartType.COLUMN, ['A64:B120'], 4, 'Visites par semaine');
  graphique(Charts.ChartType.BAR, ['A16:A60', 'D16:D60'], 22, 'Bonnes réponses par question', { hAxis: { format: 'percent', minValue: 0, maxValue: 1 }, height: 560 });
  graphique(Charts.ChartType.PIE, ['D64:E80'], 52, 'Provenance des visites', { pieHole: 0.45 });
  graphique(Charts.ChartType.PIE, ['G64:H70'], 70, 'A participé à un atelier ?', { pieHole: 0.45 });

  // --- Mode d'emploi
  var me = ss.insertSheet('Mode d’emploi');
  me.setColumnWidth(1, 900);
  me.getRange('A1:A12').setValues([
    ['Statistiques anonymes des jeux de prévention'],
    ['Ce fichier se remplit tout seul quand quelqu’un joue sur uc95.github.io/jeux-prevention.'],
    [''],
    ['Ce qui est enregistré : la date du jour (sans l’heure), le jeu, juste ou faux pour chaque question, le nombre d’indices trouvés, le score final,'],
    ['la provenance (« atelier-… » si la personne a scanné le QR code d’un atelier, sinon « direct »), la réponse à « Avez-vous participé à un atelier ? »,'],
    ['et l’utilisation des options d’accessibilité (Écouter, Lecture auto, Agrandir).'],
    ['Ce qui n’est PAS enregistré : ni nom, ni adresse IP, ni identifiant, ni cookie, ni texte libre. Impossible de savoir qui a joué.'],
    ['Les visiteurs peuvent refuser les statistiques sur la page « Accessibilité » du site ; les navigateurs réglés sur « Ne pas me pister » ne sont jamais comptés.'],
    [''],
    ['Lire les chiffres : les questions avec le moins de bonnes réponses sont celles à retravailler en atelier.'],
    ['Attention : les personnes qui jouent sont volontaires. Ces chiffres montrent l’usage et ce qui est retenu, pas à eux seuls l’effet des ateliers :'],
    ['pour cela, utiliser aussi le questionnaire avant/après de fin d’atelier.']
  ]);
  me.getRange('A1').setFontSize(16).setFontWeight('bold');
  me.getRange('A1:A12').setWrap(true);

  SpreadsheetApp.flush();
  ss.setSpreadsheetLocale('fr_FR');
}

/* ------------------------------------------------------------------ Réception */
/* ------------------------------------------------------------------ Bilan de mission
   Un onglet lisible pour le bilan : ateliers, diaporamas, mains levées au début et à la fin,
   modules les plus joués et questions à retravailler. Tout est en formules : il se met à jour seul. */
function construireBilan(ss) {
  ss = ss || SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
  var ancien = ss.getSheetByName(BILAN); if (ancien) ss.deleteSheet(ancien);
  var locale = ss.getSpreadsheetLocale();
  ss.setSpreadsheetLocale('en_US');
  var CREME = '#FFF8F0', NUIT = '#1F2A44', CARTE = '#FFEBD2', ORANGE = '#F39200';
  var b = ss.insertSheet(BILAN, 0);
  b.setHiddenGridlines(true);
  b.getRange('A1:J120').setBackground(CREME).setFontFamily('Nunito').setVerticalAlignment('middle');
  b.setColumnWidth(1, 300); b.setColumnWidths(2, 9, 130);
  b.getRange('A1').setValue('Bilan de mission : ateliers de prévention').setFontSize(18).setFontWeight('bold').setFontColor(NUIT);
  b.getRange('A2').setValue('Unis-Cité Val-d’Oise · chiffres anonymes · se met à jour tout seul').setFontColor('#4A5568');
  var E = "'Événements'!", R = "'Événements'!A2:J";
  var kpi = [
    ['Ateliers avec questions de départ et d’arrivée', '=ROUNDUP(COUNTIFS(' + E + 'C2:C,"sondage-*",' + E + 'D2:D,"fin")/2,0)', '0'],
    ['Diaporamas ouverts', '=COUNTIFS(' + E + 'C2:C,"diapo-*",' + E + 'D2:D,"debut")', '0'],
    ['Exercices joués en groupe', '=COUNTIFS(' + E + 'D2:D,"debut",' + E + 'J2:J,"diaporama")+COUNTIFS(' + E + 'D2:D,"debut",' + E + 'J2:J,"projection*")', '0'],
    ['Parties jouées seul, chez soi', '=COUNTIFS(' + E + 'D2:D,"debut",' + E + 'J2:J,"<>diaporama",' + E + 'C2:C,"<>diapo-*",' + E + 'C2:C,"<>sondage-*")', '0'],
    ['Bonnes réponses du groupe au début', '=IFERROR(SUMIFS(' + E + 'G2:G,' + E + 'D2:D,"vote",' + E + 'E2:E,"Avant :*")/SUMIFS(' + E + 'H2:H,' + E + 'D2:D,"vote",' + E + 'E2:E,"Avant :*"),"–")', '0%'],
    ['Bonnes réponses du groupe à la fin', '=IFERROR(SUMIFS(' + E + 'G2:G,' + E + 'D2:D,"vote",' + E + 'E2:E,"Après :*")/SUMIFS(' + E + 'H2:H,' + E + 'D2:D,"vote",' + E + 'E2:E,"Après :*"),"–")', '0%']
  ];
  kpi.forEach(function (k, i) {
    var ligne = 4 + Math.floor(i / 3) * 3, col = 1 + (i % 3) * 3;
    b.getRange(ligne, col).setValue(k[0]).setFontWeight('bold').setFontColor('#4A5568').setWrap(true);
    b.getRange(ligne + 1, col).setFormula(k[1]).setNumberFormat(k[2]).setFontSize(24).setFontWeight('bold').setFontColor('#B45309').setHorizontalAlignment('left');
    b.getRange(ligne, col, 2, 2).setBackground(CARTE);
  });
  function titre(c, t) { b.getRange(c).setValue(t).setFontSize(13).setFontWeight('bold').setFontColor(NUIT); }
  function entete(p) { b.getRange(p).setFontWeight('bold').setBackground(NUIT).setFontColor('#FFFFFF'); }
  titre('A11', 'Questions de départ et d’arrivée : mains levées pour la bonne réponse');
  b.getRange('A12').setFormula('=IFERROR(QUERY(' + R + ",\"select E, sum(G)/sum(H), count(G) where D = 'vote' and (E starts with 'Avant :' or E starts with 'Après :') group by E order by E label E 'Question', sum(G)/sum(H) 'Bonnes réponses', count(G) 'Ateliers'\",0),\"Pas encore de données\")");
  b.getRange('B13:B40').setNumberFormat('0%');
  titre('E11', 'Exercices en groupe : mains levées par question');
  b.getRange('E12').setFormula('=IFERROR(QUERY(' + R + ",\"select E, sum(G)/sum(H), count(G) where D = 'vote' and not E starts with 'Avant :' and not E starts with 'Après :' and E <> '' group by E order by sum(G)/sum(H) asc label E 'Question', sum(G)/sum(H) 'Bonnes réponses', count(G) 'Fois'\",0),\"Pas encore de données\")");
  b.getRange('F13:F60').setNumberFormat('0%');
  titre('A44', 'Modules les plus joués (seul ou en groupe)');
  b.getRange('A45').setFormula('=IFERROR(QUERY(' + R + ",\"select C, count(D) where D = 'debut' and C <> '' and not C starts with 'diapo-' and not C starts with 'sondage-' group by C order by count(D) desc label C 'Module', count(D) 'Parties'\",0),\"Pas encore de données\")");
  titre('E44', 'Les 10 questions les plus ratées (joueurs seuls)');
  b.getRange('E45').setFormula('=IFERROR(QUERY(' + R + ",\"select E, avg(I), count(I) where D = 'reponse' and E <> '' group by E order by avg(I) asc limit 10 label E 'Question', avg(I) 'Bonnes réponses', count(I) 'Réponses'\",0),\"Pas encore de données\")");
  b.getRange('F46:F56').setNumberFormat('0%');
  titre('A80', 'Visites par mois');
  b.getRange('A81').setFormula('=IFERROR(QUERY(' + R + ",\"select year(A), month(A)+1, count(D) where D = 'visite' group by year(A), month(A)+1 order by year(A), month(A)+1 label year(A) 'Année', month(A)+1 'Mois', count(D) 'Visites'\",0),\"Pas encore de données\")");
  ['A12:C12', 'E12:G12', 'A45:B45', 'E45:G45', 'A81:C81'].forEach(entete);
  b.getRange('A12:A40').setWrap(true); b.getRange('E12:E60').setWrap(true);
  var g = b.newChart().setChartType(Charts.ChartType.BAR).addRange(b.getRange('A12:B24')).setPosition(4, 9, 0, 0)
    .setOption('title', 'Questions de départ et d’arrivée').setOption('legend', { position: 'none' })
    .setOption('colors', [ORANGE]).setOption('hAxis', { format: 'percent', minValue: 0, maxValue: 1 }).setOption('width', 560).setOption('height', 360).build();
  b.insertChart(g);
  b.getRange('A110').setValue('Comment lire : « Avant : … » = les mains levées au début de l’atelier, « Après : … » = les mêmes questions à la fin. '
    + 'L’écart montre ce que le groupe a retenu. Les exercices les moins réussis sont ceux à reprendre au prochain atelier.').setWrap(true).setFontColor('#4A5568');
  b.getRange('A110:J110').merge();
  SpreadsheetApp.flush();
  ss.setSpreadsheetLocale(locale || 'fr_FR');
  return ss.getUrl();
}

function doPost(e) {
  try {
    var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID');
    if (!id || !e || !e.postData) return reponse();
    var data = JSON.parse(e.postData.contents);
    var liste = Array.isArray(data) ? data.slice(0, 20) : [data];
    var maintenant = new Date();
    var jour = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate());
    var lundi = new Date(jour); lundi.setDate(jour.getDate() - ((jour.getDay() + 6) % 7));
    var lignes = [];
    liste.forEach(function (v) {
      var l = nettoyer(v);
      if (l) lignes.push([jour, lundi].concat(l));
    });
    if (!lignes.length) return reponse();
    var verrou = LockService.getScriptLock();
    verrou.waitLock(10000);
    try {
      var ss = SpreadsheetApp.openById(id);
      var f = ss.getSheetByName('Événements');
      f.getRange(f.getLastRow() + 1, 1, lignes.length, ENTETES.length).setValues(lignes);
      // L'onglet « Bilan de mission » se crée tout seul la première fois (versions installées avant lui)
      if (!ss.getSheetByName(BILAN)) construireBilan(ss);
    } finally { verrou.releaseLock(); }
  } catch (err) { /* on ignore les envois invalides */ }
  return reponse();
}
function doGet() { return reponse(); }
function reponse() { return ContentService.createTextOutput('ok'); }

// N'accepte que des valeurs connues : rien de personnel ne peut entrer.
function nettoyer(v) {
  if (!v || typeof v !== 'object') return null;
  if (JEUX.indexOf(v.jeu) === -1 || TYPES.indexOf(v.type) === -1) return null;
  var res = RESULTATS.indexOf(v.resultat) === -1 ? '' : v.resultat;
  var q = String(v.question || '').slice(0, 60);
  if (q && !/^[A-Za-zÀ-ÿ0-9][A-Za-zÀ-ÿ0-9 '’(),:.?\/-]*$/.test(q)) q = '';
  var val = entier(v.valeur), max = entier(v.max);
  var src = String(v.source || '');
  if (!/^[a-z0-9-]{1,30}$/.test(src)) src = 'direct';
  var juste = v.type === 'reponse' ? (res === 'juste' ? 1 : 0) : '';
  return [v.jeu, v.type, q, res, val, max, juste, src];
}
function entier(x) { var n = Math.round(Number(x)); return isFinite(n) && n >= 0 && n <= 100 ? n : 0; }

/* Pour vérifier l'installation sans passer par le site */
function testerEnvoi() {
  doPost({ postData: { contents: JSON.stringify([
    { jeu: 'arnaques', type: 'visite', source: 'test' },
    { jeu: 'arnaques', type: 'reponse', question: 'TEST – à supprimer', resultat: 'juste', source: 'test' }
  ]) } });
  Logger.log('Deux lignes de test ajoutées dans l’onglet Événements (provenance « test »). Supprimez-les ensuite.');
}
