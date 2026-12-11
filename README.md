# Jeux de prévention

Petits jeux en ligne pour les seniors, en prolongement des ateliers de prévention des volontaires en service civique d’Unis-Cité (Val-d’Oise).

**Adresse du site :** https://uc95.github.io/jeux-prevention/

Le site est découpé en **10 thèmes** et **26 modules courts** (2 à 4 minutes chacun). Chaque module est **validé** à partir de 60 % des étoiles. La progression est gardée dans le navigateur (stockage local, rien n’est envoyé) et s’affiche sur l’accueil.

| Thème (page) | Modules |
|---|---|
| `arnaques.html` | Arnaques par SMS et mail · Arnaques au téléphone · Déjouer le faux conseiller bancaire (simulation) · Codes reçus par SMS · QR codes piégés · Arnaques aux sentiments |
| `chutes.html` | Le salon piégé · Se relever après une chute · Vrai ou faux |
| `ia.html` | Discuter avec une IA · Vrai ou faux · Voix et vidéos truquées |
| `demarches.html` | Trouver le vrai site officiel (démarches administratives) |
| `achats.html` | Petites annonces et faux sites |
| `messageries.html` | Pièges sur WhatsApp |
| `motsdepasse.html` | Mots de passe : vrai ou faux |
| `demarchage.html` | Démarchage : vos droits (règles en vigueur fin 2026) · Faux agents à domicile |
| `gestes.html` | Simulations : signaler au 33700 · bloquer un numéro · trouver le site officiel · fausse alerte virus · mises à jour · FranceConnect |
| `urgences.html` | Appeler les secours (simulation) · Monoxyde de carbone : vrai ou faux |

Les sources des faits (sites officiels, vérifiés le 3 décembre 2026) sont notées en tête de `outils/nouveaux.py` et dans les commentaires de `outils/modules.py`.

Les modules sont générés en `m-<module>.html`. Les questions sont **tirées au hasard** à chaque partie (« Rejouer avec d’autres questions »).

Autres pages : `numeros.html` (numéros utiles), `atelier.html` (mode atelier), `accessibilite.html` (réglages, statistiques, progression, installation).

## Diaporamas des ateliers

`diaporamas.html` liste les trois diaporamas (arnaques, chutes, IA). Chaque diaporama (`diapo-<id>.html`) montre les diapos de l’atelier, avec les exercices du site glissés au bon moment : l’exercice se joue dans la diapo (`m-<module>.html?diapo=1`), puis « Continuer le diaporama » passe à la diapo suivante.

- Navigation : boutons, flèches du clavier, glisser du doigt, sommaire, lien direct vers une diapo (`diapo-arnaques.html#12`).
- Plein écran, texte de chaque diapo (lu par le bouton Écouter et par les lecteurs d’écran), notes de l’animateur (masquées par défaut).
- Vidéos : celles de YouTube ne se chargent que si l’on appuie sur « Lancer la vidéo » ; celles du Drive ne sont pas publiées (lien vers la source officielle quand elle existe).

**Projeter :**
- « Plein écran » (ou la touche F) : seulement la diapo, comme Google Slides. Les boutons n’apparaissent que si l’on bouge la souris.
- « Mode présentateur » : ouvre une 2e fenêtre à mettre sur le vidéoprojecteur (seulement la diapo) ; la fenêtre de l’ordinateur montre le minuteur, la diapo en cours, la précédente et la suivante, et les notes (taille réglable). Les deux fenêtres suivent la même diapo.
- Les exercices sont « à l’échelle » : ils remplissent la diapo en entier, sans défilement, pour être lisibles de loin.

## Diplômes

`diplomes.html` propose les 5 diplômes en PDF (A4 paysage), à imprimer et à remplir à la main. Les PDF sont dans `diplomes/` ; ils viennent du design des diplômes. Un module validé affiche un lien vers le diplôme de son atelier.

**Mettre à jour un diaporama** après l’avoir modifié dans Google Slides :
1. Exporter le diaporama en PDF, et lire ses textes et notes avec l’API Google Slides (fichier JSON).
2. `python3 outils/preparer_diapos.py arnaques export.pdf lecture.json` (écrit `diapos/arnaques/*.webp` et `outils/diapos/arnaques.json`).
3. Si besoin, ajuster dans `outils/diaporamas.py` les exercices insérés, les textes des diapos qui ne sont qu’une image, et les vidéos.
4. `python3 outils/build.py`.

## Mode atelier (projection)

`atelier.html` ouvre chaque module avec `?projection=1` : texte très grand, bouton plein écran, ligne « Votez à main levée » sous chaque question. En projection, la progression n’est pas enregistrée et seules les visites, débuts et fins de module partent dans les statistiques (provenance « projection »).

## Application installable

Le site s’installe comme une application (Android, ordinateur avec Chrome ou Edge ; sur iPhone : Partager → « Sur l’écran d’accueil »). Il marche ensuite hors connexion pour les pages et les sons déjà ouverts (`sw.js`, `manifest.webmanifest`).

QR codes : `img/qr-site.png` (le site) et `img/qr-questionnaire-ia.png` (le questionnaire de l’atelier IA).

## Accessibilité

- Gros caractères, fort contraste, gros boutons, aucun chrono, étoiles et petits sons pour encourager.
- **Écouter** lit la question, les réponses et les explications avec des fichiers audio enregistrés à l’avance (`audio/`) : ça marche sur tous les appareils, même sans voix installée. **Lecture auto** lit chaque nouvelle étape toute seule.
- Compatible lecteurs d’écran (VoiceOver, TalkBack, NVDA, Narrateur) et clavier : tout est en boutons, le focus va sur chaque explication, les dessins décoratifs sont masqués, un lien « Aller au contenu ».
- Vérifié avec axe-core (WCAG 2.1 AA) : aucune erreur.
- **Réglages** : vitesse de la voix (lente, normale, rapide), **Facile à lire** (explications courtes, une phrase par ligne ; inspiré du FALC, non validé officiellement), **police pour la dyslexie** (OpenDyslexic), sons, lecture auto.
- Pas d’inscription, pas de cookies.

## Statistiques anonymes

Le site envoie des statistiques anonymes au Google Sheet « Stats – Jeux de prévention (anonymes) » du compte Unis-Cité (prevuc95), via le script Apps Script `outils/stats.gs` (projet « Stats anonymes – Jeux de prévention »).

- Envoyé : jeu, juste/faux par question, indices trouvés, score, date du jour, provenance (`?src=atelier-…` des QR codes des diaporamas), réponse à « Avez-vous participé à un atelier ? », options d’accessibilité utilisées.
- Jamais envoyé : nom, adresse IP, identifiant, cookie, texte libre. Le script refuse toute valeur non prévue.
- Les visiteurs peuvent refuser sur la page Accessibilité ; « Ne pas me pister » est respecté.
- QR codes par atelier : `img/qr-site-atelier-arnaques.png`, `img/qr-site-atelier-chutes.png`, `img/qr-site-atelier-ia.png`, `img/qr-site-atelier-urgences.png`.
- Si vous ajoutez un module, ajoutez son identifiant à la liste `JEUX` de `outils/stats.gs` et republiez le script (Déployer → Gérer les déploiements → modifier → nouvelle version).
- Pour couper les statistiques : vider `STATS_URL` dans `outils/contenu.py` et relancer `outils/build.py`.

## Modifier le contenu

Les pages HTML et les fichiers audio sont **générés** : ne les modifiez pas à la main.

1. Modifiez les textes dans `outils/contenu.py` (questions de base) et `outils/modules.py` (thèmes, modules, simulations, versions « Facile à lire ») et `outils/nouveaux.py` (modules de décembre 2026). Les indices de la « mission loupe » s’écrivent `[[texte affiché|titre de l’indice|explication]]`.
2. Installez la synthèse vocale : `pip install piper-tts`, et placez la voix `fr_FR-siwis-medium.onnx` et `fr_FR-siwis-medium.onnx.json` dans `outils/voix/`. On les trouve dans les voix Piper (rhasspy/piper-voices).
3. Lancez `python3 outils/build.py`. Seules les phrases nouvelles ou modifiées sont enregistrées.
4. Poussez sur `main` : GitHub Pages publie en une ou deux minutes.

Les moteurs de jeu sont dans `app.js`, l’apparence dans `style.css`.

## Crédits

Voix : « Siwis », voix française libre de Piper, sous licence Creative Commons Attribution 4.0.
Police : OpenDyslexic, sous licence SIL Open Font License (`fonts/OFL-OpenDyslexic.txt`).


## Droits d’auteur

© 2026 Unis-Cité Val-d’Oise. Tous droits réservés : **aucune licence n’est accordée** (voir [`LICENSE`](LICENSE)).
Le site, les jeux, les diaporamas, les diplômes, les enregistrements audio et le code ne peuvent pas être copiés,
modifiés ni réutilisés sans l’autorisation écrite d’Unis-Cité Val-d’Oise (prevuc95@gmail.com).
Les mentions sont posées partout : pied de chaque page, page `droits.html`, en-tête des fichiers de code,
commentaire en haut de chaque page HTML, balises `meta`, message dans la console, et une petite mention
en bas à droite de chaque image de diapo (ajoutée par `outils/preparer_diapos.py`).
Les éléments de tiers (logos, vidéos officielles, voix Siwis, police OpenDyslexic) gardent leurs propres conditions.


## Outils d’atelier (décembre 2026)

- **Questions de départ et d’arrivée** : chaque diaporama commence et finit par les mêmes 3 questions
  (`SONDAGES` dans `outils/diaporamas.py`, page `m-sondage-<diaporama>.html`). L’animateur compte les mains
  levées ; à la fin, le site compare le début et la fin (gardé sur l’appareil 12 heures) et envoie des
  statistiques anonymes de type `vote` (« Avant : … », « Après : … »).
- **Déroulés à imprimer** : `deroule-<diaporama>.html` (heure de début réglable) et `deroules/Deroule-<diaporama>.pdf`
  (régénérer les PDF avec Playwright après un changement de diaporama). Durées : « (x min) » dans les notes,
  sinon `durees` dans `outils/diaporamas.py`, sinon 2 minutes.
- **Préparer l’atelier hors connexion** : bouton dans chaque diaporama ; met en cache (`jp-atelier`, `jp-audio`)
  le diaporama, ses images, ses exercices et leurs voix (liste `HORS_LIGNE` générée par `build.py`).
  Les vidéos YouTube demandent internet.
- **Vue présentateur** : temps prévu à la diapo en cours, « en avance » ou « en retard », bouton Écran noir.
- **Télécommande de présentation** : Page suivante / flèche droite lance l’exercice ou la vidéo, puis appuie
  sur le bouton principal de l’exercice (Montrer la réponse, Suivante…), puis passe à la diapo suivante.
  Page précédente revient en arrière ; B ou point = écran noir ; F5 = plein écran. Choisir une réponse se fait
  au doigt ou à la souris.
- **Vidéos** : sous-titres français demandés par défaut.
- **Bilan de mission** : onglet « Bilan de mission » du Google Sheet des statistiques (créé tout seul au
  premier envoi après la mise à jour du script, ou avec `construireBilan()` dans Apps Script).
- **Affiche** : `diplomes/Affiche-jeux-prevention.pdf` (A4, QR code vers le site avec `?src=affiche` pour
  compter les visites venues de l’affiche).

## Partenaires, agenda et espace volontaires (décembre 2026)

- **Diaporama « Urgences et maison »** (4ᵉ atelier) : copie Google Slides « Urgences et maison – Seniors » (Drive de Joachim), 20 diapos, exercices `urgences-appel`, `urgences-co`, `urgences-canicule`, `urgences-froid`, questions de départ et d’arrivée, déroulé `deroule-urgences.html` et `deroules/Deroule-urgences.pdf`. Pour le mettre à jour : exporter le PDF et la lecture de l’API, puis `python3 outils/preparer_diapos.py urgences <export.pdf> <lecture_api.json>`.
- **Envoyer à un proche** : en bas des modules, des thèmes et des pages Numéros utiles et Organiser : partage du téléphone, sinon SMS, WhatsApp, e-mail ou copie du lien (`?src=partage` dans les statistiques).
- **Question du jour** sur l’accueil : une phrase vrai/faux tirée des modules, la même pour tout le monde chaque jour.
- **organiser.html** : la page à envoyer aux CCAS, mairies, résidences et associations.
- **agenda.html** : calendrier des créneaux libres des volontaires, ateliers ouverts à tous, formulaire de demande d’atelier.
- **volontaires.html** (non indexée) : espace protégé par un code commun : demandes à traiter (accepter → événement Google Agenda, invitation facultative au contact), disponibilités (créneaux « Disponible », répétables chaque semaine), ateliers prévus (annonce publique ou non, lien « Ajouter à mon agenda Google »).
- **Script `outils/agenda.gs`** : projet Apps Script **séparé** « Agenda des ateliers – Jeux de prévention » sur le compte prevuc95. Il crée l’agenda Google « Ateliers Unis-Cité Val-d’Oise » et le Google Sheet « Agenda – Demandes d’ateliers (jeux de prévention) ». Mise en service : exécuter `installer` (autorisations à accepter par le titulaire du compte), déployer en application Web (« moi », « tout le monde »), puis mettre l’URL dans `AGENDA_URL` de `outils/contenu.py` et reconstruire. Nouveau code volontaires : exécuter `changerCodeVolontaires` (le code arrive par e-mail sur prevuc95). Les demandes sont effacées 3 ans après (déclencheur mensuel `purgerAnciennesDemandes`).
- Les volontaires peuvent aussi créer directement dans Google Agenda un événement dont le titre commence par « Disponible » (créneau libre) ou « Atelier » (atelier ; ajouter `#public` dans la description pour l’annoncer).
- Pour voir l’agenda avec son propre compte Google : sur prevuc95, Google Agenda → Paramètres → « Ateliers Unis-Cité Val-d’Oise » → Partager avec des personnes spécifiques.
- **Pages traduites** `ar.html` (arabe), `pt.html` (portugais), `tr.html` (turc) : numéros utiles, bien appeler les secours, 6 réflexes anti-arnaques, petit jeu vrai/faux de 8 questions. Textes dans `outils/traductions.py`, **à faire relire par une personne dont c’est la langue**. Pas de voix enregistrée (pas de voix Piper disponible ici) : le bouton « Écouter » utilise la voix de l’appareil quand elle existe.

## Pour les CCAS et partenaires (décembre 2026, suite)

- **organiser.html** : zone d’intervention (tout le Val-d’Oise), cycle de 3 ateliers, FAQ, lien vers la **brochure de l’équipe** `diplomes/Brochure-ateliers-Unis-Cite-95.pdf` (aussi dans le mail de prospection). L’ancienne fiche d’une page (`outils/fiche_offre.py`) n’est plus liée.
- **Formulaire de demande** (agenda.html) : la commune doit être dans le Val-d’Oise (`outils/communes-95.json`, 183 communes, liste de l’INSEE via @etalab/decoupage-administratif) ; on peut choisir jusqu’à 6 créneaux, ou cocher « cycle de 3 ateliers ».
- **E-mails automatiques depuis prevuc95** (script `outils/agenda.gs`) :
  - accusé de réception au demandeur, et alerte à l’équipe ;
  - à l’acceptation (case « Envoyer la confirmation ») : confirmation, affiche PDF personnalisée (une page par séance), texte d’invitation, matériel ;
  - rappel au partenaire et à l’équipe 2 jours avant (déclencheur quotidien `envoyerRappels`, 8 h) ;
  - bilan PDF après l’atelier, depuis l’onglet « Ateliers » de l’espace volontaires : participants, bonnes réponses aux questions de départ et d’arrivée (lues dans le fichier des statistiques, pendant l’atelier), mot des volontaires.
  - Le convertisseur PDF de Google ignore les fonds de couleur : les PDF utilisent des cadres.
- **Prospection** : onglet « Prospection » du fichier des demandes et de l’espace volontaires : 303 CCAS et mairies du Val-d’Oise (coordonnées publiques de l’annuaire Service-public, importées le 11/12/2026). « Écrire » ouvre un e-mail déjà rédigé, à relire et envoyer soi-même, un par un ; le statut se met à jour dans la liste.
- L’atelier « Premiers pas sur le téléphone » n’est plus proposé.

## Garde-fous, suivi et bilan (décembre 2026, suite)

- **Garde-fous** (constantes en haut de `outils/agenda.gs`, et `DELAI_*` dans `outils/build.py` pour les textes) :
  - `DELAI_RESA_JOURS = 14` : l’agenda public ne montre que les créneaux qui commencent au moins 14 jours plus tard, et une demande ou un report ne peut pas viser un créneau plus proche (le temps d’inviter les participants). Les volontaires peuvent toujours caler une date plus proche depuis l’espace volontaires.
  - `DELAI_MODIF_JOURS = 7` : un partenaire peut reporter ou annuler en ligne jusqu’à 7 jours avant ; après, la page lui donne les numéros de l’équipe.
  - `REPORTS_MAX = 1` : un seul report en ligne par atelier.
- **gerer.html** (lien personnel dans l’accusé de réception et la confirmation) : le partenaire suit sa demande, l’annule, ou reporte / annule un atelier. Le lien contient une signature (`LIEN_SECRET` dans les propriétés du script) : impossible d’agir sur la demande d’un autre. L’équipe reçoit un e-mail à chaque changement, et l’ancien créneau redevient libre.
- **avis.html** : lien dans l’e-mail du bilan. 4 questions ; réponses dans l’onglet « Avis » du fichier des demandes, e-mail à l’équipe.
- **Chiffres en direct** sur organiser.html : ateliers animés, participants, communes, note moyenne (à partir de 3 avis), ateliers prévus, créneaux libres. Un chiffre à zéro n’est pas affiché.
- **Confirmation** : fichier `.ics` joint (ajout à Outlook, Google Agenda, téléphone).
- **Version sans écran** : `python3 outils/version_papier.py` → `papier/Atelier-sans-ecran-<atelier>.pdf` (A4 paysage : diapos, une question par page et sa réponse, feuille de comptage). Liens sur atelier.html#sans-ecran, les déroulés et l’espace volontaires. Au bilan, les pourcentages comptés à la main peuvent être saisis.
- **Déclencheur quotidien `envoyerRappels`** (8 h) : rappel J-2 aux partenaires, check-list J-1 à l’équipe (matériel, contact, liens), et le lundi un suivi : demandes sans réponse depuis 2 jours, prospects à relancer (14 jours après le premier message, une seule relance, puis « Sans réponse » après 3 semaines), ateliers sans bilan.
- **Prospection** : filtre « À relancer », modèle de relance (toujours envoyé à la main, un par un), colonne « Relancé le ».
- **Rapport d’activité** (espace volontaires, onglet Outils) : résumé à l’écran et PDF envoyé sur prevuc95 (ateliers, participants, avant / après, avis, demandes, prospection, fréquentation du site).

## Site plus léger (décembre 2026)

- On modifie toujours les fichiers d’origine (`app.js`, `agenda.js`, `volontaires.js`, `trad.js`, `style.css`) ; `outils/build.py` crée les versions allégées que chargent les pages (`*.min.js`, `style.min.css`). Il faut `pip install rjsmin rcssmin` ; sans eux, les fichiers sont recopiés tels quels.
- `textes.js` (créé par le build) : les textes communs et leurs voix, chargés une fois puis gardés en cache, au lieu d’être répétés dans chaque page.
- Les voix de chaque page sont repérées par une empreinte courte du texte (`empreinte()` dans `app.js` et `outils/build.py`, même calcul).
- `qdj.json` (question du jour) et `hors-ligne-<atelier>.json` (liste « Préparer l’atelier hors connexion ») sont chargés seulement quand on en a besoin.
- L’espace volontaires a son propre script (`volontaires.js`) : les autres pages ne le chargent plus.
- Agenda : « Ajouter à mon agenda » (Google, Outlook, fichier .ics pour Proton, Apple, Thunderbird…) sur l’agenda, la page de suivi et dans les e-mails ; lien d’abonnement pour les volontaires (onglet Outils), qui change avec le code des volontaires.

## Partenaires : redemander, présence, témoignages, nouvelles dates, prospection élargie

- **Redemander un atelier** : bouton dans l’e-mail du bilan et sur la page de suivi (`agenda.html#reprise=<référence>&k=<jeton>`) ; le formulaire se remplit avec les coordonnées de la demande précédente et propose le thème pas encore fait.
- **Feuille de présence sans nom** : `papier/Feuille-de-presence.pdf` (`python3 outils/version_papier.py presence`). Âges et femmes / hommes se saisissent dans le bilan (espace volontaires) ; ils figurent dans le bilan PDF et le rapport d’activité.
- **Témoignages** : un avis n’apparaît sur organiser.html que si le partenaire accepte d’être cité ET qu’un volontaire l’a relu et publié (onglet Outils, « Avis des partenaires » ; colonne « Publié » de l’onglet Avis).
- **Nouvelles dates** : formulaire sur agenda.html (onglet « Alertes » du fichier). Quand des créneaux sont ajoutés, chaque inscrit reçoit un seul e-mail le lendemain matin (40 par jour au plus), puis son adresse est effacée ; sinon elle est effacée au bout d’un an.
- **Prospection** : en plus des CCAS et mairies, les EHPAD et résidences autonomie **publics ou associatifs** du Val-d’Oise (annuaire national des établissements pour personnes âgées, données 2020 : coordonnées à vérifier). Les établissements privés à but lucratif sont exclus (service civique). Ajout à la main possible (centre social, club seniors…), avec confirmation que la structure est publique ou à but non lucratif.
