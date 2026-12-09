# -*- coding: utf-8 -*-
"""Thèmes et modules courts du site.

Chaque module dure 2 à 4 minutes. Un quiz tire au hasard `tirage` questions parmi sa réserve,
pour qu'on puisse rejouer sans retomber sur les mêmes.
Chaque explication a une version « facile à lire » (clé `facile`) : phrases courtes, une idée par phrase.
Indices de la mission loupe : [[texte affiché|titre de l’indice|explication]].
"""
from contenu import *

T.update({
    "missionConsigne1": "Touchez l’indice suspect dans le message.",
    "diapoNum": "Diapo {n} sur {total}",
    "monDiplome": "Imprimer le diplôme de cet atelier",
    "quitterPleinEcran": "✕ Quitter le plein écran",
    "pleinEcran": "Plein écran",
    "inviteProjection": "Fenêtre à projeter : faites-la glisser sur l’écran du vidéoprojecteur, puis touchez le bouton. Les diapos suivent le mode présentateur.",
    "modePresentateur": "Mode présentateur",
    "quitterPresentateur": "✕ Quitter le mode présentateur",
    "rouvrirProjection": "🖥️ Rouvrir la fenêtre projetée",
    "fenetreBloquee": "Le navigateur a bloqué la fenêtre à projeter : autorisez les fenêtres pop-up pour ce site, puis touchez « Rouvrir la fenêtre projetée ».",
    "lancerExerciceProjete": "🎮 Lancer l’exercice sur l’écran projeté",
    "lancerVideoProjetee": "▶ Lancer la vidéo sur l’écran projeté",
    "aideExerciceProjete": "L’exercice se joue sur l’écran projeté : le groupe vote, puis vous touchez la réponse sur cet écran avec la souris.",
    "precedente": "Précédente",
    "suivante": "Suivante",
    "diapositive": "Diapositive {n} sur {total}",
    "allerDiapo": "Aller à la diapositive",
    "tempsEcoule": "Temps écoulé",
    "pause": "⏸ Pause",
    "reprendre": "▶ Reprendre",
    "reinitialiser": "↺ Remettre à zéro",
    "tailleNotes": "Taille des notes",
    "reduireNotes": "Réduire le texte des notes",
    "agrandirNotes": "Agrandir le texte des notes",
    "lancerVideo": "▶ Lancer la vidéo",
    "videoYoutube": "La vidéo vient de YouTube : elle ne se charge que si vous appuyez sur le bouton.",
    "commencerExercice": "🎮 Commencer l’exercice",
    "exercice": "Exercice",
    "aVousDeJouer": "À vous de jouer !",
    "texteDiapo": "Texte de la diapo",
    "notesAnimateur": "Notes de l’animateur",
    "pasDeNotes": "Pas de notes pour cette diapo.",
    "continuerDiapo": "Continuer le diaporama ▶",
    "scorePre": "Score :",
    "sur": "sur",
    "moduleValide": "✔ Module validé !",
    "moduleAretenter": "Module terminé. Il faut un peu plus de bonnes réponses pour le valider : rejouez quand vous voulez !",
    "moduleSuivant": "Module suivant →",
    "retourTheme": "← Tous les modules du thème",
    "rejouerNouveau": "↺ Rejouer avec d’autres questions",
    "projectionVote": "🙋 Votez à main levée, puis touchez la réponse choisie par le groupe.",
    "simuBravo": "✔ Bien joué !",
    "simuPasCa": "Ce n’est pas ce bouton. Indice :",
})
PLAGES.update({"question": range(1, 11), "situation": range(1, 11), "etape": range(1, 11), "reponseNum": 6})

C_PIEGE = [
    {"id": "oui", "label": "C’est un piège", "icone": "⚠️", "classe": "btn-arnaque"},
    {"id": "non", "label": "Site ou message officiel", "icone": "👍", "classe": "btn-ok"},
]

# ---------------------------------------------------------------- Versions faciles à lire (contenu existant)
FACILE = {
 # arnaques
 "C’est une arnaque très courante. On ne clique pas : si on attend un colis, on vérifie soi-même sur le site officiel du transporteur.":
   "C’est une arnaque. Je ne clique pas sur le lien. J’attends un colis ? Je vérifie moi-même sur le site du transporteur.",
 "Pas d’arnaque visible. En cas de doute, on peut toujours appeler la pharmacie avec le numéro qu’on connaît.":
   "Ce message est normal. Un doute ? J’appelle la pharmacie avec le numéro que je connais.",
 "C’est l’arnaque au faux conseiller bancaire. Le code reçu par SMS ne se donne jamais, à personne.":
   "C’est une arnaque. C’est un faux conseiller. Je ne donne jamais le code reçu par SMS.",
 "C’est l’arnaque au « faux proche ». Les escrocs envoient le même message à des milliers de parents.":
   "C’est une arnaque. Ce n’est pas mon enfant. Le même message est envoyé à beaucoup de gens.",
 "C’est de l’hameçonnage. On ne clique pas : on va soi-même sur son compte ameli, ou on appelle le 36 46.":
   "C’est une arnaque. Je ne clique pas. Je vais moi-même sur mon compte ameli. Ou j’appelle le 36 46.",
 "Pas d’arnaque visible. Si vous n’avez pas de rendez-vous, appelez le cabinet avec le numéro que vous connaissez.":
   "Ce message est normal. Je n’ai pas de rendez-vous ? J’appelle le cabinet.",
 "Très probablement une arnaque : les vrais contrôles sont annoncés à l’avance, par courrier.":
   "C’est sûrement une arnaque. Les vrais contrôles sont annoncés par courrier, avant.",
 "C’est l’arnaque aux faux policiers. Un vrai policier ne vous demande jamais de garder le secret.":
   "C’est une arnaque. Ce sont de faux policiers. La vraie police ne demande jamais de garder un secret.",
 "C’est une arnaque. Ces vidéos sont fabriquées avec l’intelligence artificielle. On ne clique pas et on signale la publicité.":
   "C’est une arnaque. La vidéo est fausse. Elle est fabriquée avec l’intelligence artificielle. Je ne clique pas.",
 "Pas d’arnaque : tous les messages ne sont pas des pièges !":
   "Ce message est normal. Tous les messages ne sont pas des pièges.",
 "Je raccroche, puis j’appelle moi-même ma banque avec le numéro au dos de ma carte. Ma vraie banque me dira s’il y a un problème.":
   "Je raccroche. J’appelle ma banque. Le numéro est au dos de ma carte.",
 "J’appelle mon enfant sur le numéro que je connais. Si c’est vraiment lui, il me le dira de vive voix.":
   "J’appelle mon enfant. J’utilise le numéro que je connais.",
 "Porte fermée. Je demande sa carte professionnelle et j’appelle moi-même l’organisme ou la mairie. En cas de danger : le 17.":
   "Je garde la porte fermée. J’appelle la mairie. En cas de danger, j’appelle le 17.",
 "Je raccroche et j’appelle moi-même le 17. Rappeler le numéro affiché peut retomber sur les escrocs.":
   "Je raccroche. J’appelle moi-même le 17.",
 # IA
 "Faux. L’IA peut se tromper, ou même inventer une réponse avec beaucoup d’assurance. On vérifie toujours sur un site officiel.":
   "Faux. L’IA peut se tromper. Je vérifie sur un site officiel.",
 "Vrai. L’IA est très utile pour expliquer un texte difficile. Mais on enlève d’abord ses numéros et son nom.":
   "Vrai. L’IA peut expliquer un courrier. J’enlève d’abord mon nom et mes numéros.",
 "Vrai. Quelques secondes de voix peuvent suffire. Si un proche vous appelle en détresse, raccrochez et rappelez-le sur son numéro habituel.":
   "Vrai. L’IA peut copier une voix. Un proche appelle à l’aide ? Je raccroche. Je le rappelle sur son numéro.",
 "Faux. Ce qu’on écrit à une IA peut être conservé. On ne lui donne jamais de codes, de mots de passe ni de numéros bancaires.":
   "Faux. Je ne donne jamais mes codes à une IA.",
 "Faux. L’IA sait fabriquer de fausses vidéos très réalistes. Une célébrité qui vante un placement, c’est presque toujours une arnaque.":
   "Faux. L’IA fabrique de fausses vidéos. Une star qui promet de l’argent : c’est une arnaque.",
 "Vrai. Plus la question est précise, plus la réponse est utile. Et on peut toujours demander « plus simple, s’il te plaît ».":
   "Vrai. Je donne des détails. La réponse est meilleure.",
 "Faux. L’IA peut aider à comprendre un mot, mais pour la santé, l’argent ou le droit, c’est un professionnel qui décide.":
   "Faux. Pour la santé, je demande à mon médecin.",
 "Vrai. Les versions gratuites suffisent pour commencer. On installe seulement depuis le magasin officiel du téléphone.":
   "Vrai. Je lis bien avant de payer. La version gratuite suffit pour commencer.",
 "Trop vague : l’IA a répondu au hasard. Donnez-lui des détails !": "Trop court. Je donne des détails.",
 "Parfait : plus vous donnez de détails, meilleure est la réponse.": "Bravo. Avec des détails, la réponse est meilleure.",
 "On ne donne jamais ses numéros personnels ni son adresse à une IA : ce qu’on lui écrit peut être conservé.": "Je ne donne pas mes numéros ni mon adresse à une IA.",
 "Bonne question : vous avez l’explication sans rien donner de personnel.": "Bravo. Je n’ai rien donné de personnel.",
 "Jamais ! Aucun code, mot de passe ou numéro de carte à une IA, ni à personne.": "Jamais. Je ne donne mon code à personne.",
 "Très bien : l’IA peut donner de bons conseils généraux.": "Bravo. L’IA donne des conseils.",
 "Attention : l’IA peut inventer un numéro avec beaucoup d’assurance. Il pourrait être faux, ou mener à un escroc.": "Attention. L’IA peut inventer un numéro.",
 "Exactement : l’IA peut se tromper. On vérifie toujours les numéros sur une source officielle.": "Bravo. Je vérifie le numéro sur un courrier officiel.",
 "Pour les médicaments, c’est le médecin ou le pharmacien qui décide.": "Pour les médicaments, je demande au médecin.",
 "Très bon usage : l’IA vous aide à préparer, c’est le médecin qui soigne.": "Bravo. L’IA m’aide à préparer. Le médecin soigne.",
 "Dommage ! On peut toujours lui demander de réexpliquer, autant de fois qu’on veut. Elle ne se vexe pas.": "Dommage. Je peux demander d’expliquer encore.",
 "Exactement : on peut toujours demander « plus simple », « plus court » ou « un exemple ».": "Bravo. Je peux demander « plus simple ».",
 # chutes
 "Faux. Se lever d’un coup peut donner un vertige. Je m’assois au bord du lit, j’attends quelques secondes, puis je me lève en prenant appui.":
   "Faux. Je m’assois au bord du lit. J’attends un peu. Je me lève doucement.",
 "Vrai. Certains médicaments endorment ou donnent des vertiges. On en parle à son médecin ou à son pharmacien, et on n’arrête jamais un traitement seul.":
   "Vrai. Certains médicaments donnent des vertiges. J’en parle à mon médecin.",
 "Faux. Bouger renforce les muscles et l’équilibre à tout âge : marcher, jardiner, danser. Des ateliers équilibre gratuits existent près de chez vous.":
   "Faux. Bouger est bon à tout âge. Je marche un peu chaque jour.",
 "Faux. On appelle tout de suite : bouton de téléassistance, ou le 15, ou le 112. Rester longtemps au sol est dangereux. En attendant, on se couvre.":
   "Faux. J’appelle tout de suite. Le 15 ou le 112. Je me couvre.",
 "Vrai. Les pantoufles ouvertes et les semelles usées font glisser. On préfère des chaussures fermées, avec une semelle antidérapante.":
   "Vrai. Je porte des chaussures fermées.",
 "Son coin est relevé : on s’y prend les pieds. Je le fixe avec un antidérapant, ou je l’enlève.": "Le tapis fait tomber. Je l’enlève ou je le fixe.",
 "Il traverse le passage. Je le range le long du mur.": "Le fil fait tomber. Je le range le long du mur.",
 "Les objets par terre font trébucher. Je dégage les passages.": "Les objets par terre font tomber. Je les range.",
 "Monter sur un tabouret, c’est une cause fréquente de chute grave. Je range à hauteur de main, ou j’utilise un escabeau stable avec une rampe.": "Je ne monte pas sur un tabouret. Je range les choses à portée de main.",
 "Il peut passer dans les jambes. Je regarde où il est avant de me déplacer.": "Le chat peut me faire tomber. Je regarde où il est.",
 "Se déplacer dans la pénombre fait rater un obstacle. J’allume avant de traverser la pièce, et je garde une veilleuse la nuit.": "J’allume la lumière avant de marcher.",
 "La lumière du jour aide à bien voir où l’on marche.": "La fenêtre donne de la lumière. C’est bien.",
 "Bien accroché au mur, il ne gêne pas le passage.": "Le tableau est au mur. Il ne gêne pas.",
 "Un fauteuil stable, avec des accoudoirs, aide à s’asseoir et à se relever.": "Le fauteuil aide à se relever. C’est bien.",
}
for _l in (ARNAQUES, VF_IA, VF_CHUTES):
    for _q in _l:
        if _q["explication"] in FACILE: _q["facile"] = FACILE[_q["explication"]]
        if "action" in _q and _q["action"]["explication"] in FACILE: _q["action"]["facile"] = FACILE[_q["action"]["explication"]]
for _t in CHAT:
    for _p in _t["propositions"]:
        if _p["coach"] in FACILE: _p["facile"] = FACILE[_p["coach"]]

# ---------------------------------------------------------------- Nouvelles questions des thèmes existants
ARNAQUES_SMS_PLUS = [
 {"stat": "SMS banque opération suspecte",
  "support": {"type": "sms", "de": "Banque-Info", "initiale": "🏦", "couleur": "#2457A6", "sous": "Numéro masqué",
   "texte": "[[Opération suspecte de 489 €|La peur|On vous fait peur pour que vous agissiez vite.]] sur votre compte. Si ce n’est pas vous, [[annulez ici|Le lien|Votre banque ne vous demande jamais de cliquer sur un lien pour annuler un paiement.]] : [[secure-banque-annulation.com|L’adresse inconnue|Ce n’est pas l’adresse de votre banque.]]"},
  "reponse": "oui",
  "explication": "C’est une arnaque. Un doute sur un paiement ? On ouvre soi-même l’application de sa banque, ou on appelle le numéro au dos de sa carte.",
  "facile": "C’est une arnaque. Je ne clique pas. J’ouvre moi-même l’application de ma banque."},
 {"stat": "Mail abonnement TV suspendu",
  "support": {"type": "mail", "de": "Service Abonnés", "adresse": "[[support@tv-abonne-paiement.net|L’adresse bizarre|Ce n’est pas l’adresse de votre fournisseur.]]", "logo": "TV+",
   "objet": "[[Votre abonnement va être suspendu|La menace|On vous menace pour vous faire peur.]]",
   "texte": "Votre dernier paiement a échoué. Mettez à jour votre carte bancaire [[sous 48 heures|L’urgence|On vous presse.]].",
   "bouton": "[[Mettre à jour ma carte|Le bouton|Il mène vers un faux site qui vole les numéros de carte.]]"},
  "reponse": "oui",
  "explication": "C’est de l’hameçonnage. Pour vérifier, on va soi-même sur le site ou l’application de son abonnement, jamais par le lien du mail.",
  "facile": "C’est une arnaque. Je ne clique pas. Je vérifie moi-même sur le site de mon abonnement."},
]
ARNAQUES_TEL_PLUS = [
 {"stat": "Faux support technique",
  "support": {"type": "site", "adresse": "[[alerte-securite-pc.com|L’adresse inconnue|Ce n’est pas un site de Microsoft ni d’un vrai service.]]", "titre": "⚠️ [[VOTRE ORDINATEUR EST INFECTÉ|La peur|Un vrai antivirus ne s’affiche pas comme ça.]]",
   "texte": "Ne fermez pas cette page. [[Appelez immédiatement le support : 01 86 76 54 32|Le numéro à appeler|Au bout du fil, de faux techniciens vous demanderont de payer ou de prendre le contrôle de votre ordinateur.]]", "bouton": "Appeler le support"},
  "reponse": "oui",
  "explication": "C’est l’arnaque au faux support technique. On n’appelle pas : on ferme la page, et si elle bloque, on redémarre l’ordinateur.",
  "facile": "C’est une arnaque. Je n’appelle pas. Je ferme la page. Ou j’éteins l’ordinateur.",
  "action": {"question": "Et maintenant, que faites-vous ?", "reponse": "b",
   "choix": [{"id": "a", "label": "J’appelle le numéro pour faire réparer.", "icone": "☎️"},
             {"id": "b", "label": "Je ferme la page, ou je redémarre l’ordinateur.", "icone": "🔁"},
             {"id": "c", "label": "Je paie l’antivirus proposé.", "icone": "💳"}],
   "explication": "Je ferme la page. Si elle ne se ferme pas, je redémarre l’ordinateur. Si j’ai déjà appelé ou payé : je préviens ma banque et je vais sur 17cyber.gouv.fr.",
   "facile": "Je ferme la page. Ou j’éteins l’ordinateur."}},
 {"stat": "Appel du fils numéro habituel",
  "support": {"type": "appel", "de": "Mon fils Pierre", "icone": "👨", "numero": "06 22 41 88 10 (numéro enregistré)",
   "texte": "« Coucou maman, je passe dimanche avec les enfants, je ramène le dessert ! »"},
  "reponse": "non",
  "explication": "Pas d’arnaque : c’est votre fils, depuis son numéro habituel, et il ne demande rien.",
  "facile": "Ce n’est pas une arnaque. C’est mon fils. Il ne demande pas d’argent.",
  "rassurant": ["C’est le numéro habituel, enregistré.", "Il ne demande pas d’argent.", "Pas d’urgence, pas de secret."]},
]
VF_CHUTES_PLUS = [
 {"carte": "🌙", "stat": "V/F chutes : veilleuse la nuit", "texte": "« Une veilleuse entre la chambre et les toilettes évite des chutes la nuit. »", "reponse": "vrai",
  "explication": "Vrai. La nuit, la plupart des chutes ont lieu sur le chemin des toilettes. Une petite lumière suffit.",
  "facile": "Vrai. Une petite lumière la nuit évite de tomber."},
 {"carte": "🛁", "stat": "V/F chutes : tapis antidérapant", "texte": "« Un tapis antidérapant dans la douche ou la baignoire évite de glisser. »", "reponse": "vrai",
  "explication": "Vrai. La salle de bain est une pièce à risque. Un tapis antidérapant et une barre d’appui aident beaucoup.",
  "facile": "Vrai. Dans la douche, je mets un tapis qui ne glisse pas."},
 {"carte": "👓", "stat": "V/F chutes : lunettes", "texte": "« Ma vue n’a rien à voir avec les chutes. »", "reponse": "faux",
  "explication": "Faux. Bien voir évite de rater une marche ou un obstacle. On fait contrôler sa vue régulièrement et on porte ses lunettes pour marcher.",
  "facile": "Faux. Bien voir évite de tomber. Je porte mes lunettes."},
]

# ---------------------------------------------------------------- DÉMARCHES EN LIGNE
DEMARCHES = [
 {"stat": "Site payant carte grise",
  "support": {"type": "site", "adresse": "[[carte-grise-express.fr|L’adresse|Elle ne finit pas par .gouv.fr : ce n’est pas un site de l’État.]]", "drapeau": True,
   "titre": "Changement d’adresse sur la carte grise", "texte": "Démarche rapide en 2 minutes. [[Frais de service : 49,90 €|Le prix|Sur le site officiel, ce changement est gratuit.]]",
   "bouton": "Commencer ma démarche"},
  "reponse": "oui",
  "explication": "C’est un piège : un site privé fait payer une démarche gratuite. Le bleu-blanc-rouge ne prouve rien. Le site officiel finit par .gouv.fr.",
  "facile": "C’est un piège. Ce site fait payer. Sur le site de l’État, c’est gratuit. Le vrai site finit par .gouv.fr."},
 {"stat": "Vrai site impots.gouv.fr",
  "support": {"type": "site", "adresse": "impots.gouv.fr", "drapeau": True, "titre": "Déclarer mes revenus",
   "texte": "Connectez-vous à votre espace particulier avec votre numéro fiscal ou FranceConnect.", "bouton": "Votre espace particulier"},
  "reponse": "non",
  "explication": "C’est le site officiel des impôts : l’adresse finit par .gouv.fr et on y est allé soi-même.",
  "facile": "C’est le vrai site. L’adresse finit par .gouv.fr.",
  "rassurant": ["L’adresse finit par .gouv.fr.", "On ne vous demande pas de payer pour déclarer.", "Vous êtes venu sur le site vous-même."]},
 {"stat": "Faux remboursement impôts",
  "support": {"type": "mail", "de": "Direction des Impôts", "adresse": "[[remboursement@impots-service-info.com|L’adresse|Les impôts écrivent depuis une adresse en .gouv.fr.]]", "logo": "Impôts",
   "objet": "[[Remboursement de 247,83 € en attente|L’argent promis|On vous promet de l’argent pour vous faire cliquer.]]",
   "texte": "Pour recevoir votre remboursement, confirmez vos coordonnées bancaires [[avant ce soir|L’urgence|On vous presse.]].",
   "bouton": "[[Recevoir mon remboursement|Le bouton|Il mène vers un faux site qui vole vos informations bancaires.]]"},
  "reponse": "oui",
  "explication": "C’est un piège : les impôts ne demandent jamais vos coordonnées bancaires par mail. Un remboursement arrive tout seul sur votre compte.",
  "facile": "C’est un piège. Les impôts ne demandent jamais ma carte bancaire par mail."},
 {"stat": "SMS amende impayée",
  "support": {"type": "sms", "de": "ANTAI-INFO", "initiale": "🚗", "couleur": "#4A5568", "sous": "Numéro masqué",
   "texte": "Vous avez une [[amende impayée de 35 €|La petite somme|Le but est de récupérer votre numéro de carte bancaire.]]. Réglez [[avant majoration|La menace|On vous fait peur pour que vous payiez vite.]] : [[antai-paiement-amende.com|Le lien|Ce n’est pas le site officiel des amendes.]]"},
  "reponse": "oui",
  "explication": "C’est un piège. Une vraie amende arrive par courrier, et se paie sur le site officiel antai.gouv.fr, jamais par un lien reçu par SMS.",
  "facile": "C’est un piège. Une vraie amende arrive par courrier. Je ne clique pas."},
 {"stat": "Vrai site service-public",
  "support": {"type": "site", "adresse": "service-public.gouv.fr", "drapeau": True, "titre": "Carte d’identité : faire une demande",
   "texte": "Faites une pré-demande en ligne, puis prenez rendez-vous en mairie. La démarche est gratuite, sauf en cas de perte ou de vol.", "bouton": "Voir la démarche"},
  "reponse": "non",
  "explication": "C’est le site officiel de l’administration. Il vous envoie vers le bon service pour chaque démarche.",
  "facile": "C’est le vrai site de l’État. Il m’aide pour mes démarches.",
  "rassurant": ["L’adresse finit par .gouv.fr.", "Il explique la démarche sans faire payer de frais de service.", "Il renvoie vers la mairie."]},
 {"stat": "Faux site agréé",
  "support": {"type": "site", "adresse": "[[ants-demarches-auto.com|L’adresse|Elle reprend le nom « ANTS » mais finit par .com : ce n’est pas le site de l’État.]]", "drapeau": True,
   "titre": "[[Service agréé|Le faux label|« Agréé » ne veut pas dire officiel.]] – Permis de conduire",
   "texte": "Renouvelez votre permis en ligne. Traitement prioritaire : 39 €.", "bouton": "Payer et envoyer"},
  "reponse": "oui",
  "explication": "C’est un piège : le nom ressemble à celui de l’administration, mais l’adresse ne finit pas par .gouv.fr. Le site officiel est ants.gouv.fr.",
  "facile": "C’est un piège. Le vrai site finit par .gouv.fr."},
 {"stat": "SMS mise à jour RIB retraite",
  "support": {"type": "sms", "de": "+33 7 54 21 09 66", "initiale": "?", "sous": "Numéro inconnu",
   "texte": "Assurance retraite : [[mettez à jour votre RIB avant le 30|L’urgence|On vous presse avec une date limite.]] pour continuer à recevoir votre pension : [[retraite-info-maj.com|Le lien|Ce n’est pas le site officiel de votre caisse.]]"},
  "reponse": "oui",
  "explication": "C’est un piège. Votre caisse de retraite ne vous demande pas votre RIB par SMS. En cas de doute, on se connecte soi-même à son espace sur le site officiel.",
  "facile": "C’est un piège. Ma caisse de retraite ne demande pas mon RIB par SMS."},
]

# ---------------------------------------------------------------- ACHATS EN LIGNE
ACHATS = [
 {"stat": "Annonce paiement en coupons",
  "support": {"type": "annonce", "photo": "📱", "titre": "Téléphone neuf, sous emballage", "prix": "[[150 €|Le prix trop bas|Le même téléphone vaut plus de 800 € : c’est trop beau pour être vrai.]]", "lieu": "Lyon",
   "de": "Vendeur inscrit depuis hier", "message": "Je suis à l’étranger. [[Paiement uniquement par coupons de recharge|Le paiement bizarre|Les coupons de recharge ne laissent aucune trace : l’argent est perdu.]], je vous l’envoie après."},
  "reponse": "oui",
  "explication": "C’est une arnaque : prix trop bas, vendeur loin, paiement par coupons. On ne paie jamais par coupons de recharge un inconnu.",
  "facile": "C’est une arnaque. Le prix est trop bas. Je ne paie jamais avec des coupons."},
 {"stat": "Faux lien recevoir l’argent",
  "support": {"type": "sms", "de": "+33 6 45 18 72 03", "initiale": "?", "sous": "Acheteur de votre annonce",
   "texte": "Bonjour, [[j’ai déjà payé votre article|Le faux paiement|L’acheteur dit avoir payé, mais rien n’est arrivé.]]. [[Cliquez ici pour recevoir l’argent|Le lien|On ne « reçoit » jamais d’argent en donnant sa carte bancaire.]] : [[annonces-paiement-securise.com|L’adresse|Ce n’est pas le site d’annonces.]]"},
  "reponse": "oui",
  "explication": "C’est une arnaque visant les vendeurs : le lien mène vers un faux site qui vole votre carte bancaire. On reste toujours dans la messagerie du site d’annonces.",
  "facile": "C’est une arnaque. Je ne clique pas. Je reste sur le site d’annonces."},
 {"stat": "Paiement sécurisé dans l’appli",
  "support": {"type": "annonce", "photo": "🪑", "titre": "Fauteuil en bois, bon état", "prix": "60 €", "lieu": "Argenteuil",
   "de": "Vendeuse inscrite depuis 2019, 48 avis", "message": "Bonjour, je vous propose le paiement sécurisé de l’application, ou de venir le voir chez moi avant de payer."},
  "reponse": "non",
  "explication": "Pas d’arnaque visible : prix normal, vendeuse connue, et paiement dans l’application ou après avoir vu l’objet.",
  "facile": "Ce n’est pas une arnaque. Le prix est normal. Je paie dans l’application.",
  "rassurant": ["Le prix est normal.", "La vendeuse a des avis.", "Le paiement reste dans l’application, ou après avoir vu l’objet."]},
 {"stat": "Chèque trop-perçu",
  "support": {"type": "sms", "de": "+44 7700 900 123", "initiale": "?", "sous": "Numéro étranger",
   "texte": "Je vous envoie [[un chèque de 900 € au lieu de 600 €|Le trop-perçu|Le chèque sera refusé plus tard : c’est vous qui aurez perdu l’argent remboursé.]]. [[Vous me rembourserez la différence par virement|La demande d’argent|Vous ne devez rien rembourser à un inconnu.]]. Mon transporteur passera chercher l’objet."},
  "reponse": "oui",
  "explication": "C’est une arnaque au trop-perçu : le chèque est faux et sera rejeté, mais vous aurez déjà renvoyé de l’argent.",
  "facile": "C’est une arnaque. Le chèque est faux. Je ne rembourse rien."},
 {"stat": "Site soldes moins 90 pour cent",
  "support": {"type": "site", "adresse": "[[montres-luxe-destockage.shop|L’adresse inconnue|Un site créé il y a quelques jours, sans avis fiables.]]", "titre": "[[SOLDES -90 % : montres de luxe à 19 €|Le prix trop bas|Trop beau pour être vrai.]]",
   "texte": "[[Plus que 2 heures !|L’urgence|On vous presse.]] [[Paiement par virement uniquement.|Le virement|Un virement à un inconnu ne se récupère pas.]]", "bouton": "J’en profite"},
  "reponse": "oui",
  "explication": "C’est un faux site marchand : prix incroyables, urgence, et paiement par virement. On achète sur des sites connus, et de préférence par carte bancaire.",
  "facile": "C’est un faux site. Le prix est trop bas. Je ne paie pas par virement."},
 {"stat": "Rendez-vous lieu public",
  "support": {"type": "sms", "de": "Vendeur du vélo", "initiale": "🚲", "couleur": "#22703A", "sous": "Conversation de l’annonce",
   "texte": "Bonjour ! On peut se retrouver samedi devant la mairie, vous essayez le vélo et vous payez sur place si ça vous plaît."},
  "reponse": "non",
  "explication": "Pas d’arnaque visible : on voit l’objet avant de payer, dans un lieu public. C’est la bonne façon d’acheter entre particuliers.",
  "facile": "Ce n’est pas une arnaque. Je vois le vélo avant de payer.",
  "rassurant": ["On voit l’objet avant de payer.", "Le rendez-vous est dans un lieu public.", "Pas d’argent demandé à l’avance."]},
 {"stat": "Faux cadeau frais de port",
  "support": {"type": "mail", "de": "Service Clients", "adresse": "[[cadeau@grand-jeu-gagnant.info|L’adresse|Une adresse inconnue.]]", "logo": "🎁",
   "objet": "[[Félicitations, vous avez gagné un téléphone !|Le cadeau|Vous n’avez joué à aucun jeu.]]",
   "texte": "Payez seulement [[1 € de frais de port|La petite somme|Le but est votre numéro de carte, souvent pour un abonnement caché.]] pour le recevoir.", "bouton": "Recevoir mon cadeau"},
  "reponse": "oui",
  "explication": "C’est une arnaque : on ne gagne pas un concours auquel on n’a pas joué. Le « 1 € » sert à voler votre carte ou à cacher un abonnement payant.",
  "facile": "C’est une arnaque. Je n’ai pas joué. Je ne donne pas ma carte."},
]

# ---------------------------------------------------------------- WHATSAPP ET MESSAGERIES
MESSAGERIES = [
 {"stat": "WhatsApp code à 6 chiffres",
  "support": {"type": "whatsapp", "de": "Martine (amie)", "initiale": "M", "couleur": "#7C3AED", "sous": "Contact enregistré",
   "texte": "Coucou ! [[Je t’ai envoyé un code à 6 chiffres par erreur|Le code|Ce code sert à installer VOTRE compte WhatsApp sur un autre téléphone.]], [[tu peux me le renvoyer ?|La demande|Le compte de Martine a sans doute été piraté : ce n’est pas elle qui écrit.]] [[C’est urgent !|L’urgence|On vous presse.]]"},
  "reponse": "oui",
  "explication": "C’est une arnaque : le code est celui de votre propre compte. En le donnant, vous perdez votre WhatsApp, puis l’escroc écrit à vos contacts.",
  "facile": "C’est une arnaque. Le code est à moi. Je ne le donne à personne.",
  "action": {"question": "Et maintenant, que faites-vous ?", "reponse": "b",
   "choix": [{"id": "a", "label": "J’envoie le code, c’est mon amie.", "icone": "🔢"},
             {"id": "b", "label": "Je ne l’envoie pas, et j’appelle Martine pour la prévenir.", "icone": "☎️"},
             {"id": "c", "label": "Je lui demande pourquoi par message.", "icone": "💬"}],
   "explication": "Je ne donne jamais le code. J’appelle Martine pour la prévenir que son compte est piraté. Bon réflexe : activer la vérification en deux étapes dans les réglages de WhatsApp.",
   "facile": "Je ne donne pas le code. J’appelle Martine."}},
 {"stat": "WhatsApp nouveau numéro mamie",
  "support": {"type": "whatsapp", "de": "+33 7 61 28 44 90", "initiale": "?", "sous": "Numéro inconnu",
   "texte": "[[Coucou mamie|Pas de prénom|Le message ne dit pas qui écrit.]], j’ai cassé mon téléphone, [[c’est mon nouveau numéro|Le nouveau numéro|L’excuse classique.]]. Tu peux m’envoyer [[450 € pour une facture urgente|L’argent et l’urgence|Le cœur de l’arnaque.]] ?"},
  "reponse": "oui",
  "explication": "C’est l’arnaque au faux proche. On appelle son petit-enfant sur son ancien numéro, ou ses parents, avant de faire quoi que ce soit.",
  "facile": "C’est une arnaque. J’appelle mon petit-enfant sur son ancien numéro."},
 {"stat": "Groupe placement crypto",
  "support": {"type": "whatsapp", "de": "Club Investissement Pro", "initiale": "📈", "couleur": "#B45309", "sous": "Groupe · 245 membres",
   "texte": "Bienvenue ! [[Gagnez 30 % par semaine|Le gain impossible|Aucun placement honnête ne rapporte autant.]] avec notre coach. [[Les places sont limitées|L’urgence|On vous presse.]], versez votre premier dépôt aujourd’hui."},
  "reponse": "oui",
  "explication": "C’est une arnaque au faux placement. Personne ne gagne 30 % par semaine. On quitte le groupe et on le signale.",
  "facile": "C’est une arnaque. Personne ne gagne autant. Je quitte le groupe."},
 {"stat": "Faux vote concours",
  "support": {"type": "whatsapp", "de": "Josiane (club de belote)", "initiale": "J", "couleur": "#22703A", "sous": "Contact enregistré",
   "texte": "Tu peux [[voter pour la fille de mon amie|Le faux vote|Le compte de Josiane a sans doute été piraté.]] au concours de danse ? [[Clique ici et entre ton numéro, puis le code reçu|Le code|On vous fait taper le code de votre propre compte.]] 🙏"},
  "reponse": "oui",
  "explication": "C’est l’arnaque au faux vote : le site demande votre numéro puis le code reçu par SMS, et votre compte est volé. On prévient Josiane par téléphone.",
  "facile": "C’est une arnaque. Je ne tape pas mon numéro. Je ne donne pas de code."},
 {"stat": "Photo du chiot de la fille",
  "support": {"type": "whatsapp", "de": "Ma fille Claire", "initiale": "C", "couleur": "#2457A6", "sous": "Contact enregistré",
   "texte": "Regarde le chiot de Lucas 🐶 Il s’appelle Biscuit ! On passe te le montrer dimanche ?"},
  "reponse": "non",
  "explication": "Pas d’arnaque : un contact que vous connaissez, un message habituel, sans lien ni demande d’argent.",
  "facile": "Ce n’est pas une arnaque. C’est ma fille. Elle ne demande rien.",
  "rassurant": ["C’est un contact enregistré.", "Pas de lien, pas d’argent, pas de code.", "Un message habituel."]},
 {"stat": "Message vocal accident",
  "support": {"type": "whatsapp", "de": "+33 6 98 03 17 25", "initiale": "?", "sous": "Numéro inconnu · message vocal 🎤",
   "texte": "🎤 « [[Maman c’est moi|La voix copiée|Une intelligence artificielle peut imiter une voix avec quelques secondes d’enregistrement.]], j’ai eu un accident, [[envoie vite de l’argent|L’argent et l’urgence|Le cœur de l’arnaque.]], [[ne dis rien à papa|Le secret|On vous isole pour que personne ne vous mette en garde.]]. »"},
  "reponse": "oui",
  "explication": "C’est une arnaque, peut-être avec une voix copiée par une IA. On raccroche et on rappelle son enfant sur son numéro habituel. Un mot de passe familial aide à reconnaître un vrai appel.",
  "facile": "C’est une arnaque. La voix peut être fausse. Je rappelle mon enfant sur son numéro."},
 {"stat": "Mauvais numéro",
  "support": {"type": "whatsapp", "de": "+1 415 555 0142", "initiale": "?", "sous": "Numéro étranger",
   "texte": "[[Bonjour Thomas, c’est bien toi ?|Le faux mauvais numéro|L’escroc fait semblant de s’être trompé pour engager la conversation.]] On se voit toujours demain pour le dîner ?"},
  "reponse": "oui",
  "explication": "C’est souvent le début d’une arnaque : si vous répondez, même poliment, la conversation glisse vers un faux placement ou une fausse romance. On ne répond pas, on bloque et on signale.",
  "facile": "C’est un piège. Je ne réponds pas. Je bloque le numéro."},
]

# ---------------------------------------------------------------- MOTS DE PASSE
MOTS_DE_PASSE = [
 {"carte": "🔑", "stat": "V/F même mot de passe partout", "texte": "« J’utilise le même mot de passe partout, c’est plus simple. »", "reponse": "faux",
  "explication": "Faux. Si un site se fait voler ses mots de passe, les escrocs essaient le même partout : messagerie, banque, impôts. Un mot de passe différent par site.",
  "facile": "Faux. Un mot de passe différent pour chaque site."},
 {"carte": "📝", "stat": "V/F phrase de passe longue", "texte": "« Un bon mot de passe est long : par exemple une petite phrase de plusieurs mots, avec un chiffre. »", "reponse": "vrai",
  "explication": "Vrai. Une phrase facile à retenir pour vous, mais impossible à deviner, est plus solide qu’un mot court et compliqué.",
  "facile": "Vrai. Un long mot de passe est plus solide."},
 {"carte": "🎂", "stat": "V/F date de naissance code", "texte": "« Ma date de naissance fait un bon code. »", "reponse": "faux",
  "explication": "Faux. C’est la première chose qu’un escroc essaie : on la trouve souvent sur internet ou dans un portefeuille volé.",
  "facile": "Faux. Ma date de naissance est trop facile à deviner."},
 {"carte": "📲", "stat": "V/F double authentification", "texte": "« La double authentification ajoute un code envoyé sur mon téléphone : c’est plus sûr. »", "reponse": "vrai",
  "explication": "Vrai. Même si quelqu’un trouve votre mot de passe, il lui manque le code reçu sur votre téléphone. On l’active pour sa messagerie et ses comptes importants.",
  "facile": "Vrai. Le code sur mon téléphone protège mon compte."},
 {"carte": "🏦", "stat": "V/F conseiller demande mot de passe", "texte": "« Mon conseiller bancaire peut me demander mon mot de passe par téléphone. »", "reponse": "faux",
  "explication": "Faux. Aucun vrai conseiller ne demande votre mot de passe ni vos codes. Celui qui le demande est un escroc.",
  "facile": "Faux. Ma banque ne demande jamais mon mot de passe."},
 {"carte": "📒", "stat": "V/F carnet à la maison", "texte": "« Je peux noter mes mots de passe dans un carnet rangé chez moi, loin de mes cartes. »", "reponse": "vrai",
  "explication": "Vrai. C’est mieux que le même mot de passe partout. Le carnet reste à la maison, jamais dans le portefeuille ni avec la carte bancaire. Un gestionnaire de mots de passe fait aussi très bien l’affaire.",
  "facile": "Vrai. Je garde le carnet à la maison. Jamais dans le portefeuille."},
 {"carte": "🔢", "stat": "V/F donner code de connexion", "texte": "« Je reçois un code de connexion sans l’avoir demandé : je le donne à la personne qui me le réclame. »", "reponse": "faux",
  "explication": "Faux. Un code reçu sans l’avoir demandé veut dire que quelqu’un essaie d’entrer dans votre compte. On ne le donne jamais, et on change son mot de passe.",
  "facile": "Faux. Je ne donne jamais un code reçu."},
 {"carte": "🚨", "stat": "V/F changer après fuite", "texte": "« Un site me prévient que ses données ont été volées : je change mon mot de passe. »", "reponse": "vrai",
  "explication": "Vrai. On change le mot de passe de ce site, et celui de tous les sites où l’on utilisait le même. Attention : on le fait soi-même sur le site, pas par un lien reçu.",
  "facile": "Vrai. Je change mon mot de passe sur le site."},
]

# ---------------------------------------------------------------- DÉMARCHAGE
DEMARCHAGE = [
 {"carte": "📵", "stat": "V/F démarchage téléphonique interdit", "texte": "« Depuis août 2026, une entreprise n’a pas le droit de m’appeler pour me vendre quelque chose sans mon accord. »", "reponse": "vrai",
  "explication": "Vrai. Depuis le 11 août 2026, le démarchage téléphonique est interdit sans votre accord donné à l’avance. Vous pouvez retirer cet accord à tout moment, même pendant l’appel.",
  "facile": "Vrai. Une entreprise ne peut pas m’appeler pour vendre sans mon accord."},
 {"carte": "↩️", "stat": "V/F 14 jours rétractation domicile", "texte": "« Après un achat chez moi auprès d’un vendeur à domicile, j’ai 14 jours pour changer d’avis. »", "reponse": "vrai",
  "explication": "Vrai. On a 14 jours pour se rétracter, sans se justifier, en renvoyant le formulaire de rétractation par lettre recommandée.",
  "facile": "Vrai. J’ai 14 jours pour changer d’avis."},
 {"carte": "💶", "stat": "V/F paiement immédiat démarcheur", "texte": "« Le vendeur à domicile peut encaisser mon chèque tout de suite. »", "reponse": "faux",
  "explication": "Faux. Sauf exceptions, le vendeur à domicile n’a le droit de recevoir aucun paiement pendant 7 jours après la signature. Même s’il laisse la marchandise, on ne lui donne rien.",
  "facile": "Faux. Je ne paie rien pendant 7 jours."},
 {"stat": "Faux agent détecteur de fumée",
  "support": {"type": "porte", "de": "Un homme avec un badge",
   "texte": "« Bonjour, [[je viens de la part de la mairie|Le faux mandat|La mairie n’envoie pas de vendeurs chez vous.]] pour vos détecteurs de fumée. [[Il faut en acheter un nouveau, c’est obligatoire|La fausse obligation|Le détecteur est obligatoire, mais vous pouvez l’acheter où vous voulez et l’installer vous-même.]] : [[89 €, à payer maintenant|Le paiement immédiat|Un vendeur à domicile ne peut pas encaisser tout de suite.]]. »"},
  "reponse": "oui",
  "explication": "C’est une arnaque : la mairie n’envoie personne vendre des détecteurs. On garde la porte fermée et on appelle la mairie pour vérifier.",
  "facile": "C’est une arnaque. La mairie n’envoie pas de vendeur. Je garde la porte fermée."},
 {"stat": "Appel isolation à 1 euro",
  "support": {"type": "appel", "de": "Économies Énergie", "icone": "🏠", "numero": "09 70 12 34 56",
   "texte": "« [[Grâce à une aide de l’État, isolez vos combles pour 1 €|L’offre trop belle|Le démarchage par téléphone pour la rénovation énergétique est totalement interdit.]] ! [[Un technicien passe demain|L’urgence|On vous presse.]], il faut juste [[votre numéro fiscal|Les informations personnelles|Elles servent à demander des aides à votre place.]]. »"},
  "reponse": "oui",
  "explication": "C’est une arnaque : le démarchage téléphonique pour la rénovation énergétique est totalement interdit. On raccroche. Pour une vraie aide : France Rénov’, sur le site officiel france-renov.gouv.fr.",
  "facile": "C’est une arnaque. Je raccroche. Je ne donne pas mon numéro fiscal."},
 {"carte": "⏱️", "stat": "V/F signer tout de suite", "texte": "« Je dois signer tout de suite, sinon l’offre disparaît. »", "reponse": "faux",
  "explication": "Faux. Une offre honnête vous laisse le temps de réfléchir et d’en parler à un proche. La pression est un signe d’arnaque.",
  "facile": "Faux. Je prends le temps. J’en parle à un proche."},
 {"carte": "🚪", "stat": "V/F refuser d’ouvrir", "texte": "« J’ai le droit de refuser d’ouvrir et de demander au démarcheur de partir. »", "reponse": "vrai",
  "explication": "Vrai. Vous n’avez jamais l’obligation d’ouvrir ni d’écouter. S’il insiste ou vous inquiète, appelez le 17.",
  "facile": "Vrai. Je peux dire non. S’il insiste, j’appelle le 17."},
]

# ---------------------------------------------------------------- BONS GESTES (simulations)
SIMU_33700 = {
 "intro": "Vous recevez un SMS suspect. Signalez-le au 33700, le numéro gratuit des opérateurs.",
 "etapes": [
  {"ecran": {"app": "Messages", "type": "liste"}, "consigne": "Ouvrez la conversation avec le message suspect.",
   "options": [{"id": "suspect", "label": "06 12 34 56 78", "sous": "Votre colis est bloqué. Payez 1,99 € ici : colis-suivi…"},
               {"id": "josette", "label": "Josette", "sous": "On se retrouve jeudi ?"},
               {"id": "pharma", "label": "Pharmacie du Centre", "sous": "Votre commande est prête."}],
   "bonne": "suspect", "aide": "C’est le message du numéro inconnu, qui parle d’un colis et d’un paiement."},
  {"ecran": {"app": "06 12 34 56 78", "type": "conversation"}, "consigne": "Appuyez longuement sur le message pour ouvrir le menu.",
   "options": [{"id": "bulle", "label": "Votre colis est bloqué. Payez 1,99 € de frais ici : colis-suivi.info", "style": "bulle"},
               {"id": "appeler", "label": "📞 Appeler ce numéro", "style": "bouton"},
               {"id": "repondre", "label": "✍️ Écrire une réponse", "style": "bouton"}],
   "bonne": "bulle", "aide": "Il faut appuyer sur le message lui-même, en laissant le doigt dessus. On ne rappelle pas et on ne répond pas."},
  {"ecran": {"app": "06 12 34 56 78", "type": "menu"}, "consigne": "Dans le menu, choisissez « Transférer ».",
   "options": [{"id": "copier", "label": "Copier"}, {"id": "transferer", "label": "Transférer"}, {"id": "supprimer", "label": "Supprimer"}, {"id": "repondre", "label": "Répondre"}],
   "bonne": "transferer", "aide": "Transférer, c’est envoyer le même message à quelqu’un d’autre."},
  {"ecran": {"app": "Nouveau message", "type": "contacts", "texte": "À qui envoyer le message ?"}, "consigne": "Choisissez le bon destinataire.",
   "options": [{"id": "33700", "label": "33700", "sous": "Signalement des SMS indésirables"}, {"id": "17", "label": "17", "sous": "Police secours"},
               {"id": "expediteur", "label": "06 12 34 56 78", "sous": "L’expéditeur du message"}, {"id": "fils", "label": "Mon fils", "sous": "Contact"}],
   "bonne": "33700", "aide": "Le numéro gratuit pour signaler les SMS suspects est le 33700. Le 17 est pour les urgences."},
  {"ecran": {"app": "À : 33700", "type": "conversation", "bulles": [{"de": "moi", "texte": "Votre colis est bloqué. Payez 1,99 € de frais ici : colis-suivi.info"}]}, "consigne": "Envoyez le message.",
   "options": [{"id": "envoyer", "label": "Envoyer ➤", "style": "bouton"}, {"id": "annuler", "label": "Annuler", "style": "bouton"}],
   "bonne": "envoyer", "aide": "Il reste juste à envoyer."},
  {"ecran": {"app": "33700", "type": "conversation", "bulles": [{"de": "moi", "texte": "Votre colis est bloqué. Payez 1,99 € de frais ici : colis-suivi.info"},
              {"de": "eux", "texte": "33700 : Merci. Envoyez maintenant le numéro de l’expéditeur du message signalé."}]},
   "consigne": "Le 33700 vous répond. Que lui envoyez-vous ?",
   "options": [{"id": "numero", "label": "06 12 34 56 78", "style": "bouton", "sous": "le numéro qui m’a envoyé le SMS"},
               {"id": "stop", "label": "STOP", "style": "bouton"}, {"id": "rien", "label": "Je ne réponds pas", "style": "bouton"}],
   "bonne": "numero", "aide": "Le 33700 a besoin du numéro de l’expéditeur pour remonter jusqu’à lui."},
 ],
 "fin": {"titre": "Bravo, signalement envoyé !", "texte": "Votre signalement aide les opérateurs à bloquer ces escrocs. Le 33700 peut aussi vous demander la date et l’heure du message : elles sont écrites au-dessus du message. Ensuite, supprimez le message."},
}
SIMU_BLOQUER = {
 "intro": "Un numéro inconnu vous appelle sans arrêt. Bloquez-le.",
 "etapes": [
  {"ecran": {"app": "Téléphone · Récents", "type": "liste"}, "consigne": "Touchez le numéro qui vous appelle sans arrêt.",
   "options": [{"id": "suspect", "label": "01 89 45 67 23", "sous": "6 appels manqués · aujourd’hui"},
               {"id": "fils", "label": "Mon fils Pierre", "sous": "Appel entrant · hier"},
               {"id": "medecin", "label": "Cabinet Dr Martin", "sous": "Appel sortant · lundi"}],
   "bonne": "suspect", "aide": "C’est le numéro inconnu avec 6 appels manqués."},
  {"ecran": {"app": "01 89 45 67 23", "type": "menu", "texte": "Numéro inconnu · 6 appels manqués"}, "consigne": "Choisissez de bloquer ce numéro.",
   "options": [{"id": "appeler", "label": "📞 Appeler"}, {"id": "message", "label": "💬 Envoyer un message"}, {"id": "ajouter", "label": "➕ Ajouter aux contacts"}, {"id": "bloquer", "label": "⛔ Bloquer ce numéro"}],
   "bonne": "bloquer", "aide": "Cherchez le mot « Bloquer »."},
  {"ecran": {"app": "01 89 45 67 23", "type": "dialogue", "texte": "Bloquer ce numéro ? Vous ne recevrez plus ses appels ni ses messages."}, "consigne": "Confirmez.",
   "options": [{"id": "bloquer", "label": "Bloquer", "style": "bouton"}, {"id": "annuler", "label": "Annuler", "style": "bouton"}],
   "bonne": "bloquer", "aide": "Il faut confirmer en touchant « Bloquer »."},
 ],
 "fin": {"titre": "Numéro bloqué !", "texte": "Sur iPhone : Récents, puis le petit i à côté du numéro, puis « Bloquer ce correspondant ». Sur Android : Récents, appui long sur le numéro, puis « Bloquer ». Les menus changent un peu selon les téléphones : un volontaire peut vous montrer sur le vôtre."},
}
SIMU_SITE = {
 "intro": "Vous devez changer l’adresse sur la carte grise de votre voiture. Trouvez le vrai site officiel.",
 "etapes": [
  {"ecran": {"app": "Recherche", "type": "recherche", "requete": "changement adresse carte grise"}, "consigne": "Sur quel résultat cliquez-vous ?",
   "options": [{"id": "pub1", "label": "Changement d’adresse en 2 min – 49,90 €", "sous": "carte-grise-express.fr", "tag": "Annonce"},
               {"id": "pub2", "label": "Service officiel ? Démarche rapide et agréée", "sous": "ants-demarches-auto.com", "tag": "Annonce"},
               {"id": "ants", "label": "France Titres (ANTS) – Démarches carte grise", "sous": "immatriculation.ants.gouv.fr"},
               {"id": "guichet", "label": "Guichet des cartes grises en ligne", "sous": "guichet-cartes-grises.fr"}],
   "bonne": "ants", "aide": "Les « Annonces » sont des publicités payées. Cherchez une adresse qui finit par .gouv.fr."},
  {"ecran": {"app": "immatriculation.ants.gouv.fr", "type": "question", "texte": "France Titres – Agence nationale des titres sécurisés"},
   "consigne": "Quel détail prouve que c’est bien le site de l’État ?",
   "options": [{"id": "drapeau", "label": "Le drapeau bleu-blanc-rouge sur la page", "style": "bouton"},
               {"id": "gouv", "label": "L’adresse se termine par .gouv.fr", "style": "bouton"},
               {"id": "premier", "label": "Il était en premier dans la recherche", "style": "bouton"}],
   "bonne": "gouv", "aide": "Les faux sites copient le drapeau et paient pour être en premier. Seule l’adresse ne trompe pas."},
  {"ecran": {"app": "immatriculation.ants.gouv.fr", "type": "question", "texte": "Changement d’adresse sur le certificat d’immatriculation"},
   "consigne": "Combien coûte le changement d’adresse sur le site officiel ?",
   "options": [{"id": "gratuit", "label": "C’est gratuit", "style": "bouton"}, {"id": "49", "label": "49,90 €", "style": "bouton"}, {"id": "29", "label": "29,90 €", "style": "bouton"}],
   "bonne": "gratuit", "aide": "Sur le site officiel, cette démarche ne coûte rien."},
 ],
 "fin": {"titre": "Bravo, vous avez trouvé le vrai site !", "texte": "Astuce : passez par service-public.gouv.fr. Il vous envoie vers le bon site officiel pour chaque démarche, sans publicité."},
}
for _s in (SIMU_33700, SIMU_BLOQUER, SIMU_SITE):
    for _i, _e in enumerate(_s["etapes"]):
        _e["stat"] = None  # rempli plus bas

from nouveaux import *

# ---------------------------------------------------------------- THÈMES ET MODULES
NIVEAUX = [
 {"min": 0.85, "badge": "🏆", "titre": "Excellent !", "message": "Module validé avec les honneurs. Bravo !"},
 {"min": 0.6, "badge": "⭐", "titre": "Module validé !", "message": "Très bien ! Relisez les bons réflexes, puis passez au module suivant."},
 {"min": 0.3, "badge": "👍", "titre": "Presque !", "message": "Il manque un peu pour valider. Rejouez : les questions changent à chaque fois."},
 {"min": 0, "badge": "🌱", "titre": "On apprend !", "message": "Ce n’est pas grave : rejouez, c’est comme ça qu’on apprend."},
]

def M(id, titre, emoji, type_, duree, intro, **k):
    d = {"id": id, "titre": titre, "emoji": emoji, "type": type_, "duree": duree, "intro": intro}
    d.update(k); return d

THEMES = [
 {"id": "arnaques", "titre": "Les arnaques", "emoji": "📞", "sous": "SMS, appels, codes, QR codes, rencontres", "modules": [
   M("arnaques-sms", "Arnaques par SMS et mail", "✉️", "quiz", "3 min",
     "Lisez chaque message et dites si c’est une arnaque. Puis jouez au détective : trouvez les indices !",
     consigne="Est-ce une arnaque ?", choix=CHOIX_ARNAQUE, tirage=5,
     questions=[ARNAQUES[i] for i in (0, 1, 3, 4, 5, 9)] + ARNAQUES_SMS_PLUS,
     reflexes=["Je ne clique pas sur un lien reçu par SMS ou par mail.", "Je ne donne jamais un code reçu par SMS.", "Urgence, peur ou argent : je me méfie."]),
   M("arnaques-tel", "Arnaques au téléphone et à la porte", "☎️", "quiz", "4 min",
     "Appels, visites, vidéos : arnaque ou pas ? Et que faire ensuite ?",
     consigne="Est-ce une arnaque ?", choix=CHOIX_ARNAQUE, tirage=4,
     questions=[ARNAQUES[i] for i in (2, 6, 7, 8)] + ARNAQUES_TEL_PLUS,
     reflexes=["Au téléphone : je raccroche et je rappelle moi-même le numéro officiel.", "Je ne fais entrer personne sans rendez-vous.", "Un secret demandé, c’est une arnaque."]),
   M("arnaques-banque", "Déjouer le faux conseiller bancaire", "🏦", "simulation", "2 min", SIMU_BANQUE["intro"], simu=SIMU_BANQUE,
     reflexes=["Le numéro affiché peut être truqué : je raccroche.", "Je rappelle le numéro au dos de ma carte.", "Je ne donne jamais un code, ni ma carte."]),
   M("arnaques-codes", "Codes reçus par SMS : je le donne ?", "🔢", "quiz", "3 min",
     "Un code arrive par SMS. Dans chaque situation : je ne le donne pas, ou je peux l’utiliser moi-même ?",
     consigne="Ce code, que faites-vous ?", choix=C_CODE, tirage=5, questions=CODES,
     reflexes=["Un code ne se dit à personne, même à un proche ou à un conseiller.", "Je le tape moi-même, seulement pour ce que j’ai commencé moi-même.", "Un code reçu sans rien demander : je change mon mot de passe."]),
   M("arnaques-qr", "QR codes piégés", "🔳", "quiz", "3 min",
     "Parcmètre, boîte aux lettres, mail, restaurant : ce QR code est-il piégé ?",
     consigne="Est-ce une arnaque ?", choix=CHOIX_ARNAQUE, tirage=5, questions=QR,
     reflexes=["Avant d’ouvrir, je lis l’adresse qui s’affiche.", "Je ne scanne pas un QR code reçu par mail ou collé par-dessus.", "Un QR code qui demande ma carte : je me méfie."]),
   M("arnaques-sentiments", "Arnaques aux sentiments", "💔", "quiz", "3 min",
     "Rencontres en ligne : sincère ou arnaque ? Lisez les messages.",
     consigne="Est-ce une arnaque ?", choix=CHOIX_ARNAQUE, tirage=5, questions=SENTIMENTS,
     reflexes=["Je n’envoie jamais d’argent à quelqu’un que je n’ai jamais vu en vrai.", "Amour très rapide et refus de vidéo : je me méfie.", "J’en parle à un proche de confiance."]),
 ]},
 {"id": "chutes", "titre": "Les chutes", "emoji": "🏠", "sous": "Le salon piégé et les bons gestes", "modules": [
   M("chutes-salon", "Le salon piégé", "🛋️", "salon", "2 min",
     "Voici le salon de Madame Martin. 6 dangers peuvent la faire tomber. Touchez-les sur le dessin !",
     reflexes=["J’enlève ou je fixe les tapis.", "Je range les fils et les objets au sol.", "J’allume avant de traverser une pièce."]),
   M("chutes-relever", "Je tombe : je me relève", "🧍", "ordre", "2 min",
     "Remettez dans l’ordre les étapes pour se relever après une chute.",
     consigne="Dans quel ordre se relever après une chute ?", aide="Touchez l’étape qui vient en premier, puis la suivante.",
     etapes=RELEVER, fin={"titre": "Bravo, vous connaissez les bons gestes !", "texte": "Si vous n’arrivez pas à vous relever : appelez la téléassistance, le 15 ou le 112, couvrez-vous et changez de position de temps en temps."},
     reflexes=["Je respire et je vérifie si j’ai mal.", "Je me tourne sur le côté, puis à quatre pattes.", "Je m’aide d’un meuble stable."]),
   M("chutes-vf", "Chutes : vrai ou faux ?", "✔", "quiz", "2 min", "5 petites phrases sur la prévention des chutes. Vrai ou faux ?",
     consigne="Vrai ou faux ?", choix=CHOIX_VF, tirage=5, questions=VF_CHUTES + VF_CHUTES_PLUS,
     reflexes=["Je me lève en trois temps.", "Je bouge un peu chaque jour.", "Si je tombe : j’appelle et je me couvre."]),
 ]},
 {"id": "ia", "titre": "L’intelligence artificielle", "emoji": "🤖", "sous": "S’en servir sans tomber dans les pièges", "modules": [
   M("ia-discussion", "Discuter avec l’IA", "💬", "chat", "3 min",
     "À chaque situation, choisissez ce que vous écririez à l’assistant IA. Attention aux pièges !", tirage=4, tours=CHAT,
     reflexes=["Je donne des détails dans ma question.", "Je ne lui confie jamais de codes ni de numéros personnels.", "Je vérifie ce qu’elle dit sur un site officiel."]),
   M("ia-vf", "L’IA : vrai ou faux ?", "✔", "quiz", "2 min", "5 petites phrases sur l’intelligence artificielle. Vrai ou faux ?",
     consigne="Vrai ou faux ?", choix=CHOIX_VF, tirage=5, questions=VF_IA, reflexes=REFLEXES_IA[:4]),
   M("ia-voix", "Voix et vidéos truquées", "🎭", "quiz", "3 min",
     "Avec l’IA, on peut copier une voix ou un visage. Vrai proche ou arnaque ?",
     consigne="Est-ce une arnaque ?", choix=CHOIX_ARNAQUE, tirage=5, questions=VOIX_IA,
     reflexes=["Même si c’est sa voix : je raccroche et je rappelle mon proche.", "On choisit un mot de passe familial.", "Une célébrité qui vend un produit miracle : c’est une fausse vidéo."]),
 ]},
 {"id": "demarches", "titre": "Démarches en ligne", "emoji": "🏛️", "sous": "Faux sites administratifs et faux messages", "modules": [
   M("demarches-sites", "Vrai ou faux site officiel ?", "🔎", "quiz", "3 min",
     "Carte grise, impôts, amende… Site officiel ou piège ? Regardez bien l’adresse !",
     consigne="Site officiel ou piège ?", choix=C_PIEGE, tirage=5, questions=DEMARCHES,
     reflexes=["Le vrai site de l’État finit par .gouv.fr.", "Le bleu-blanc-rouge ne prouve rien.", "Je passe par service-public.gouv.fr."]),
 ]},
 {"id": "achats", "titre": "Acheter et vendre en ligne", "emoji": "🛒", "sous": "Annonces, faux paiements, faux sites", "modules": [
   M("achats-annonces", "Petites annonces et faux sites", "🏷️", "quiz", "3 min",
     "Annonces entre particuliers, sites marchands, cadeaux : arnaque ou pas ?",
     consigne="Est-ce une arnaque ?", choix=CHOIX_ARNAQUE, tirage=5, questions=ACHATS,
     reflexes=["Trop beau pour être vrai : c’est une arnaque.", "Je reste dans la messagerie et le paiement du site d’annonces.", "Jamais de coupons, de virement à un inconnu ou de lien « pour recevoir l’argent »."]),
 ]},
 {"id": "messageries", "titre": "WhatsApp et messageries", "emoji": "💬", "sous": "Codes volés, faux proches, faux placements", "modules": [
   M("messageries-whatsapp", "Pièges sur WhatsApp", "🟢", "quiz", "3 min",
     "Messages de proches, de groupes, d’inconnus : arnaque ou pas ?",
     consigne="Est-ce une arnaque ?", choix=CHOIX_ARNAQUE, tirage=5, questions=MESSAGERIES,
     reflexes=["Je ne donne jamais un code reçu par SMS, même à un ami.", "Un proche demande de l’argent ? Je l’appelle sur son numéro habituel.", "J’active la vérification en deux étapes."]),
 ]},
 {"id": "motsdepasse", "titre": "Mots de passe et codes", "emoji": "🔐", "sous": "Protéger ses comptes", "modules": [
   M("motsdepasse-vf", "Mots de passe : vrai ou faux ?", "🔑", "quiz", "2 min", "5 petites phrases sur les mots de passe et les codes. Vrai ou faux ?",
     consigne="Vrai ou faux ?", choix=CHOIX_VF, tirage=5, questions=MOTS_DE_PASSE,
     reflexes=["Un mot de passe long et différent pour chaque site.", "J’active la double authentification.", "Je ne donne jamais un code, à personne."]),
 ]},
 {"id": "demarchage", "titre": "Démarchage", "emoji": "🚪", "sous": "Vos droits et les faux agents à domicile", "modules": [
   M("demarchage-droits", "Démarchage : connaître ses droits", "⚖️", "quiz", "3 min", "Vendeurs à la porte, appels commerciaux : vrai, faux ou arnaque ?",
     consigne="Vrai ou faux ?", choix=CHOIX_VF, tirage=5, questions=DEMARCHAGE,
     reflexes=["Je ne paie rien à un vendeur à domicile pendant 7 jours.", "J’ai 14 jours pour changer d’avis.", "Je peux refuser d’ouvrir et raccrocher."]),
   M("demarchage-faux-agents", "Faux agents à domicile", "🪪", "quiz", "3 min",
     "Faux policiers, faux agents du gaz ou des eaux : on sonne chez vous. Arnaque ou pas ?",
     consigne="Est-ce une arnaque ?", choix=CHOIX_ARNAQUE, tirage=5, questions=FAUX_AGENTS,
     reflexes=["Je regarde avant d’ouvrir et je demande la carte professionnelle.", "Pas de rendez-vous : je n’ouvre pas.", "En cas de doute, j’appelle le 17."]),
 ]},
 {"id": "gestes", "titre": "Les bons gestes", "emoji": "👆", "sous": "S’entraîner sur un faux téléphone", "modules": [
   M("gestes-33700", "Signaler un SMS au 33700", "📨", "simulation", "2 min", SIMU_33700["intro"], simu=SIMU_33700,
     reflexes=["Je transfère le SMS suspect au 33700.", "J’envoie ensuite le numéro de l’expéditeur.", "Puis je supprime le message."]),
   M("gestes-bloquer", "Bloquer un numéro", "⛔", "simulation", "1 min", SIMU_BLOQUER["intro"], simu=SIMU_BLOQUER,
     reflexes=["Récents, puis le numéro, puis « Bloquer ».", "Un volontaire peut me montrer sur mon téléphone."]),
   M("gestes-site", "Trouver le vrai site officiel", "🔎", "simulation", "2 min", SIMU_SITE["intro"], simu=SIMU_SITE,
     reflexes=["Les « Annonces » en haut de la recherche sont des publicités.", "Le site de l’État finit par .gouv.fr.", "Je passe par service-public.gouv.fr."]),
   M("gestes-alerte", "Fausse alerte virus", "🚨", "simulation", "2 min", SIMU_ALERTE["intro"], simu=SIMU_ALERTE,
     reflexes=["Je n’appelle jamais un numéro affiché par une alerte.", "Si la page bloque, je redémarre.", "En cas de souci : 17cyber.gouv.fr."]),
   M("gestes-majs", "Faire les mises à jour", "🔄", "simulation", "2 min", SIMU_MAJ["intro"], simu=SIMU_MAJ,
     reflexes=["Réglages, puis Général ou Système, puis Mise à jour.", "Téléphone branché et Wi-Fi.", "Jamais de mise à jour par un lien reçu."]),
   M("gestes-franceconnect", "Se connecter avec FranceConnect", "🔗", "simulation", "2 min", SIMU_FC["intro"], simu=SIMU_FC,
     reflexes=["FranceConnect est gratuit.", "J’utilise un compte que j’ai déjà, comme impots.gouv.fr ou ameli.fr.", "Je me déconnecte sur un ordinateur partagé."]),
 ]},
 {"id": "urgences", "titre": "Urgences et maison", "emoji": "🚑", "sous": "Appeler les secours, monoxyde de carbone", "modules": [
   M("urgences-appel", "Appeler les secours", "📞", "simulation", "2 min", SIMU_SECOURS["intro"], simu=SIMU_SECOURS,
     reflexes=["15 SAMU, 18 pompiers, 17 police, 112 partout en Europe.", "Adresse exacte, ce qui se passe, numéro de rappel.", "Je ne raccroche pas le premier."]),
   M("urgences-co", "Monoxyde de carbone : vrai ou faux ?", "🔥", "quiz", "2 min", "Le monoxyde de carbone ne se voit pas et ne se sent pas. 5 phrases : vrai ou faux ?",
     consigne="Vrai ou faux ?", choix=CHOIX_VF, tirage=5, questions=MONOXYDE,
     reflexes=["J’aère 10 minutes par jour et je ne bouche pas les aérations.", "Chauffage vérifié chaque année.", "Maux de tête près d’un chauffage : j’aère, je sors, j’appelle le 15, 18 ou 112."]),
 ]},
]

# Le salon et l’ordre réutilisent le contenu existant (ZONES, RELEVER)
TOUS_MODULES = [m for t in THEMES for m in t["modules"]]
for t in THEMES:
    for m in t["modules"]: m["theme"] = t["id"]
