# Jeux de prévention

Petits jeux en ligne pour les seniors, en prolongement des ateliers de prévention des volontaires en service civique d’Unis-Cité (Val-d’Oise).

**Adresse du site :** https://uc95.github.io/jeux-prevention/

| Page | Jeu |
|---|---|
| `arnaques.html` | « Arnaque ou pas ? » : 10 messages (SMS, appels, mails, porte) |
| `chutes.html` | « Repérez les dangers » dans un salon, puis 5 questions vrai ou faux |
| `ia.html` | « L’IA : vrai ou faux ? » : 8 questions |
| `numeros.html` | Numéros utiles (17, 15, 112, 114, 33700, 17Cyber) |

Le QR code qui mène au site est dans `img/qr-site.png`.

## Principes

- Gros caractères, fort contraste, gros boutons, aucun chrono.
- Bouton **A+** pour agrandir le texte, bouton **🔊 Écouter** pour la lecture à voix haute.
- Pas d’inscription, pas de cookies, aucune donnée collectée, aucun service extérieur.

## Modifier le site

Tout est en HTML, CSS et JavaScript simples, sans outil à installer :

- `style.css` : couleurs et mise en page ;
- `app.js` : boutons A+ et Écouter, et le moteur des quiz ;
- les questions sont écrites directement dans chaque page (`questions: [...]`), avec la bonne réponse et l’explication.

Pour ajouter une question, copiez un bloc `{ ... }` existant dans la page et changez le texte. Les modifications poussées sur la branche `main` sont publiées automatiquement par GitHub Pages en une ou deux minutes.

## Publication

GitHub Pages : *Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`*.
