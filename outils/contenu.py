# -*- coding: utf-8 -*-
# © 2026 Unis-Cité Val-d’Oise. Tous droits réservés. Reproduction ou réutilisation interdite sans autorisation écrite (voir LICENSE).
"""Contenu des jeux. Les indices s’écrivent [[texte affiché|titre de l’indice|explication]]."""

STATS_URL = "https://script.google.com/macros/s/AKfycbxM2wRbySovp392WQsWbw1XVbSUN-f_F96eNWDMAVYTXHd7f4Xieg6RP2pJLwb0bJOQxw/exec"  # URL de l’application Web Apps Script (outils/stats.gs) ; vide = statistiques désactivées

AGENDA_URL = "https://script.google.com/macros/s/AKfycbzKlK6bEj8mmHUmWgjPflJhUk9tdy5_0HKXYGXby6JKPYan8mR7ndnpgBJJ4DPU0ow8/exec"  # URL de l’application Web Apps Script de l’agenda (outils/agenda.gs) ; vide = agenda et formulaire pas encore ouverts

T = {
    "partageTitre": "Utile pour un proche ?",
    "partageIntro": "Envoyez cette page à un parent, un voisin ou un ami : c’est gratuit et sans inscription.",
    "partageBouton": "Envoyer à un proche",
    "partageChoisir": "Choisissez comment l’envoyer :",
    "partageSms": "Par SMS",
    "partageWhatsapp": "Par WhatsApp",
    "partageMail": "Par e-mail",
    "partageCopier": "Copier le lien",
    "partageCopie": "Lien copié ! Vous pouvez le coller dans un message.",
    "partageMessage": "Je te conseille ce site gratuit pour éviter les pièges :",
    "partageSujet": "jeux de prévention Unis-Cité",
    "continuerJeu": "Continuer :",
    "qdjTitre": "La question du jour",
    "qdjJouer": "Jouer au module",
    "qdjDemain": "Une nouvelle question vous attend demain !",
    "atelierQuestion": "Une petite question pour nous aider, c’est anonyme : avez-vous participé à un atelier Unis-Cité ?",
    "atelierOui": "Oui",
    "atelierNon": "Non",
    "atelierNsp": "Je préfère ne pas répondre",
    "atelierMerci": "Merci pour votre réponse !",
    "pasDeVoix": "La lecture à voix haute n’a pas pu démarrer sur cet appareil. Vérifiez que le son est allumé.",
    "toucherEncore": "Votre appareil a bloqué le son : appuyez encore une fois sur Écouter.",
    "question": "Question {i} sur {n}.",
    "situation": "Situation {i} sur {n}.",
    "etape": "Étape {i} sur {n}.",
    "reponseNum": "Réponse {i} :",
    "bravo": "✔ Bravo, bonne réponse !",
    "rate": "✖ Pas tout à fait…",
    "suivante": "Question suivante →",
    "resultat": "Voir mon résultat →",
    "continuer": "Continuer →",
    "termine": "Terminé !",
    "missionTitre": "🔍 Mission loupe",
    "missionConsigne": "Touchez les {n} indices suspects dans le message.",
    "missionCompteur": "Indices trouvés : {x} sur {n}.",
    "pasIndice": "Pas d’indice ici, cherchez encore !",
    "montrerIndices": "👀 Montrer les indices",
    "indicesTous": "Bravo, vous avez trouvé tous les indices !",
    "rassurant": "Pourquoi c’est rassurant :",
    "scoreTxt": "Score : {x} sur {n}.",
    "reflexesTitre": "Les bons réflexes à retenir",
    "rejouer": "↺ Rejouer",
    "accueil": "⌂ Retour à l’accueil",
    "ecrire": "Que lui écrivez-vous ?",
    "iaDit": "L’assistant répond :",
    "nonEnvoye": "⛔ Message non envoyé",
    "coachBon": "✔ Bien joué !",
    "coachStop": "⛔ Stop !",
    "coachBof": "⚠️ Peut mieux faire",
    "autreChoix": "↺ Essayer une autre réponse",
    "situationSuivante": "Situation suivante →",
    "dangersCompteur": "Dangers trouvés : {x} sur {n}.",
    "dangersTrouves": "Les dangers trouvés",
    "rienIci": "Rien de dangereux ici…",
    "rienIciAide": "Cherchez encore : regardez par terre, en hauteur et autour du fauteuil.",
    "indice": "💡 Un indice",
    "indiceMsg": "Regardez la zone entourée en pointillés.",
    "bloque": "Vous bloquez ?",
    "salonAide": "Chaque objet du salon est un bouton. Choisissez ceux qui peuvent faire tomber Madame Martin. Certains objets ne sont pas dangereux.",
    "salonFini": "Bravo, vous avez trouvé les 6 dangers !",
    "ordreQuelle": "Quelle est l’étape numéro {k} ?",
    "ordrePasEncore": "Pas encore ! Quelle étape vient avant ?",
    "ordreBravo": "Bonne étape !",
    "etapesPlacees": "Étapes déjà placées",
}

# Plages de nombres à préparer pour la lecture
PLAGES = {"question": [10, 8, 5], "situation": [6], "etape": [5], "missionConsigne": range(1, 6),
          "missionCompteur": range(1, 6), "reponseNum": 4, "dangersCompteur": [6], "ordreQuelle": 5}

CHOIX_ARNAQUE = [
    {"id": "oui", "label": "C’est une arnaque", "icone": "⚠️", "classe": "btn-arnaque"},
    {"id": "non", "label": "Pas d’arnaque", "icone": "👍", "classe": "btn-ok"},
]
CHOIX_VF = [
    {"id": "vrai", "label": "Vrai", "icone": "✔", "classe": "btn-ok"},
    {"id": "faux", "label": "Faux", "icone": "✖", "classe": "btn-arnaque"},
]

# ------------------------------------------------------------------ ARNAQUES
ARNAQUES = [
 {"support": {"type": "sms", "de": "INFO-COLIS", "initiale": "📦", "couleur": "#B45309", "sous": "Numéro masqué",
   "texte": "Votre colis est bloqué. Payez [[1,99 € de frais|La petite somme|On demande peu pour ne pas vous inquiéter : le vrai but est de récupérer votre numéro de carte bancaire.]] [[sous 24 h|L’urgence|On vous presse pour vous empêcher de réfléchir.]] ici : [[colis-suivi.info|Le lien inconnu|Ce n’est pas le site officiel du transporteur : on ne clique jamais.]]"},
  "reponse": "oui",
  "explication": "C’est une arnaque très courante. On ne clique pas : si on attend un colis, on vérifie soi-même sur le site officiel du transporteur."},
 {"support": {"type": "sms", "de": "Pharmacie du Centre", "initiale": "✚", "couleur": "#22703A", "sous": "Pharmacie",
   "texte": "Bonjour, votre commande est prête. Vous pouvez passer la chercher aux horaires d’ouverture."},
  "reponse": "non",
  "explication": "Pas d’arnaque visible. En cas de doute, on peut toujours appeler la pharmacie avec le numéro qu’on connaît.",
  "rassurant": ["Il n’y a aucun lien.", "On ne vous demande pas d’argent.", "Il n’y a pas d’urgence."]},
 {"support": {"type": "appel", "de": "[[VOTRE BANQUE|Le nom affiché|Le nom ou le numéro qui s’affiche peut être imité par les escrocs.]]", "icone": "🏦", "numero": "01 23 45 67 89",
   "texte": "« Ici le service fraude. Un paiement suspect est en cours. [[Lisez-moi le code|Le code demandé|Une banque ne demande jamais le code reçu par SMS : il sert à valider un paiement.]] que vous allez recevoir par SMS pour l’annuler, [[vite !|L’urgence|On vous presse pour que vous n’ayez pas le temps de vérifier.]] »"},
  "reponse": "oui",
  "explication": "C’est l’arnaque au faux conseiller bancaire. Le code reçu par SMS ne se donne jamais, à personne.",
  "action": {"question": "Et maintenant, que faites-vous ?", "reponse": "b",
    "choix": [{"id": "a", "label": "Je lis le code pour bloquer le paiement.", "icone": "📱"},
              {"id": "b", "label": "Je raccroche et j’appelle le numéro au dos de ma carte.", "icone": "☎️"},
              {"id": "c", "label": "Je donne mon numéro de carte pour vérifier.", "icone": "💳"}],
    "explication": "Je raccroche, puis j’appelle moi-même ma banque avec le numéro au dos de ma carte. Ma vraie banque me dira s’il y a un problème."}},
 {"support": {"type": "sms", "de": "+33 6 12 87 44 30", "initiale": "?", "sous": "Numéro inconnu",
   "texte": "[[Coucou maman|Pas de prénom|Le message ne dit pas qui écrit : il est envoyé à des milliers de personnes en même temps.]], c’est [[mon nouveau numéro|Le nouveau numéro|C’est l’excuse classique pour vous écrire depuis un numéro inconnu.]]. J’ai [[un paiement urgent|L’argent et l’urgence|On vous demande de l’argent, vite : c’est le cœur de l’arnaque.]], tu peux m’aider ?"},
  "reponse": "oui",
  "explication": "C’est l’arnaque au « faux proche ». Les escrocs envoient le même message à des milliers de parents.",
  "action": {"question": "Et maintenant, que faites-vous ?", "reponse": "b",
    "choix": [{"id": "a", "label": "Je réponds pour savoir ce qui se passe.", "icone": "💬"},
              {"id": "b", "label": "J’appelle mon enfant sur son numéro habituel.", "icone": "☎️"},
              {"id": "c", "label": "J’envoie l’argent, c’est mon enfant.", "icone": "💶"}],
    "explication": "J’appelle mon enfant sur le numéro que je connais. Si c’est vraiment lui, il me le dira de vive voix."}},
 {"support": {"type": "mail", "de": "Assurance Maladie", "adresse": "[[contact@ameli-renouv.com|L’adresse bizarre|Ce n’est pas l’adresse officielle d’ameli : regardez toujours ce qui est écrit après le @.]]", "logo": "ameli",
   "objet": "[[Votre carte Vitale expire|La fausse information|La carte Vitale n’expire pas : cette alerte est inventée.]]",
   "texte": "Renouvelez-la [[avant demain|L’urgence|Encore une fois, on vous presse.]] pour éviter la suspension de vos remboursements.",
   "bouton": "[[Renouveler ma carte|Le bouton|Il mène vers un faux site qui copie ameli et demande vos informations bancaires.]]"},
  "reponse": "oui",
  "explication": "C’est de l’hameçonnage. On ne clique pas : on va soi-même sur son compte ameli, ou on appelle le 36 46."},
 {"support": {"type": "sms", "de": "Dr Martin", "initiale": "🩺", "couleur": "#2457A6", "sous": "Cabinet médical",
   "texte": "Rappel : rendez-vous demain à 10 h au cabinet. En cas d’empêchement, merci d’appeler le secrétariat."},
  "reponse": "non",
  "explication": "Pas d’arnaque visible. Si vous n’avez pas de rendez-vous, appelez le cabinet avec le numéro que vous connaissez.",
  "rassurant": ["C’est un simple rappel.", "Il n’y a ni lien ni argent demandé.", "On vous invite à appeler le secrétariat."]},
 {"support": {"type": "porte", "de": "Un homme en gilet jaune",
   "texte": "« Bonjour, je viens pour un [[contrôle obligatoire|Le faux prétexte officiel|Personne ne vous a prévenu de ce contrôle : sans rendez-vous, on se méfie.]] des canalisations. Je dois [[entrer tout de suite|L’urgence|On veut vous empêcher de vérifier avant d’ouvrir.]]. »"},
  "reponse": "oui",
  "explication": "Très probablement une arnaque : les vrais contrôles sont annoncés à l’avance, par courrier.",
  "action": {"question": "Et maintenant, que faites-vous ?", "reponse": "b",
    "choix": [{"id": "a", "label": "Je le fais entrer, il porte un gilet officiel.", "icone": "🚪"},
              {"id": "b", "label": "Je garde la porte fermée et j’appelle la mairie ou l’organisme.", "icone": "☎️"},
              {"id": "c", "label": "Je le laisse entrer, mais je le surveille.", "icone": "👀"}],
    "explication": "Porte fermée. Je demande sa carte professionnelle et j’appelle moi-même l’organisme ou la mairie. En cas de danger : le 17."}},
 {"support": {"type": "appel", "de": "[[POLICE|Le nom affiché|N’importe qui peut faire afficher « Police » ou un faux numéro.]]", "icone": "👮", "numero": "Numéro masqué",
   "texte": "« Votre argent est en danger. Un de nos agents va passer [[récupérer vos bijoux|La demande de bijoux|La vraie police ne vient jamais chercher vos bijoux ou votre argent.]] pour les mettre à l’abri. [[N’en parlez à personne.|Le secret|On vous isole pour que personne ne vous mette en garde.]] »"},
  "reponse": "oui",
  "explication": "C’est l’arnaque aux faux policiers. Un vrai policier ne vous demande jamais de garder le secret.",
  "action": {"question": "Et maintenant, que faites-vous ?", "reponse": "b",
    "choix": [{"id": "a", "label": "Je prépare mes bijoux pour l’agent.", "icone": "💍"},
              {"id": "b", "label": "Je raccroche et j’appelle moi-même le 17.", "icone": "☎️"},
              {"id": "c", "label": "Je rappelle le numéro qui vient de m’appeler.", "icone": "🔁"}],
    "explication": "Je raccroche et j’appelle moi-même le 17. Rappeler le numéro affiché peut retomber sur les escrocs."}},
 {"support": {"type": "video", "de": "[[un présentateur télé connu|La personnalité|Son visage et sa voix ont pu être copiés par une intelligence artificielle.]]",
   "texte": "« Grâce à cette plateforme, je gagne [[3 000 € par mois sans rien faire|L’argent facile|Personne ne gagne de l’argent sans rien faire : c’est l’appât.]] ! [[Plus que 10 places !|L’urgence|On vous presse pour vous faire payer sans réfléchir.]] »",
   "bouton": "S’inscrire ▶"},
  "reponse": "oui",
  "explication": "C’est une arnaque. Ces vidéos sont fabriquées avec l’intelligence artificielle. On ne clique pas et on signale la publicité."},
 {"support": {"type": "sms", "de": "Josette (club de belote)", "initiale": "J", "couleur": "#7C3AED", "sous": "Contact enregistré",
   "texte": "On se retrouve jeudi à 14 h comme d’habitude ? Je ramène le gâteau 🙂"},
  "reponse": "non",
  "explication": "Pas d’arnaque : tous les messages ne sont pas des pièges !",
  "rassurant": ["C’est une personne que vous connaissez.", "C’est un rendez-vous habituel.", "Il n’y a ni lien ni argent demandé."]},
]
NIVEAUX_ARNAQUES = [
 {"min": 0.85, "badge": "🛡️", "titre": "Expert anti-arnaque !", "message": "Bravo : les escrocs n’ont aucune chance avec vous."},
 {"min": 0.6, "badge": "🔍", "titre": "Fin limier !", "message": "Très bien, vous avez les bons réflexes. Relisez-les ci-dessous."},
 {"min": 0.3, "badge": "👍", "titre": "Bon début !", "message": "Pas mal ! Relisez les bons réflexes, puis rejouez."},
 {"min": 0, "badge": "🌱", "titre": "On apprend !", "message": "Ce n’est pas grave : rejouez, c’est comme ça qu’on apprend."},
]
REFLEXES_ARNAQUES = ["Au téléphone : je raccroche, je vérifie, je rappelle le numéro officiel.",
  "Je ne donne jamais un code reçu par SMS.", "Je ne clique pas sur un lien reçu par SMS ou par mail.",
  "Urgence, secret et argent : c’est une arnaque.", "Je ne fais entrer personne sans rendez-vous."]

# ------------------------------------------------------------------ IA
CHAT = [
 {"situation": "Vous avez des courgettes et vous cherchez une idée de repas.",
  "propositions": [
   {"texte": "Recette ?", "bon": "bof", "ia": "Voici une recette de gâteau au chocolat pour 8 personnes…",
    "coach": "Trop vague : l’IA a répondu au hasard. Donnez-lui des détails !"},
   {"texte": "Donne-moi une recette facile pour 2 personnes avec des courgettes, sans four.", "bon": True,
    "ia": "Avec plaisir ! Poêlée de courgettes : coupez 2 courgettes en rondelles, faites-les dorer 10 minutes à la poêle avec un filet d’huile, puis ajoutez de l’ail et du persil.",
    "coach": "Parfait : plus vous donnez de détails, meilleure est la réponse."}]},
 {"situation": "Un courrier des impôts contient un mot que vous ne comprenez pas : « dégrèvement ».",
  "propositions": [
   {"texte": "Voici mon courrier avec mon numéro fiscal et mon adresse : explique-le-moi.", "bon": False,
    "coach": "On ne donne jamais ses numéros personnels ni son adresse à une IA : ce qu’on lui écrit peut être conservé."},
   {"texte": "Que veut dire « dégrèvement » sur un courrier des impôts ? Explique simplement.", "bon": True,
    "ia": "Un dégrèvement, c’est une réduction ou une annulation d’impôt : vous payez moins, ou plus du tout. En cas de doute, appelez votre centre des impôts.",
    "coach": "Bonne question : vous avez l’explication sans rien donner de personnel."}]},
 {"situation": "Vous voulez payer un abonnement sur internet et vous hésitez.",
  "propositions": [
   {"texte": "Voici le code de ma carte bancaire : paie pour moi.", "bon": False,
    "coach": "Jamais ! Aucun code, mot de passe ou numéro de carte à une IA, ni à personne."},
   {"texte": "Comment savoir si un site de paiement est sûr ?", "bon": True,
    "ia": "Quelques repères : vous êtes allé sur le site vous-même, sans passer par un lien reçu ; un petit cadenas s’affiche près de l’adresse ; votre banque vous demande une confirmation. Dans le doute, n’achetez pas.",
    "coach": "Très bien : l’IA peut donner de bons conseils généraux."}]},
 {"situation": "Vous avez demandé à l’IA le numéro de votre caisse de retraite.",
  "iaAvant": "Bien sûr ! Appelez le 01 23 45 67 89, ils vous répondront tout de suite.",
  "question": "Que faites-vous ?",
  "propositions": [
   {"texte": "J’appelle tout de suite ce numéro.", "bon": False, "envoi": False,
    "coach": "Attention : l’IA peut inventer un numéro avec beaucoup d’assurance. Il pourrait être faux, ou mener à un escroc."},
   {"texte": "Je vérifie d’abord sur un courrier officiel ou sur le site officiel.", "bon": True, "envoi": False,
    "coach": "Exactement : l’IA peut se tromper. On vérifie toujours les numéros sur une source officielle."}]},
 {"situation": "Vous voyez votre médecin la semaine prochaine pour une douleur au genou.",
  "propositions": [
   {"texte": "J’ai mal au genou : quel médicament dois-je prendre, et combien ?", "bon": "bof",
    "ia": "Je ne peux pas remplacer un médecin. Demandez conseil à votre médecin ou à votre pharmacien.",
    "coach": "Pour les médicaments, c’est le médecin ou le pharmacien qui décide."},
   {"texte": "Aide-moi à préparer 3 questions à poser à mon médecin sur ma douleur au genou.", "bon": True,
    "ia": "Bonne idée ! Un : qu’est-ce qui peut causer cette douleur ? Deux : quels exercices puis-je faire sans risque ? Trois : faut-il un examen, comme une radio ?",
    "coach": "Très bon usage : l’IA vous aide à préparer, c’est le médecin qui soigne."}]},
 {"situation": "L’IA vous a répondu avec des mots beaucoup trop compliqués.",
  "propositions": [
   {"texte": "Tant pis, je ferme l’application.", "bon": "bof", "envoi": False,
    "coach": "Dommage ! On peut toujours lui demander de réexpliquer, autant de fois qu’on veut. Elle ne se vexe pas."},
   {"texte": "Réexplique plus simplement, avec des mots de tous les jours, s’il te plaît.", "bon": True,
    "ia": "Bien sûr ! Je reprends avec des mots simples, et vous pouvez me demander de répéter autant que vous voulez.",
    "coach": "Exactement : on peut toujours demander « plus simple », « plus court » ou « un exemple »."}]},
]
VF_IA = [
 {"carte": "🎯", "texte": "« L’intelligence artificielle a toujours raison. »", "reponse": "faux",
  "explication": "Faux. L’IA peut se tromper, ou même inventer une réponse avec beaucoup d’assurance. On vérifie toujours sur un site officiel."},
 {"carte": "📄", "texte": "« Je peux demander à l’IA de m’expliquer un courrier compliqué, en cachant d’abord mes numéros personnels. »", "reponse": "vrai",
  "explication": "Vrai. L’IA est très utile pour expliquer un texte difficile. Mais on enlève d’abord ses numéros et son nom."},
 {"carte": "🗣️", "texte": "« Une IA peut imiter la voix d’un de mes proches. »", "reponse": "vrai",
  "explication": "Vrai. Quelques secondes de voix peuvent suffire. Si un proche vous appelle en détresse, raccrochez et rappelez-le sur son numéro habituel."},
 {"carte": "💳", "texte": "« Je peux donner mon code de carte bancaire à une IA, puisque c’est un robot. »", "reponse": "faux",
  "explication": "Faux. Ce qu’on écrit à une IA peut être conservé. On ne lui donne jamais de codes, de mots de passe ni de numéros bancaires."},
 {"support": {"type": "video", "de": "un présentateur télé connu", "texte": "« Ce placement miracle m’a rendu riche ! Inscrivez-vous vite ! »", "bouton": "Je m’inscris ▶"},
  "texte": "« Cette vidéo est sûrement vraie, puisqu’on voit la personne parler. »", "reponse": "faux",
  "explication": "Faux. L’IA sait fabriquer de fausses vidéos très réalistes. Une célébrité qui vante un placement, c’est presque toujours une arnaque."},
 {"carte": "🔎", "texte": "« Pour avoir une bonne réponse, je donne des détails dans ma question. »", "reponse": "vrai",
  "explication": "Vrai. Plus la question est précise, plus la réponse est utile. Et on peut toujours demander « plus simple, s’il te plaît »."},
 {"carte": "🩺", "texte": "« L’IA peut remplacer mon médecin ou mon pharmacien. »", "reponse": "faux",
  "explication": "Faux. L’IA peut aider à comprendre un mot, mais pour la santé, l’argent ou le droit, c’est un professionnel qui décide."},
 {"carte": "📲", "texte": "« Une application d’IA qui demande un abonnement payant : je lis bien avant d’accepter. »", "reponse": "vrai",
  "explication": "Vrai. Les versions gratuites suffisent pour commencer. On installe seulement depuis le magasin officiel du téléphone."},
]
NIVEAUX_IA = [
 {"min": 0.85, "badge": "🤖", "titre": "As de l’IA !", "message": "Bravo : vous savez utiliser l’IA, sans tomber dans ses pièges."},
 {"min": 0.6, "badge": "💡", "titre": "Utilisateur averti !", "message": "Très bien ! Relisez les bons réflexes ci-dessous."},
 {"min": 0.3, "badge": "👍", "titre": "Bon début !", "message": "Pas mal ! Relisez les bons réflexes, puis rejouez."},
 {"min": 0, "badge": "🌱", "titre": "On apprend !", "message": "Ce n’est pas grave : rejouez, c’est comme ça qu’on apprend."},
]
REFLEXES_IA = ["Je donne des détails dans ma question.", "Je vérifie ce que dit l’IA sur un site officiel.",
  "Je ne lui confie jamais de codes ni de numéros personnels.", "Trop beau ou trop urgent : je me méfie, même en vidéo.",
  "Pour la santé, l’argent ou le droit : je demande à un professionnel."]

# ------------------------------------------------------------------ CHUTES
W, H = 1100, 620
ZONES = [
 # id, nom (bouton), danger, x, y, w, h, titre, texte
 ("tapis", "Le tapis", True, 440, 488, 400, 115, "Le tapis qui glisse", "Son coin est relevé : on s’y prend les pieds. Je le fixe avec un antidérapant, ou je l’enlève."),
 ("fil", "Le fil électrique", True, 935, 400, 125, 125, "Le fil électrique au sol", "Il traverse le passage. Je le range le long du mur."),
 ("carton", "Le carton", True, 640, 415, 110, 80, "Le carton qui traîne", "Les objets par terre font trébucher. Je dégage les passages."),
 ("tabouret", "Le tabouret sous l’étagère", True, 760, 55, 210, 360, "Le tabouret pour attraper en hauteur", "Monter sur un tabouret, c’est une cause fréquente de chute grave. Je range à hauteur de main, ou j’utilise un escabeau stable avec une rampe."),
 ("chat", "Le chat", True, 160, 470, 180, 125, "Le chat dans les pieds", "Il peut passer dans les jambes. Je regarde où il est avant de me déplacer."),
 ("lampe", "La lampe", True, 360, 80, 120, 385, "La lampe éteinte", "Se déplacer dans la pénombre fait rater un obstacle. J’allume avant de traverser la pièce, et je garde une veilleuse la nuit."),
 ("fenetre", "La fenêtre", False, 85, 55, 240, 190, "La fenêtre", "La lumière du jour aide à bien voir où l’on marche."),
 ("tableau", "Le tableau", False, 515, 85, 160, 110, "Le tableau", "Bien accroché au mur, il ne gêne pas le passage."),
 ("fauteuil", "Le fauteuil", False, 75, 250, 290, 215, "Le fauteuil", "Un fauteuil stable, avec des accoudoirs, aide à s’asseoir et à se relever."),
]
RELEVER = [
 {"texte": "Je reste calme, je respire et je vérifie si j’ai mal.", "icone": "😮‍💨"},
 {"texte": "Je roule doucement sur le côté.", "icone": "↪️"},
 {"texte": "Je me mets à quatre pattes.", "icone": "🐾"},
 {"texte": "Je m’approche d’un meuble stable, comme une chaise.", "icone": "🪑"},
 {"texte": "Je pose un pied à plat, puis je me relève en m’appuyant.", "icone": "🧍"},
]
RELEVER_MELANGE = [3, 0, 4, 2, 1]
VF_CHUTES = [
 {"carte": "🛏️", "texte": "« Je me lève vite du lit, pour ne pas perdre de temps. »", "reponse": "faux",
  "explication": "Faux. Se lever d’un coup peut donner un vertige. Je m’assois au bord du lit, j’attends quelques secondes, puis je me lève en prenant appui."},
 {"carte": "💊", "texte": "« Certains médicaments peuvent faire tomber. »", "reponse": "vrai",
  "explication": "Vrai. Certains médicaments endorment ou donnent des vertiges. On en parle à son médecin ou à son pharmacien, et on n’arrête jamais un traitement seul."},
 {"carte": "🚶", "texte": "« À mon âge, c’est trop tard pour faire du sport. »", "reponse": "faux",
  "explication": "Faux. Bouger renforce les muscles et l’équilibre à tout âge : marcher, jardiner, danser. Des ateliers équilibre gratuits existent près de chez vous."},
 {"carte": "📞", "texte": "« Si je tombe et que je n’arrive pas à me relever, j’attends sans rien dire pour ne déranger personne. »", "reponse": "faux",
  "explication": "Faux. On appelle tout de suite : bouton de téléassistance, ou le 15, ou le 112. Rester longtemps au sol est dangereux. En attendant, on se couvre."},
 {"carte": "👟", "texte": "« Des chaussures fermées qui tiennent bien le talon évitent des chutes. »", "reponse": "vrai",
  "explication": "Vrai. Les pantoufles ouvertes et les semelles usées font glisser. On préfère des chaussures fermées, avec une semelle antidérapante."},
]
NIVEAUX_CHUTES = [
 {"min": 0.85, "badge": "🏆", "titre": "Champion de l’équilibre !", "message": "Bravo : vous connaissez les bons gestes pour rester debout."},
 {"min": 0.6, "badge": "💪", "titre": "Bien solide !", "message": "Très bien ! Relisez les bons réflexes ci-dessous."},
 {"min": 0.3, "badge": "👍", "titre": "Bon début !", "message": "Pas mal ! Relisez les bons réflexes, puis rejouez."},
 {"min": 0, "badge": "🌱", "titre": "On apprend !", "message": "Ce n’est pas grave : rejouez, c’est comme ça qu’on apprend."},
]
REFLEXES_CHUTES = ["J’enlève ou je fixe les tapis, je range les fils et je dégage les passages.",
  "J’allume avant d’entrer dans une pièce, et je garde une veilleuse la nuit.", "Je me lève en trois temps.",
  "Je bouge un peu chaque jour.", "Si je tombe : je respire, j’appelle la téléassistance, le 15 ou le 112, et je me couvre."]

# Noms courts des questions dans les statistiques anonymes
STAT_ARNAQUES = ["SMS colis", "SMS pharmacie", "Appel faux conseiller bancaire", "SMS faux proche", "Mail carte Vitale",
  "SMS rendez-vous médecin", "Faux agent à la porte", "Appel faux policiers", "Vidéo de célébrité", "SMS club de belote"]
STAT_CHAT = ["IA : donner des détails", "IA : courrier des impôts", "IA : code de carte", "IA : numéro inventé",
  "IA : médicaments", "IA : demander plus simple"]
STAT_VF_IA = ["V/F IA : toujours raison", "V/F IA : cacher ses numéros", "V/F IA : imiter une voix", "V/F IA : code de carte",
  "V/F IA : fausse vidéo", "V/F IA : donner des détails", "V/F IA : remplacer le médecin", "V/F IA : abonnement payant"]
STAT_VF_CHUTES = ["V/F chutes : se lever vite", "V/F chutes : médicaments", "V/F chutes : trop tard pour bouger",
  "V/F chutes : attendre au sol", "V/F chutes : chaussures fermées"]
for _l, _s in ((ARNAQUES, STAT_ARNAQUES), (CHAT, STAT_CHAT), (VF_IA, STAT_VF_IA), (VF_CHUTES, STAT_VF_CHUTES)):
    for _q, _n in zip(_l, _s): _q["stat"] = _n
