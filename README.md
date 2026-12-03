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
- QR codes par atelier : `img/qr-site-atelier-arnaques.png`, `img/qr-site-atelier-chutes.png`, `img/qr-site-atelier-ia.png`.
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
