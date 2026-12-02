# Jeux de prévention

Petits jeux en ligne pour les seniors, en prolongement des ateliers de prévention des volontaires en service civique d’Unis-Cité (Val-d’Oise).

**Adresse du site :** https://uc95.github.io/jeux-prevention/

| Page | Jeu |
|---|---|
| `arnaques.html` | « Arnaque ou pas ? » : 10 messages réalistes (SMS, appels, mails, vidéo, porte), puis la « mission loupe » pour trouver les indices, et « que faites-vous ? » |
| `chutes.html` | Le salon piégé (6 dangers et 3 objets sans danger), les étapes pour se relever, puis 5 questions vrai ou faux |
| `ia.html` | Une discussion simulée avec une IA (6 situations), puis 8 questions vrai ou faux |
| `numeros.html` | Numéros utiles (17, 15, 112, 114, 33700, 17Cyber) |
| `accessibilite.html` | Comment utiliser le site avec la lecture à voix haute ou un lecteur d’écran |

QR codes : `img/qr-site.png` (le site) et `img/qr-questionnaire-ia.png` (le questionnaire de l’atelier IA).

## Accessibilité

- Gros caractères, fort contraste, gros boutons, aucun chrono, étoiles et petits sons pour encourager.
- **Écouter** lit la question, les réponses et les explications avec des fichiers audio enregistrés à l’avance (`audio/`) : ça marche sur tous les appareils, même sans voix installée. **Lecture auto** lit chaque nouvelle étape toute seule.
- Compatible lecteurs d’écran (VoiceOver, TalkBack, NVDA, Narrateur) et clavier : tout est en boutons, le focus va sur chaque explication, les dessins décoratifs sont masqués, un lien « Aller au contenu ».
- Vérifié avec axe-core (WCAG 2.1 AA) : aucune erreur.
- Pas d’inscription, pas de cookies.

## Statistiques anonymes

Le site envoie des statistiques anonymes au Google Sheet « Stats – Jeux de prévention (anonymes) » du compte Unis-Cité (prevuc95), via le script Apps Script `outils/stats.gs` (projet « Stats anonymes – Jeux de prévention »).

- Envoyé : jeu, juste/faux par question, indices trouvés, score, date du jour, provenance (`?src=atelier-…` des QR codes des diaporamas), réponse à « Avez-vous participé à un atelier ? », options d’accessibilité utilisées.
- Jamais envoyé : nom, adresse IP, identifiant, cookie, texte libre. Le script refuse toute valeur non prévue.
- Les visiteurs peuvent refuser sur la page Accessibilité ; « Ne pas me pister » est respecté.
- QR codes par atelier : `img/qr-site-atelier-arnaques.png`, `img/qr-site-atelier-chutes.png`, `img/qr-site-atelier-ia.png`.
- Pour couper les statistiques : vider `STATS_URL` dans `outils/contenu.py` et relancer `outils/build.py`.

## Modifier le contenu

Les pages HTML et les fichiers audio sont **générés** : ne les modifiez pas à la main.

1. Modifiez les textes dans `outils/contenu.py`. Les indices de la « mission loupe » s’écrivent `[[texte affiché|titre de l’indice|explication]]`.
2. Installez la synthèse vocale : `pip install piper-tts`, et placez la voix `fr_FR-siwis-medium.onnx` et `fr_FR-siwis-medium.onnx.json` dans `outils/voix/`. On les trouve dans les voix Piper (rhasspy/piper-voices).
3. Lancez `python3 outils/build.py`. Seules les phrases nouvelles ou modifiées sont enregistrées.
4. Poussez sur `main` : GitHub Pages publie en une ou deux minutes.

Les moteurs de jeu sont dans `app.js`, l’apparence dans `style.css`.

## Crédits

Voix : « Siwis », voix française libre de Piper, sous licence Creative Commons Attribution 4.0.
